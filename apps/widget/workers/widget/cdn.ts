/**
 * Cloudflare Worker for cdn.askito.ai
 * Serves widget script with aggressive caching for global edge delivery
 * Validates requesting domain against registered widgets before serving
 *
 * Note: CSS is bundled inline within the JS file by Vite - no separate CSS file needed
 */

import { Client } from 'pg';

// @ts-ignore - File will be available at build time (imported as text via wrangler rules)
import widgetJS from './dist/askito.txt';

interface Env {
  VERSION: string;
  DATABASE: Hyperdrive;
  CONTENT_CACHE: KVNamespace;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return handleOptions();
    }

    // Route: /askito.js (unversioned - short cache for quick updates)
    if (url.pathname === '/askito.js') {
      return handleWidgetRequest(request, env, false);
    }

    // Route: /v{version}/askito.js (versioned - long immutable cache)
    if (url.pathname.match(/^\/v[\d.]+\/askito\.js$/)) {
      return handleWidgetRequest(request, env, true);
    }

    // Route: /health (health check endpoint)
    if (url.pathname === '/health') {
      return new Response(JSON.stringify({
        status: 'ok',
        version: env.VERSION,
        timestamp: new Date().toISOString()
      }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
        },
      });
    }

    // 404 for everything else
    return new Response('Not Found', { status: 404 });
  },
};

async function handleWidgetRequest(request: Request, env: Env, immutable: boolean): Promise<Response> {
  const referer = request.headers.get('Referer');

  if (!referer) {
    return new Response(
      `console.warn('Askito: unable to load widget');`,
      {
        status: 200,
        headers: {
          'Content-Type': 'application/javascript; charset=utf-8',
          'Cache-Control': 'no-store',
          'Access-Control-Allow-Origin': '*',
        },
      }
    );
  }

  try {
    const refererUrl = new URL(referer);
    const domain = refererUrl.hostname.toLowerCase();
    const isValid = await isDomainRegistered(env, domain);

    if (!isValid) {
      return new Response(
        `console.warn('Askito: unable to load widget');`,
        {
          status: 200,
          headers: {
            'Content-Type': 'application/javascript; charset=utf-8',
            'Cache-Control': 'no-store',
            'Access-Control-Allow-Origin': '*',
          },
        }
      );
    }
  } catch {
    return new Response(
      `console.warn('Askito: unable to load widget');`,
      {
        status: 200,
        headers: {
          'Content-Type': 'application/javascript; charset=utf-8',
          'Cache-Control': 'no-store',
          'Access-Control-Allow-Origin': '*',
        },
      }
    );
  }

  return serveWidget(String(widgetJS), env.VERSION, immutable);
}

/**
 * Check if a domain is registered in the widget table.
 * KV cache-aside: check KV first, fall back to DB, cache result.
 */
async function isDomainRegistered(env: Env, domain: string): Promise<boolean> {
  const cacheKey = `widget:domain:${domain}`;

  // 1. KV cache check
  try {
    const cached = await env.CONTENT_CACHE.get(cacheKey, 'text');
    if (cached !== null) {
      const parsed = JSON.parse(cached);
      return parsed !== null && parsed.status === 'active';
    }
  } catch {
    // KV error — fall through to DB
  }

  // 2. DB fallback (raw SQL — avoids bundling full Drizzle schema)
  let client: Client | null = null;
  try {
    client = new Client({ connectionString: env.DATABASE.connectionString });
    await client.connect();

    const result = await client.query(
      'SELECT id, domain, status FROM widget WHERE domain = $1 LIMIT 1',
      [domain]
    );

    if (result.rows.length === 0) {
      // Negative cache — 5 min TTL
      await env.CONTENT_CACHE.put(cacheKey, JSON.stringify(null), { expirationTtl: 300 });
      return false;
    }

    const row = result.rows[0];

    // Cache widget config — 1hr TTL
    await env.CONTENT_CACHE.put(cacheKey, JSON.stringify({
      widget_id: row.id,
      domain: row.domain,
      status: row.status,
    }), { expirationTtl: 3600 });

    return row.status === 'active';
  } catch (error) {
    console.error(`CDN domain validation error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    // Fail closed — don't serve widget if we can't validate domain
    return false;
  } finally {
    if (client) await client.end().catch(() => {});
  }
}

function handleOptions(): Response {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400', // 24 hours
    },
  });
}

function serveWidget(script: string, version: string, immutable: boolean): Response {
  return new Response(script, {
    status: 200,
    headers: {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': immutable
        ? 'public, max-age=31536000, immutable' // 1 year for versioned path
        : 'public, max-age=3600, s-maxage=3600', // 1 hour for unversioned path
      'Access-Control-Allow-Origin': '*', // Allow embed from any domain
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'X-Content-Type-Options': 'nosniff',
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
      'Content-Security-Policy': "default-src 'none'; connect-src https://api.askito.ai; style-src 'unsafe-inline'",
      'X-Widget-Version': version,
      'Timing-Allow-Origin': '*', // Allow performance measurement
      'Vary': 'Accept-Encoding',
    },
  });
}
