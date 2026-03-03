import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

export default defineCloudflareConfig({
	// Use static assets for incremental cache (for fully static sites)
	// See https://opennext.js.org/cloudflare/caching
	incrementalCache: staticAssetsIncrementalCache,
	enableCacheInterception: true,
});
