/**
 * HTML Sanitization Utility
 * Prevents XSS attacks while preserving safe formatting tags
 *
 * LIGHTWEIGHT APPROACH: Instead of using DOMPurify (adds 10KB),
 * we use DOM-based filtering with an allowlist of safe tags.
 */

// Tags allowed in AI-generated content (matches contentprocessing allowlist)
const ALLOWED_TAGS = new Set([
  'p', 'br', 'strong', 'em', 'b', 'ul', 'ol', 'li',
  'dl', 'dt', 'dd', 'i', 'small', 'mark', 'a'
]);

// Attributes allowed on specific tags
const ALLOWED_ATTRS: Record<string, Set<string>> = {
  a: new Set(['href', 'target', 'rel']),
};

/**
 * Recursively sanitize a DOM node, removing disallowed tags and attributes
 */
function sanitizeNode(node: Node, parent: Node): void {
  if (node.nodeType === Node.TEXT_NODE) {
    return; // Text nodes are always safe
  }

  if (node.nodeType === Node.ELEMENT_NODE) {
    const el = node as Element;
    const tagName = el.tagName.toLowerCase();

    if (!ALLOWED_TAGS.has(tagName)) {
      // Replace disallowed tag with its text content
      const text = document.createTextNode(el.textContent || '');
      parent.replaceChild(text, node);
      return;
    }

    // Remove disallowed attributes
    const allowedAttrs = ALLOWED_ATTRS[tagName] || new Set();
    for (const attr of Array.from(el.attributes)) {
      if (!allowedAttrs.has(attr.name)) {
        el.removeAttribute(attr.name);
      } else if (attr.name === 'href') {
        // Sanitize href to prevent javascript: protocol
        const href = attr.value.trim().toLowerCase();
        if (href.startsWith('javascript:') || href.startsWith('data:') || href.startsWith('vbscript:')) {
          el.setAttribute('href', '#');
        }
      }
    }

    // Ensure links open safely
    if (tagName === 'a') {
      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noopener noreferrer');
    }

    // Recursively sanitize children
    for (const child of Array.from(el.childNodes)) {
      sanitizeNode(child, el);
    }
  }
}

/**
 * Sanitize HTML content to prevent XSS attacks
 * Allows safe formatting tags, strips everything else
 */
export function sanitizeHTML(dirty: string): string {
  const template = document.createElement('template');
  template.innerHTML = dirty;

  for (const child of Array.from(template.content.childNodes)) {
    sanitizeNode(child, template.content);
  }

  return template.innerHTML;
}

/**
 * Sanitize text that may contain HTML formatting
 * Use this for AI-generated content that includes allowed tags
 */
export function sanitizeText(text: string): string {
  return sanitizeHTML(text);
}

/**
 * Strip HTML tags from text for plain text display
 */
export function stripHtmlTags(html: string): string {
  return html.replace(/<[^>]*>/g, '');
}

/**
 * Sanitize URL to prevent javascript: protocol attacks
 */
export function sanitizeUrl(url: string): string {
  const urlStr = url.trim().toLowerCase();

  // Block dangerous protocols
  if (
    urlStr.startsWith('javascript:') ||
    urlStr.startsWith('data:') ||
    urlStr.startsWith('vbscript:')
  ) {
    return '#';
  }

  return url;
}
