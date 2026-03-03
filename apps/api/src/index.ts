/**
 * Askito API Worker - Dedicated worker for widget runtime APIs
 * Handles content checking, processing, and analytics tracking
 *
 * Deployed to: api.askito.ai
 */

import { Client } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { eq, and } from 'drizzle-orm';
import { normalizeUrl, hashUrl, getCachedContent, cacheContent } from './utils';
import type { Env } from './types';
import type {
  CheckContentRequest,
  CheckContentResponse,
  ContentData,
  ProcessContentRequest,
  ProcessContentResponse,
  AnalyticsEventPayload,
  ContentQueueMessage,
} from '@askito/types';

// Import schema
import { widget, content, analytics } from '@askito/db';

// Input validation limits
const MAX_WIDGET_ID_LENGTH = 100;
const MAX_URL_LENGTH = 2048;
const MAX_TITLE_LENGTH = 500;
const MAX_SESSION_ID_LENGTH = 100;
const MAX_USER_ID_LENGTH = 100;
const MAX_CONTENT_ID_LENGTH = 100;
const MAX_HTML_SIZE = 5 * 1024 * 1024; // 5MB

// Import Durable Object
export { WidgetDurableObject } from './durable-objects/WidgetDurableObject';

// =============================================================================
// Rate Limiting
// =============================================================================

async function checkRateLimit(
  limiter: RateLimit,
  request: Request
): Promise<Response | null> {
  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  const { success } = await limiter.limit({ key: ip });
  if (!success) {
    return new Response(
      JSON.stringify({ error: 'Rate limit exceeded' }),
      {
        status: 429,
        headers: {
          'Content-Type': 'application/json',
          'Retry-After': '60',
          ...getCORSHeaders(),
        },
      }
    );
  }
  return null;
}

// =============================================================================
// Widget Validation Middleware
// =============================================================================

interface WidgetConfig {
  widget_id: string;
  organization_id: string;
  domain: string;
  status: string;
  current_views: number;
  view_limit: number;
  allowed_paths: string[] | null;
}

/**
 * Check if a URL path is allowed by the widget's path filter.
 * Null/empty allowed_paths = all paths allowed.
 * Matches exact path or subpaths (e.g. "/blog" matches "/blog" and "/blog/post" but not "/blogging").
 */
function isPathAllowed(pathname: string, allowedPaths: string[] | null): boolean {
  if (!allowedPaths || allowedPaths.length === 0) return true;
  const validPaths = allowedPaths.filter(p => p.length > 0);
  if (validPaths.length === 0) return true;
  return validPaths.some(prefix =>
    pathname === prefix || pathname.startsWith(prefix + '/')
  );
}

/**
 * Validate widget via Durable Object
 * Returns config if valid, error Response if invalid
 */
