// Widget ID generation and domain normalization utilities

/**
 * Generate a unique widget ID with wk_ prefix
 */
export function generateWidgetId(): string {
	const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
	const bytes = new Uint8Array(12);
	crypto.getRandomValues(bytes);
	let id = "wk_";
	for (let i = 0; i < 12; i++) {
		id += chars[bytes[i] % chars.length];
	}
	return id;
}

/**
 * Normalize a domain/URL to a consistent format
 * - Removes protocol (https://, http://)
 * - Removes www.
 * - Removes trailing slash
 * - Lowercases
 */
export function normalizeDomain(input: string): string {
	let domain = input.trim().toLowerCase();

	// Remove protocol
	domain = domain.replace(/^https?:\/\//, "");

	// Remove www.
	domain = domain.replace(/^www\./, "");

	// Remove trailing slash
	domain = domain.replace(/\/$/, "");

	// Remove any path
	domain = domain.split("/")[0];

	return domain;
}

/**
 * Validate that a string is a valid domain
 */
export function isValidDomain(domain: string): boolean {
	if (domain.length > 253) return false;

	// ASCII-only labels, each 1-63 chars, TLD >= 2 alpha chars
	const domainRegex =
		/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
	if (!domainRegex.test(domain)) return false;

	// Reject non-ASCII (IDN homograph prevention — require punycode form)
	if (/[^\x20-\x7E]/.test(domain)) return false;

	return true;
}

/**
 * Get the widget embed code for a given widget ID
 */
export function getEmbedCode(widgetId: string): string {
	return `<script async src="https://cdn.askito.ai/askito.js" data-askito-id="${widgetId}"></script>`;
}

/**
 * Get the GTM-specific embed code for a given widget ID
 * Uses dynamic script injection which is required for Google Tag Manager
 */
export function getGtmEmbedCode(widgetId: string): string {
	return `<script>
(function() {
  var s = document.createElement('script');
  s.src = 'https://cdn.askito.ai/askito.js';
  s.setAttribute('data-askito-id', '${widgetId}');
  s.async = true;
  document.head.appendChild(s);
})();
</script>`;
}
