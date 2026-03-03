import { getCloudflareContext } from "@opennextjs/cloudflare";

interface RateLimitResult {
	allowed: boolean;
	remaining: number;
}

/**
 * Simple KV-based rate limiter using sliding window counters.
 * Uses CONTENT_CACHE KV with TTL-based expiry.
 */
export async function checkRateLimit(
	key: string,
	maxRequests: number,
	windowSeconds: number
): Promise<RateLimitResult> {
	try {
		const { env } = await getCloudflareContext();
		const kv = (env as unknown as Record<string, unknown>)
			.CONTENT_CACHE as KVNamespace | undefined;

		if (!kv) {
			// No KV bound — fail open
			return { allowed: true, remaining: maxRequests };
		}

		const kvKey = `rl:${key}`;
		const now = Math.floor(Date.now() / 1000);
		const windowStart = now - windowSeconds;

		// Get current window data
		const raw = await kv.get(kvKey);
		let timestamps: number[] = raw ? JSON.parse(raw) : [];

		// Drop entries outside the window
		timestamps = timestamps.filter((t) => t > windowStart);

		if (timestamps.length >= maxRequests) {
			return { allowed: false, remaining: 0 };
		}

		// Record this request
		timestamps.push(now);
		await kv.put(kvKey, JSON.stringify(timestamps), {
			expirationTtl: windowSeconds,
		});

		return { allowed: true, remaining: maxRequests - timestamps.length };
	} catch {
		// Fail open on errors
		return { allowed: true, remaining: maxRequests };
	}
}