async function validateWidget(
  env: Env,
  widgetId: string,
  origin: string
): Promise<WidgetConfig | Response> {
  try {
    // Get Durable Object for this widget
    const id = env.WIDGET_DO.idFromName(widgetId);
    const stub = env.WIDGET_DO.get(id);

    // Call validation endpoint
    const response = await stub.fetch(
      new Request('http://do/validate', {
        headers: { 'X-Origin': origin, 'X-Widget-Id': widgetId },
      })
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Validation failed' }));
      return new Response(JSON.stringify(errorData), {
        status: response.status,
        headers: { 'Content-Type': 'application/json', ...getCORSHeaders() },
      });
    }

    return (await response.json()) as WidgetConfig;
  } catch (error) {
    console.error(`Durable Object validation error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    return new Response(
      JSON.stringify({ error: 'Service temporarily unavailable' }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json', 'Retry-After': '5', ...getCORSHeaders() },
      }
    );
  }
}

/**
 * Increment widget view counter (async)
 */
async function incrementWidgetViews(env: Env, widgetId: string): Promise<void> {
  try {
    const id = env.WIDGET_DO.idFromName(widgetId);
    const stub = env.WIDGET_DO.get(id);
    await stub.fetch(new Request('http://do/increment', {
      headers: { 'X-Widget-Id': widgetId },
    }));
  } catch (error) {
    console.error(`Failed to increment views: ${error instanceof Error ? error.message : 'Unknown error'}`);
    // Don't fail the request
  }
}

/**
 * Main worker export
 */
export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const requestId = request.headers.get('cf-ray') || crypto.randomUUID();

    // CORS preflight
    if (request.method === 'OPTIONS') {
      return handleCORS();
    }

    // Route handling
    try {
      let response: Response;

      // GET /v1/content/check (also accept POST for backward compat)
      if (url.pathname === '/v1/content/check' && (request.method === 'GET' || request.method === 'POST')) {
        const limited = await checkRateLimit(env.RATE_LIMIT_CHECK, request);
        if (limited) return limited;
        response = await handleContentCheck(request, env, ctx);
      }
      // POST /v1/content/process
      else if (url.pathname === '/v1/content/process' && request.method === 'POST') {
        const limited = await checkRateLimit(env.RATE_LIMIT_PROCESS, request);
        if (limited) return limited;
        response = await handleContentProcess(request, env, requestId);
      }
      // POST /v1/analytics/track
      else if (url.pathname === '/v1/analytics/track' && request.method === 'POST') {
        const limited = await checkRateLimit(env.RATE_LIMIT_ANALYTICS, request);
        if (limited) return limited;
        response = await handleAnalyticsTrack(request, env, requestId);
      }
      // Health check (deep check with ?check=db)
      else if (url.pathname === '/health') {
        response = await handleHealthCheck(url, env);
      }
      else {
        return new Response('Not Found', { status: 404 });
      }

      // Attach request ID to all responses
      response.headers.set('X-Request-Id', requestId);
      return response;
    } catch (error) {
      console.error(`[${requestId}] Worker error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return new Response(JSON.stringify({ error: 'Internal server error' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json', 'X-Request-Id': requestId, ...getCORSHeaders() },
      });
    }
  },
};

/**
 * Handle CORS preflight requests
 */
function handleCORS(): Response {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
    },
  });
}

/**
 * Get CORS headers
 */
function getCORSHeaders(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
}

/**
 * Handle GET /health
 * Basic: returns ok. With ?check=db: verifies database connectivity.
 */
