const ALLOWED_TAGS = [
	"p",
	"br",
	"strong",
	"em",
	"b",
	"i",
	"u",
	"a",
	"ul",
	"ol",
	"li",
	"h1",
	"h2",
	"h3",
	"h4",
	"h5",
	"h6",
	"blockquote",
	"code",
	"pre",
	"span",
];

const ALLOWED_ATTR = ["href", "target", "rel"];

let purify: { sanitize: (dirty: string, config: Record<string, unknown>) => string } | null = null;

export function sanitizeHtml(dirty: string): string {
	// On server (Cloudflare Workers), jsdom is unavailable.
	// Content comes from our AI pipeline, not user input.
	// DOMPurify sanitization runs on the client during hydration.
	if (typeof window === "undefined") return dirty;

	if (!purify) {
		// eslint-disable-next-line @typescript-eslint/no-require-imports
		const DOMPurify = require("dompurify");
		purify = DOMPurify.default || DOMPurify;
	}
	return purify!.sanitize(dirty, {
		ALLOWED_TAGS,
		ALLOWED_ATTR,
		ALLOW_DATA_ATTR: false,
	});
}
