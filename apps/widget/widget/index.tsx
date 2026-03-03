/**
 * Askito Widget - Embedded AI-powered content engagement
 * Built with Preact for minimal bundle size (~11KB gzipped)
 *
 * SECURITY: All content is sanitized to prevent XSS attacks
 * ANALYTICS: All interactions are tracked for performance insights
 * UX: Streaming text animation creates engaging AI experience
 * BEHAVIOR: Toasts auto-progress through customer journey stages (summary → FAQ1@33% → FAQ2@66% → FAQ3@90%)
 *
 * Usage:
 * <script src="https://cdn.askito.ai/askito.js" data-askito-id="wk_xxx"></script>
 */

import { render } from 'preact';
import { useState, useEffect, useRef } from 'preact/hooks';
import { BottomSheet } from './components/BottomSheet';
import { ScrollPrompt } from './components/ScrollPrompt';
import { trackWidgetLoaded, trackToastShown, trackToastClicked } from './utils/analytics';
// Import CSS as inline string for runtime injection
import styles from './styles.css?inline';

// =============================================================================
// Theme Detection
// =============================================================================

/**
 * Detect if the host page is using dark mode
 * Checks: explicit theme attributes, background luminance, system preference
 */
function detectPageTheme(): 'light' | 'dark' {
  const html = document.documentElement;
  const body = document.body;

  // Check explicit theme declarations
  if (html.dataset.theme === 'dark' ||
      html.dataset.colorScheme === 'dark' ||
      html.classList.contains('dark') ||
      html.classList.contains('dark-mode') ||
      body.classList.contains('dark')) {
    return 'dark';
  }

  if (html.dataset.theme === 'light' ||
      html.dataset.colorScheme === 'light') {
    return 'light';
  }

  // Measure actual background color luminance
  try {
    const bg = window.getComputedStyle(body).backgroundColor;
    const rgb = bg.match(/\d+/g)?.map(Number);

    if (rgb && rgb.length >= 3) {
      // Calculate relative luminance (0-1)
      const luminance = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;

      // Dark mode if luminance < 0.5
      if (luminance < 0.5) {
        return 'dark';
      }

      if (luminance > 0.5) {
        return 'light';
      }
    }
  } catch (e) {
    // Fallback if getComputedStyle fails
  }

  // Final fallback: system preference
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

// =============================================================================
// Types
// =============================================================================

import type { ContentData } from '@askito/types';

type WidgetStatus = 'loading' | 'ready' | 'error' | 'not_found';

// =============================================================================
// API Client
// =============================================================================

import { API_BASE } from './config';

type APIResponse = Record<string, unknown>;

async function checkContent(widgetId: string, url: string): Promise<APIResponse> {
  const params = new URLSearchParams({ widgetId, url });
  const response = await fetch(`${API_BASE}/content/check?${params}`);

  if (!response.ok) {
    throw new Error(`API error: ${response.status}`);
  }

  return response.json();
}

async function processContent(widgetId: string, url: string, html: string, title: string): Promise<APIResponse> {
  const response = await fetch(`${API_BASE}/content/process`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ widgetId, url, html, title }),
  });

  if (!response.ok) {
    throw new Error(`API error: ${response.status}`);
  }

  return response.json();
}

// =============================================================================
// Widget Component
// =============================================================================

type BottomSheetContent =
  | { type: 'summary' }
  | { type: 'faq'; questionIndex: number };

type ToastState = 'summary' | 'hidden';

interface WidgetProps {
  widgetId: string;
}