async function handleHealthCheck(url: URL, env: Env): Promise<Response> {
  const checks: Record<string, string> = {};

  if (url.searchParams.get('check') === 'db') {
    let client: Client | null = null;
    try {
      client = new Client({ connectionString: env.DATABASE.connectionString });
      await client.connect();
      await client.query('SELECT 1');
      checks.database = 'ok';
    } catch (error) {
      checks.database = 'error';
      return new Response(
        JSON.stringify({ status: 'degraded', timestamp: new Date().toISOString(), checks }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      );
    } finally {
      if (client) await client.end().catch(() => {});
    }
  }

  return new Response(
    JSON.stringify({ status: 'ok', timestamp: new Date().toISOString(), checks }),
    { headers: { 'Content-Type': 'application/json' } }
  );
}

/**
 * Handle GET/POST /v1/content/check
 * Check if content is already processed for a URL
 */
async function handleContentCheck(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  let client: Client | null = null;
  try {
    let widgetId: string | undefined;
    let url: string | undefined;

    if (request.method === 'GET') {
      const params = new URL(request.url).searchParams;
      widgetId = params.get('widgetId') || undefined;
      url = params.get('url') || undefined;
    } else {
      let body: CheckContentRequest;
      try {
        body = (await request.json()) as CheckContentRequest;
      } catch {
        return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json', ...getCORSHeaders() },
        });
      }
      widgetId = body.widgetId;
      url = body.url;
    }

    // Validate input
    if (!widgetId || !url) {
      return new Response(
        JSON.stringify({ error: 'widgetId and url are required' }),
        { status: 400, headers: { 'Content-Type': 'application/json', ...getCORSHeaders() } }
      );
    }

    if (widgetId.length > MAX_WIDGET_ID_LENGTH || url.length > MAX_URL_LENGTH) {
      return new Response(
        JSON.stringify({ error: 'Input exceeds maximum allowed length' }),
        { status: 400, headers: { 'Content-Type': 'application/json', ...getCORSHeaders() } }
      );
    }

    // Validate widget FIRST — reject invalid widgets before any other work
    const origin = request.headers.get('Origin') || '';
    const configOrError = await validateWidget(env, widgetId, origin);
    if (configOrError instanceof Response) {
      return configOrError;
    }
    const config = configOrError;

    // Normalize URL and hash
    const normalizedUrl = normalizeUrl(url);

    // Check path against allowed paths
    try {
      const pathname = new URL(normalizedUrl).pathname;
      if (!isPathAllowed(pathname, config.allowed_paths)) {
        const response: CheckContentResponse = {
          status: 'excluded',
          message: 'Path not in allowed paths',
        };
        return new Response(JSON.stringify(response), {
          headers: { 'Content-Type': 'application/json', ...getCORSHeaders() },
        });
      }
    } catch {
      // Invalid URL — continue to normal flow
    }

    const urlHash = await hashUrl(normalizedUrl);

    // Check KV content cache
    const cached = env.CONTENT_CACHE
      ? await getCachedContent(env.CONTENT_CACHE, widgetId, urlHash).catch(() => null)
      : null;

    // If KV cache hit, return immediately (skip DB entirely)
    if (cached) {
      const response: CheckContentResponse = {
        status: 'live',
        cached: true,
        data: cached,
      };
      ctx.waitUntil(incrementWidgetViews(env, widgetId));
      return new Response(JSON.stringify(response), {
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, max-age=300', ...getCORSHeaders() },
      });
    }

    // KV miss — fall through to database
    client = new Client({ connectionString: env.DATABASE.connectionString });
    await client.connect();
    const db = drizzle(client, { schema: { widget, content, analytics } });

    // Check database
    const existingContent = await db.query.content.findFirst({
      where: and(eq(content.widgetId, widgetId), eq(content.urlHash, urlHash)),
    });

    if (!existingContent) {
      const response: CheckContentResponse = {
        status: 'not_found',
        message: 'Content has not been processed yet',
      };
      return new Response(JSON.stringify(response), {
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...getCORSHeaders() },
      });
    }

    // Only return content if it's live (published)
    if (existingContent.status === 'live' && existingContent.result) {
      const result = existingContent.result as ContentData['result'];

      const responseData: ContentData = {
        contentId: existingContent.id,
        url: existingContent.url,
        title: existingContent.title,
        wordCount: existingContent.wordCount ?? undefined,
        result,
        processedAt: existingContent.processedAt?.toISOString(),
      };

      const response: CheckContentResponse = {
        status: 'live',
        cached: false,
        data: responseData,
      };

      // Cache in KV and increment views — don't block the response
      if (env.CONTENT_CACHE) {
        ctx.waitUntil(cacheContent(env.CONTENT_CACHE, widgetId, urlHash, responseData));
      }
      ctx.waitUntil(incrementWidgetViews(env, widgetId));

      return new Response(JSON.stringify(response), {
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, max-age=300', ...getCORSHeaders() },
      });
    }

    // Content exists in pipeline — return generic "not_found" to prevent
    // information leakage about processing state, while still preventing re-queueing
    // (the widget treats not_found for existing content the same as pending)
    if (existingContent.status === 'pending' || existingContent.status === 'processing' || existingContent.status === 'processed') {
      const response: CheckContentResponse = {
        status: existingContent.status,
        message: 'Content is not yet available',
      };
      return new Response(JSON.stringify(response), {
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...getCORSHeaders() },
      });
    }

    // For failed/ignored, return not_found so widget can retry
    const response: CheckContentResponse = {
      status: 'not_found',
      message: 'Content is not available',
    };

    return new Response(JSON.stringify(response), {
      headers: { 'Content-Type': 'application/json', ...getCORSHeaders() },
    });
  } catch (error) {
    console.error(`Error checking content: ${error instanceof Error ? error.message : 'Unknown error'}`);
    return new Response(JSON.stringify({ error: 'Failed to check content' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', ...getCORSHeaders() },
    });
  } finally {
    if (client) {
      await client.end().catch(() => {});
    }
  }
}

