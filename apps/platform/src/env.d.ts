// Extend the Cloudflare environment types with our custom bindings
declare global {
	namespace Cloudflare {
		interface Env {
			DATABASE: Hyperdrive;
			CONTENT_PROCESSING_QUEUE: Queue<{ contentId: string }>;
			BETTER_AUTH_SECRET: string;
			BETTER_AUTH_URL: string;
			GOOGLE_CLIENT_ID: string;
			GOOGLE_CLIENT_SECRET: string;
			POSTMARK_API_KEY: string;
		}
	}
}

export {};