function Widget({ widgetId }: WidgetProps) {
  const [status, setStatus] = useState<WidgetStatus>('loading');
  const [content, setContent] = useState<ContentData | null>(null);
  const [bottomSheetContent, setBottomSheetContent] = useState<BottomSheetContent | null>(null);
  const [toastState, setToastState] = useState<ToastState>('hidden');
  const [hasScrolled, setHasScrolled] = useState(false);
  const hasTrackedView = useRef(false);
  const initialScrollY = useRef<number | null>(null);

  useEffect(() => {
    loadContent();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // SPA navigation: reset state and re-fetch on URL change
  useEffect(() => {
    const handleUrlChange = () => {
      setStatus('loading');
      setContent(null);
      setBottomSheetContent(null);
      setToastState('hidden');
      setHasScrolled(false);
      hasTrackedView.current = false;
      initialScrollY.current = null;
      loadContent();
    };

    window.addEventListener('askito:urlchange', handleUrlChange);
    return () => window.removeEventListener('askito:urlchange', handleUrlChange);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Track widget loaded when content is ready
  useEffect(() => {
    if (content && !hasTrackedView.current) {
      trackWidgetLoaded(widgetId, content.contentId);
      hasTrackedView.current = true;
    }
  }, [content, widgetId]);

  // Track toast shown (impression) when toast state changes
  useEffect(() => {
    if (!content || toastState === 'hidden') return;

    trackToastShown(widgetId, content.contentId, 'summary', 'awareness', content.result.summary.id);
  }, [toastState, content, widgetId]);

  // Scroll tracking for summary toast display
  // Removes listener after first meaningful scroll to avoid wasting cycles
  useEffect(() => {
    if (!content || hasScrolled) {
      return;
    }

    // Record initial scroll position (e.g., from hash fragment navigation)
    if (initialScrollY.current === null) {
      initialScrollY.current = window.scrollY;
    }

    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      // Ignore scroll events until user actually scrolls from initial position
      // This prevents toasts from appearing when page loads at a hash fragment
      if (initialScrollY.current !== null && Math.abs(currentScrollY - initialScrollY.current) < 50) {
        return;
      }

      initialScrollY.current = null;

      // Skip if bottom sheet is open — wait for it to close
      if (bottomSheetContent) {
        return;
      }

      setHasScrolled(true);
      setToastState('summary');
      window.removeEventListener('scroll', handleScroll);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content, bottomSheetContent, hasScrolled]);

  async function loadContent() {
    try {
      // Normalize URL by removing query params and hash
      const normalizedUrl = window.location.origin + window.location.pathname;
      const pageTitle = document.title;

      // Check if content is already processed
      const result = await checkContent(widgetId, normalizedUrl);

      // Bail if user navigated away during fetch
      if (normalizedUrl !== window.location.origin + window.location.pathname) return;

      if (result.status === 'live') {
        setContent(result.data as ContentData);
        setStatus('ready');
      } else if (result.status === 'pending' || result.status === 'processing' || result.status === 'processed') {
        // Content exists in the pipeline — don't re-submit
        setStatus('not_found');
      } else if (result.status === 'excluded') {
        // Path not in allowed list — hide widget, don't process
        setStatus('not_found');
      } else {
        // not_found or failed — send HTML for processing
        const clone = document.documentElement.cloneNode(true) as HTMLElement;
        for (const el of Array.from(clone.querySelectorAll('script, style, svg, form, input, select, textarea, iframe, noscript'))) {
          el.remove();
        }
        // Strip HTML comments (may contain secrets or internal notes)
        const walker = document.createTreeWalker(clone, NodeFilter.SHOW_COMMENT);
        const comments: Comment[] = [];
        while (walker.nextNode()) comments.push(walker.currentNode as Comment);
        for (const c of comments) c.remove();
        // Strip data-* attributes (may contain tokens or user IDs)
        for (const el of Array.from(clone.querySelectorAll('*'))) {
          for (const attr of Array.from(el.attributes)) {
            if (attr.name.startsWith('data-') && attr.name !== 'data-askito-id') {
              el.removeAttribute(attr.name);
            }
          }
        }
        const html = clone.outerHTML;
        processContent(widgetId, normalizedUrl, html, pageTitle).catch(console.error);
        setStatus('not_found');
      }
    } catch (error) {
      console.error('Widget error:', error);
      setStatus('error');
    }
  }

  const handleExpandSummary = () => {
    if (content) {
      trackToastClicked(widgetId, content.contentId, 'summary', 'awareness', content.result.summary.id);
    }
    setBottomSheetContent({ type: 'summary' });
    handleToastDismiss();
  };

  const handleExpandFAQ = (questionIndex: number) => {
    if (content) {
      const journeyStage = questionIndex === 0 ? 'discovery'
        : questionIndex === 1 ? 'consideration'
        : 'decision';
      const questionId = content.result.questions[questionIndex]?.id;
      if (questionId) {
        trackToastClicked(widgetId, content.contentId, 'question', journeyStage, questionId);
      }
    }
    setBottomSheetContent({ type: 'faq', questionIndex });
    handleToastDismiss();
  };

  const handleClose = () => {
    setBottomSheetContent(null);
  };

  const handleToastDismiss = () => {
    setToastState('hidden');
  };

  // Hide widget during loading, on error, or when content not found
  if (status === 'loading' || status === 'error' || status === 'not_found' || !content) {
    return null;
  }

  // Determine toast content based on state
  const showToast = toastState !== 'hidden' && !bottomSheetContent;

  return (
    <>
      {/* Toast Notification - Shows summary on first scroll */}
      {showToast && (
        <ScrollPrompt
          isVisible={true}
          content={content.result.summary.content}
          onExpandSummary={handleExpandSummary}
          onDismiss={handleToastDismiss}
        />
      )}

      {/* Bottom Sheet Modal - Sanitized + Streaming + Tracking */}
      {bottomSheetContent && (
        <BottomSheet
          widgetId={widgetId}
          contentId={content.contentId}
          content={bottomSheetContent}
          summaryId={content.result.summary.id}
          summary={content.result.summary.content}
          questions={content.result.questions}
          toastType={bottomSheetContent.type === 'summary' ? 'summary' : 'question'}
          journeyStage={
            bottomSheetContent.type === 'summary' ? 'awareness'
            : bottomSheetContent.questionIndex === 0 ? 'discovery'
            : bottomSheetContent.questionIndex === 1 ? 'consideration'
            : 'decision'
          }
          onClose={handleClose}
          onExpandFAQ={handleExpandFAQ}
        />
      )}
    </>
  );
}

// =============================================================================
// Initialization (IIFE Pattern)
// =============================================================================

(function() {
  'use strict';

  // Early exit checks
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  // Inject CSS into document head (only once)
  if (!document.getElementById('askito-styles')) {
    const styleEl = document.createElement('style');
    styleEl.id = 'askito-styles';
    styleEl.textContent = styles;
    document.head.appendChild(styleEl);
  }

  // Find the script tag with data-askito-id
  const scripts = document.querySelectorAll('script[data-askito-id]');
  if (scripts.length === 0) {
    console.warn('Askito: No script tag with data-askito-id found');
    return;
  }

  const scriptTag = scripts[0] as HTMLScriptElement;
  const widgetId = scriptTag.getAttribute('data-askito-id');

  if (!widgetId || !/^wk_[a-zA-Z0-9]{10,50}$/.test(widgetId)) {
    console.warn('Askito: Invalid widget ID');
    return;
  }

  console.log(`Askito Widget loaded: ${widgetId}`);

  // Detect page theme
  let currentTheme = detectPageTheme();

  // Create container for widget (no DOM element needed, but Preact needs a mount point)
  const container = document.createElement('div');
  container.id = 'askito-widget-root';
  container.className = `askito--${currentTheme}`;
  container.style.display = 'contents'; // Doesn't affect layout
  document.body.appendChild(container);

  // Watch for theme changes (debounced to avoid frequent getComputedStyle calls)
  let themeTimeout: ReturnType<typeof setTimeout>;
  const observer = new MutationObserver(() => {
    clearTimeout(themeTimeout);
    themeTimeout = setTimeout(() => {
      const newTheme = detectPageTheme();
      if (newTheme !== currentTheme) {
        currentTheme = newTheme;
        container.className = `askito--${newTheme}`;
      }
    }, 100);
  });

  // Observe changes to html/body attributes and classes
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class', 'data-theme', 'data-color-scheme']
  });
  observer.observe(document.body, {
    attributes: true,
    attributeFilter: ['class']
  });

  // SPA navigation detection
  let currentUrl = window.location.origin + window.location.pathname;

  const fireIfChanged = () => {
    const newUrl = window.location.origin + window.location.pathname;
    if (newUrl !== currentUrl) {
      currentUrl = newUrl;
      window.dispatchEvent(new CustomEvent('askito:urlchange'));
    }
  };

  // Only patch history methods once (guard against multiple widget instances)
  if (!(history.pushState as any).__askitoPatched) {
    const origPushState = history.pushState;
    history.pushState = Object.assign(function(...args: Parameters<typeof origPushState>) {
      origPushState.apply(history, args);
      fireIfChanged();
    }, { __askitoPatched: true });

    const origReplaceState = history.replaceState;
    history.replaceState = Object.assign(function(...args: Parameters<typeof origReplaceState>) {
      origReplaceState.apply(history, args);
      fireIfChanged();
    }, { __askitoPatched: true });
  }

  window.addEventListener('popstate', fireIfChanged);
  window.addEventListener('hashchange', fireIfChanged);

  // Render widget
  render(<Widget widgetId={widgetId} />, container);
})();