/**
 * Handle POST /v1/content/process
 * Fast-path: Validate widget, generate IDs, push to queue, respond immediately
 */
async function handleContentProcess(request: Request, env: Env, requestId: string): Promise<Response> {
  try {
    // Pre-check Content-Length before parsing body into memory
    const contentLength = parseInt(request.headers.get('content-length') || '0', 10);
    if (contentLength > MAX_HTML_SIZE + 50 * 1024) { // HTML limit + overhead for other fields
      return new Response(
        JSON.stringify({ error: 'Request body too large' }),
        { status: 413, headers: { 'Content-Type': 'application/json', ...getCORSHeaders() } }
      );
    }

    let body: ProcessContentRequest;
    try {
      body = (await request.json()) as ProcessContentRequest;
    } catch {
      return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...getCORSHeaders() },
      });
    }
    const { widgetId, url, html, title } = body;

    // Validate input
    if (!widgetId || !url || !html) {
      return new Response(
        JSON.stringify({ error: 'widgetId, url, and html are required' }),
        { status: 400, headers: { 'Content-Type': 'application/json', ...getCORSHeaders() } }
      );
    }

    if (widgetId.length > MAX_WIDGET_ID_LENGTH || url.length > MAX_URL_LENGTH) {
      return new Response(
        JSON.stringify({ error: 'Input exceeds maximum allowed length' }),
        { status: 400, headers: { 'Content-Type': 'application/json', ...getCORSHeaders() } }
      );
    }

    if (html.length > MAX_HTML_SIZE) {
      return new Response(
        JSON.stringify({ error: `HTML content exceeds maximum size of ${MAX_HTML_SIZE} bytes` }),
        { status: 413, headers: { 'Content-Type': 'application/json', ...getCORSHeaders() } }
      );
    }

    if (title && title.length > MAX_TITLE_LENGTH) {
      return new Response(
        JSON.stringify({ error: 'Title exceeds maximum allowed length' }),
        { status: 400, headers: { 'Content-Type': 'application/json', ...getCORSHeaders() } }
      );
    }

    // Normalize URL (remove query params and hash)
    const normalizedUrl = normalizeUrl(url);

    // Validate widget via Durable Object (origin + status + limits)
    const origin = request.headers.get('Origin') || '';
    const configOrError = await validateWidget(env, widgetId, origin);

    if (configOrError instanceof Response) {
      return configOrError; // Return error response
    }

    const config = configOrError;

    // Check path against allowed paths
    try {
      const pathname = new URL(normalizedUrl).pathname;
      if (!isPathAllowed(pathname, config.allowed_paths)) {
        return new Response(
          JSON.stringify({ error: 'Path not in allowed paths' }),
          { status: 403, headers: { 'Content-Type': 'application/json', ...getCORSHeaders() } }
        );
      }
    } catch {
      // Invalid URL — continue to normal flow
    }

    // Hash normalized URL for deduplication
    const urlHash = await hashUrl(normalizedUrl);

    // Dedup: check KV cache first (holds only live content), then DB for any status
    if (env.CONTENT_CACHE) {
      const existing = await getCachedContent(env.CONTENT_CACHE, widgetId, urlHash).catch(() => null);
      if (existing) {
        const response: ProcessContentResponse = {
          success: true,
          contentId: existing.contentId,
          status: 'completed',
          message: 'Content already processed',
        };
        return new Response(JSON.stringify(response), {
          status: 200,
          headers: { 'Content-Type': 'application/json', ...getCORSHeaders() },
        });
      }
    }

    // Dedup: DB fallback — skip queueing if content exists in any non-terminal-failure state
    let dbClient: Client | null = null;
    try {
      dbClient = new Client({ connectionString: env.DATABASE.connectionString });
      await dbClient.connect();
      const db = drizzle(dbClient, { schema: { content } });

      const existingContent = await db.query.content.findFirst({
        where: and(eq(content.widgetId, widgetId), eq(content.urlHash, urlHash)),
        columns: { id: true, status: true },
      });

      if (existingContent && existingContent.status !== 'failed') {
        const response: ProcessContentResponse = {
          success: true,
          contentId: existingContent.id,
          status: existingContent.status === 'live' ? 'completed' : 'processing',
          message: `Content already ${existingContent.status}`,
        };
        return new Response(JSON.stringify(response), {
          status: 200,
          headers: { 'Content-Type': 'application/json', ...getCORSHeaders() },
        });
      }
    } catch (error) {
      // DB check failed — proceed to queue (fail open)
      console.error(`Process dedup DB check failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      if (dbClient) await dbClient.end().catch(() => {});
    }

    // Generate content ID
    const contentId = `cnt_${generateId()}`;

    // Push to content storage queue (fire and forget)
    if (env.CONTENT_STORAGE_QUEUE) {
      try {
        await env.CONTENT_STORAGE_QUEUE.send({
          contentId,
          widgetId,
          organizationId: config.organization_id,
          url: normalizedUrl, // Store normalized URL
          urlHash,
          html,
          title: title || '',
          requestId,
        } satisfies ContentQueueMessage);
      } catch (error) {
        console.error(`Failed to push to content storage queue: ${error instanceof Error ? error.message : 'Unknown error'}`);
        return new Response(
          JSON.stringify({ error: 'Failed to queue content for storage' }),
          { status: 500, headers: { 'Content-Type': 'application/json', ...getCORSHeaders() } }
        );
      }
    } else {
      console.warn('Content storage queue not configured');
      return new Response(
        JSON.stringify({ error: 'Content storage queue not available' }),
        { status: 503, headers: { 'Content-Type': 'application/json', ...getCORSHeaders() } }
      );
    }

    console.log(`Content queued: ${contentId} (${url})`);

    const response: ProcessContentResponse = {
      success: true,
      contentId,
      status: 'queued',
      message: 'Content queued for processing',
    };

    // Return 202 Accepted (queued for async processing, not created yet)
    return new Response(JSON.stringify(response), {
      status: 202,
      headers: { 'Content-Type': 'application/json', ...getCORSHeaders() },
    });
  } catch (error) {
    console.error(`Error processing content: ${error instanceof Error ? error.message : 'Unknown error'}`);
    return new Response(JSON.stringify({ error: 'Failed to process content' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', ...getCORSHeaders() },
    });
  }
}

/**
 * Handle POST /v1/analytics/track
 * Track analytics events - async via queue
 */
async function handleAnalyticsTrack(request: Request, env: Env, requestId: string): Promise<Response> {
  try {
    const body = (await request.json()) as AnalyticsEventPayload;

    // Validate required fields
    if (!body.widgetId || !body.eventType || !body.sessionId) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: widgetId, eventType, sessionId' }),
        { status: 400, headers: { 'Content-Type': 'application/json', ...getCORSHeaders() } }
      );
    }

    if (
      body.widgetId.length > MAX_WIDGET_ID_LENGTH ||
      body.sessionId.length > MAX_SESSION_ID_LENGTH ||
      (body.userId && body.userId.length > MAX_USER_ID_LENGTH) ||
      (body.contentId && body.contentId.length > MAX_CONTENT_ID_LENGTH)
    ) {
      return new Response(
        JSON.stringify({ error: 'Input exceeds maximum allowed length' }),
        { status: 400, headers: { 'Content-Type': 'application/json', ...getCORSHeaders() } }
      );
    }

    // Validate eventData size (prevent oversized payloads flowing into queue/DB)
    if (body.eventData) {
      const dataSize = JSON.stringify(body.eventData).length;
      if (dataSize > 10 * 1024) { // 10KB max
        return new Response(
          JSON.stringify({ error: 'eventData exceeds maximum size' }),
          { status: 400, headers: { 'Content-Type': 'application/json', ...getCORSHeaders() } }
        );
      }
    }

    // Validate event type
    const validEventTypes = ['widget_loaded', 'widget_interaction', 'widget_conversion'];
    if (!validEventTypes.includes(body.eventType)) {
      return new Response(
        JSON.stringify({ error: `Invalid eventType. Must be one of: ${validEventTypes.join(', ')}` }),
        { status: 400, headers: { 'Content-Type': 'application/json', ...getCORSHeaders() } }
      );
    }

    // Validate widget via Durable Object (origin + status + limits)
    const origin = request.headers.get('Origin') || '';
    const configOrError = await validateWidget(env, body.widgetId, origin);

    if (configOrError instanceof Response) {
      return configOrError; // Return error response (same as other endpoints)
    }

    // Extract request context (only use Cloudflare's trusted header)
    const rawIp = request.headers.get('cf-connecting-ip') || null;
    const ipAddress = rawIp ? anonymizeIp(rawIp) : null;
    const userAgent = request.headers.get('user-agent') || null;
    const referrer = request.headers.get('referer') || null;

    // Send to analytics queue (async, non-blocking)
    if (env.ANALYTICS_QUEUE) {
      try {
        await env.ANALYTICS_QUEUE.send({
          widget_id: body.widgetId,
          content_id: body.contentId || null,
          event_type: body.eventType,
          session_id: body.sessionId,
          user_id: body.userId || null,
          ip_address: ipAddress,
          user_agent: userAgent,
          referrer: referrer,
          event_data: body.eventData || null,
          timestamp: Date.now(),
          request_id: requestId,
        });

        console.log(`Analytics event queued: ${body.eventType} for ${body.widgetId}`);
      } catch (error) {
        console.error(`Failed to queue analytics event: ${error instanceof Error ? error.message : 'Unknown error'}`);
        // Don't fail the request - analytics should be fire-and-forget
      }
    } else {
      console.warn('Analytics queue not configured');
    }

    // Return 202 Accepted (not 201 Created since we're queuing, not creating immediately)
    return new Response(JSON.stringify({ success: true }), {
      status: 202,
      headers: { 'Content-Type': 'application/json', ...getCORSHeaders() },
    });
  } catch (error) {
    // JSON parse errors indicate a bad request — return 400
    if (error instanceof SyntaxError) {
      return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...getCORSHeaders() },
      });
    }

    console.error(`Analytics tracking error: ${error instanceof Error ? error.message : 'Unknown error'}`);

    // Internal errors: return 202 so widget doesn't retry
    return new Response(JSON.stringify({ success: true }), {
      status: 202,
      headers: { 'Content-Type': 'application/json', ...getCORSHeaders() },
    });
  }
}

/**
 * Anonymize IP address by zeroing the last octet (IPv4) or last 80 bits (IPv6).
 * Preserves rough geo-location while protecting individual identity.
 */
function anonymizeIp(ip: string): string {
  if (ip.includes(':')) {
    // IPv6: zero last 5 groups (80 bits)
    const parts = ip.split(':');
    if (parts.length >= 4) {
      return parts.slice(0, 3).join(':') + ':0:0:0:0:0';
    }
  }
  // IPv4: zero last octet
  const parts = ip.split('.');
  if (parts.length === 4) {
    return `${parts[0]}.${parts[1]}.${parts[2]}.0`;
  }
  return '0.0.0.0';
}

/**
 * Generate unique ID using cryptographically secure randomness
 */
function generateId(): string {
  return crypto.randomUUID().replace(/-/g, '');
}
