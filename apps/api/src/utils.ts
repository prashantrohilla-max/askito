/**
 * Utility functions for API worker
 */

import type { ContentData } from '@askito/types';

/**
 * Normalize URL by removing query params and hash
 * Treats https://example.com/page?foo=bar#hash same as https://example.com/page
 */
export function normalizeUrl(url: string): string {
  try {
    const parsed = new URL(url);
    // Strip trailing slash (except root "/")
    const pathname = parsed.pathname.length > 1
      ? parsed.pathname.replace(/\/+$/, '')
      : parsed.pathname;
    // Return origin + pathname (no search params, no hash)
    return parsed.origin + pathname;
  } catch (error) {
    // If URL parsing fails, return as-is
    console.warn('Failed to parse URL for normalization:', url);
    return url;
  }
}

/**
 * Generate a stable hash for a URL using SHA-256
 * Used for deduplication and lookups
 *
 * NOTE: If migrating from the previous 32-bit hash, existing url_hash values
 * in the database and R2 paths must be updated to match the new format.
 */
export async function hashUrl(url: string): Promise<string> {
  const data = new TextEncoder().encode(url);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = new Uint8Array(hashBuffer);
  return Array.from(hashArray)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .substring(0, 16);
}

/**
 * Generate KV cache key
 * Format: content:{widget_id}:{url_hash}
 */
export function getCacheKey(widgetId: string, urlHash: string): string {
  return `content:${widgetId}:${urlHash}`;
}

/**
 * Cache processed content in KV
 * TTL: 24 hours (86400 seconds)
 */
export async function cacheContent(
  kv: KVNamespace,
  widgetId: string,
  urlHash: string,
  content: ContentData
): Promise<void> {
  const key = getCacheKey(widgetId, urlHash);
  const ttl = 86400; // 24 hours

  await kv.put(key, JSON.stringify(content), {
    expirationTtl: ttl,
  });
}

/**
 * Get cached content from KV
 */
export async function getCachedContent(
  kv: KVNamespace,
  widgetId: string,
  urlHash: string
): Promise<ContentData | null> {
  const key = getCacheKey(widgetId, urlHash);
  const cached = await kv.get(key, 'text');

  if (!cached) {
    return null;
  }

  try {
    return JSON.parse(cached) as ContentData;
  } catch (error) {
    console.error(`Failed to parse cached content: ${error instanceof Error ? error.message : 'Unknown error'}`);
    return null;
  }
}

/**
 * Invalidate cached content
 */
export async function invalidateCache(
  kv: KVNamespace,
  widgetId: string,
  urlHash: string
): Promise<void> {
  const key = getCacheKey(widgetId, urlHash);
  await kv.delete(key);
}
