# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Askito Widget - Embeddable AI-powered content engagement widget. Built with Preact for minimal bundle size (~11KB gzipped), served via Cloudflare Workers CDN. No test framework.

## Build & Development Commands

```bash
npm run build         # Build widget to workers/widget/dist/askito.js
npm run dev           # Watch mode - rebuilds on changes
npm run preview       # Build and run CDN worker locally (http://localhost:8787)
npm run deploy        # Build and deploy to Cloudflare Workers
npm run typecheck     # Run TypeScript type checking
```

## Architecture

### Two-Part System
1. **Widget (`widget/`)** - Preact IIFE that embeds on customer pages via `<script data-askito-id="wk_xxx">` tag
2. **CDN Worker (`workers/widget/cdn.ts`)** - Cloudflare Worker serving the built JS with cache headers (1hr unversioned, 1yr immutable for versioned `/v{x}/askito.js` path)

### Data Flow
1. IIFE self-initializes: finds script tag, extracts `data-askito-id`, creates mount point, injects CSS
2. Calls `POST /content/check` to see if content exists for current URL
3. If `status: "live"` → renders widget with returned `ContentData`
4. If not live → fire-and-forget `POST /content/process` with page HTML (strips scripts/forms), widget stays hidden
5. All API calls go to `https://api.askito.ai/v1`

### Toast State Machine
`hidden → summary (first scroll) → faq1 (33% scroll) → faq2 (66%) → faq3 (90%)`

Each transition uses exit animation (250ms) before showing the next toast. Toast clicks open the BottomSheet modal. Swipe-left dismisses on mobile.

### Key Patterns
- **CSS inline bundling**: `styles.css?inline` imports CSS as a string, injected at runtime via `<style>` element. All classes namespaced `.askito-*`
- **Dark mode detection**: Checks data attributes, class names, computed background luminance, then system preference. MutationObserver watches for theme changes. Root element gets `askito--dark` or `askito--light` class
- **HTML-aware streaming**: `buildHtmlSliceMap()` pre-computes slice points so the typewriter animation advances by text characters while keeping HTML tags intact. `closingTags[]` array ensures valid HTML at every frame
- **Content sanitization**: DOM-based allowlist filtering in `utils/sanitize.ts` (no DOMPurify). Strips disallowed tags/attributes, blocks `javascript:`/`data:` URLs
- **SPA support**: Monkey-patches `history.pushState/replaceState`, listens for `popstate`/`hashchange`, dispatches `askito:urlchange` custom event to reset widget state
- **z-index strategy**: Toast at `2147483001`, modal overlay at `2147483002` (near max 32-bit int) to sit above all host page content
- **Analytics funnel**: `widget_loaded → toast_shown → toast_clicked → cta_clicked`. Fire-and-forget with `keepalive: true`. Session ID in sessionStorage, persistent user ID in localStorage
- **`onCompleteRef` pattern**: Streaming hook stores `onComplete` callback in a ref to avoid it appearing in useEffect dependency arrays

### Build Configuration
Vite builds as IIFE format with Terser minification. `drop_console: true` strips all console.log in production. Single-file output via `inlineDynamicImports`. Preact aliased over React.

### Widget Embedding
```html
<script src="https://cdn.askito.ai/askito.js" data-askito-id="wk_xxx" async></script>
```
