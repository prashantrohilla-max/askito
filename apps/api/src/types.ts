/**
 * Type definitions for API Worker (API-specific only)
 * Shared types are in @askito/types
 */

// Cloudflare environment bindings
export interface Env {
  // Database connection via Hyperdrive
  DATABASE: Hyperdrive;

  // KV namespace for content caching
  CONTENT_CACHE?: KVNamespace;

  // Queues for async processing
  ANALYTICS_QUEUE?: Queue;
  CONTENT_STORAGE_QUEUE?: Queue;

  // Durable Object for widget validation and config caching
  WIDGET_DO: DurableObjectNamespace;

  // Rate limiters (per-endpoint, per-IP sliding window)
  RATE_LIMIT_CHECK: RateLimit;
  RATE_LIMIT_PROCESS: RateLimit;
  RATE_LIMIT_ANALYTICS: RateLimit;
}
