/**
 * Widget Durable Object
 * One instance per widget (keyed by wk_xxx)
 *
 * Responsibilities:
 * - Cache widget configuration (1-hour TTL)
 * - Validate origin matches widget domain
 * - Enforce widget active status
 * - Track monthly view counts (in-memory, synced hourly)
 * - Rate limiting per widget
 */

import { Client } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { eq } from 'drizzle-orm';
import { widget as widgetTable } from '@askito/db';

interface WidgetConfig {
  id: string;
  organization_id: string;
  domain: string;
  status: 'active' | 'inactive' | 'revoked';
  view_limit: number;
  allowed_paths: string[] | null;
}

interface Env {
  DATABASE: Hyperdrive;
}

export class WidgetDurableObject {
  private state: DurableObjectState;
  private env: Env;
  private config: WidgetConfig | null = null;
  private configExpiry: number = 0;
  private monthlyViews: number = 0;
  private currentMonthKey: string = '';

  constructor(state: DurableObjectState, env: Env) {
    this.state = state;
    this.env = env;

    // Initialize from storage using current month key
    this.state.blockConcurrencyWhile(async () => {
      this.currentMonthKey = this.getMonthKey();
      this.monthlyViews = (await this.state.storage.get<number>(this.currentMonthKey)) || 0;
    });
  }

  /**
   * Get storage key for current month's view counter
   * Format: views:YYYY-MM
   */
  private getMonthKey(): string {
    return `views:${new Date().toISOString().slice(0, 7)}`;
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    // Get widget ID from header (passed by API worker)
    const widgetId = request.headers.get('X-Widget-Id') || this.state.id.name;

    // Ensure config is loaded and fresh
    if (!this.config || Date.now() > this.configExpiry) {
      await this.loadConfig(widgetId);
    }

    // Reset counter if month rolled over
    const monthKey = this.getMonthKey();
    if (monthKey !== this.currentMonthKey) {
      this.currentMonthKey = monthKey;
      this.monthlyViews = 0;
    }

    // Handle different routes
    if (url.pathname === '/validate') {
      return this.handleValidate(request);
    }

    if (url.pathname === '/config') {
      return this.handleConfig(request);
    }

    if (url.pathname === '/increment') {
      return this.handleIncrement();
    }

    return new Response('Not Found', { status: 404 });
  }

  /**
   * Load widget configuration from database
   * Caches for 1 hour
   */
  private async loadConfig(widgetId: string | null | undefined): Promise<void> {
    try {
      if (!widgetId) {
        console.error('Widget ID not provided');
        this.config = null;
        this.configExpiry = Date.now() + 60000;
        return;
      }

      // Get database connection
      const client = new Client({ connectionString: this.env.DATABASE.connectionString });
      await client.connect();
      const db = drizzle(client, { schema: { widget: widgetTable } });

      // Fetch widget from database
      const widgetRecord = await db.query.widget.findFirst({
        where: eq(widgetTable.id, widgetId),
        columns: {
          id: true,
          organizationId: true,
          domain: true,
          status: true,
          viewLimit: true,
          allowedPaths: true,
        },
      });

      if (!widgetRecord) {
        this.config = null;
        this.configExpiry = Date.now() + 60000; // Retry in 1 minute
        return;
      }

      this.config = {
        id: widgetRecord.id,
        organization_id: widgetRecord.organizationId,
        domain: widgetRecord.domain,
        status: widgetRecord.status as 'active' | 'inactive' | 'revoked',
        view_limit: widgetRecord.viewLimit ?? 10000, // Default to 10k if null
        allowed_paths: (widgetRecord.allowedPaths as string[] | null) ?? null,
      };

      // Cache for 1 hour
      this.configExpiry = Date.now() + 3600000;

      console.log(`Widget config loaded: ${widgetId} (domain: ${widgetRecord.domain})`);
    } catch (error) {
      console.error(`Failed to load widget config: ${error instanceof Error ? error.message : 'Unknown error'}`);
      this.config = null;
      this.configExpiry = Date.now() + 60000; // Retry in 1 minute
    }
  }

  /**
   * Validate widget and origin
   * Returns 200 if valid, 403 otherwise
   */
  private async handleValidate(request: Request): Promise<Response> {
    // All validation failures return the same generic error to prevent enumeration
    if (!this.config) {
      return new Response(
        JSON.stringify({ error: 'Widget validation failed' }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (this.config.status !== 'active') {
      return new Response(
        JSON.stringify({ error: 'Widget validation failed' }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const origin = request.headers.get('X-Origin');
    if (!origin || !this.validateOrigin(origin)) {
      return new Response(
        JSON.stringify({ error: 'Widget validation failed' }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (this.monthlyViews >= this.config.view_limit) {
      return new Response(
        JSON.stringify({ error: 'Widget validation failed' }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Return widget config
    return new Response(
      JSON.stringify({
        widget_id: this.config.id,
        organization_id: this.config.organization_id,
        domain: this.config.domain,
        status: this.config.status,
        current_views: this.monthlyViews,
        view_limit: this.config.view_limit,
        allowed_paths: this.config.allowed_paths,
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }

  /**
   * Get widget configuration
   */
  private async handleConfig(_request: Request): Promise<Response> {
    if (!this.config) {
      return new Response(
        JSON.stringify({ error: 'Widget validation failed' }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({
        widget_id: this.config.id,
        domain: this.config.domain,
        status: this.config.status,
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }

  /**
   * Increment monthly view counter
   * Automatically resets when the month changes
   */
  private async handleIncrement(): Promise<Response> {
    this.monthlyViews++;

    // Persist to durable storage (async)
    this.state.storage.put(this.currentMonthKey, this.monthlyViews);

    return new Response(
      JSON.stringify({ success: true }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }

  /**
   * Validate origin matches widget domain
   */
  private validateOrigin(origin: string): boolean {
    if (!this.config) return false;

    try {
      const originUrl = new URL(origin);
      const normalizedOrigin = originUrl.hostname.toLowerCase();
      const normalizedDomain = this.config.domain.toLowerCase();

      // Exact match or subdomain match
      return (
        normalizedOrigin === normalizedDomain ||
        normalizedOrigin.endsWith(`.${normalizedDomain}`)
      );
    } catch {
      return false;
    }
  }

}
