/**
 * Analytics & Event Tracking
 * Simple funnel: Loaded → Shown → Clicked → Converted
 *
 * Events:
 * - widget_loaded: Widget active on page (baseline)
 * - toast_shown: User saw Askito content (impression)
 * - toast_clicked: User engaged with Askito (engagement)
 * - cta_clicked: User converted via Askito CTA (conversion)
 */

import { API_BASE } from '../config';

// Event types for the funnel
type EventType = 'widget_loaded' | 'widget_interaction' | 'widget_conversion';

// Interaction subtypes
type InteractionType = 'toast_shown' | 'toast_clicked';

// Toast content type
type ToastType = 'summary' | 'question';

// Journey stages aligned with customer journey
type JourneyStage = 'awareness' | 'discovery' | 'consideration' | 'decision';

interface TrackEventParams {
  widgetId: string;
  contentId: string;
  eventType: EventType;
  eventData?: Record<string, unknown>;
}

/**
 * Track analytics event
 * Fires async, non-blocking
 */
export async function trackEvent({ widgetId, contentId, eventType, eventData = {} }: TrackEventParams): Promise<void> {
  try {
    const sessionId = getSessionId();
    const userId = getUserId();

    const payload = {
      widgetId,
      contentId,
      eventType,
      sessionId,
      userId,
      eventData: {
        timestamp: Date.now(),
        ...eventData,
      },
    };

    // Fire and forget
    fetch(`${API_BASE}/analytics/track`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Silently fail
  }
}

/**
 * Track widget loaded (baseline metric)
 */
export function trackWidgetLoaded(widgetId: string, contentId: string): void {
  trackEvent({
    widgetId,
    contentId,
    eventType: 'widget_loaded',
    eventData: {
      page_url: window.location.origin + window.location.pathname,
      viewport_width: window.innerWidth,
      viewport_height: window.innerHeight,
    },
  });
}

/**
 * Track toast shown (impression)
 */
export function trackToastShown(
  widgetId: string,
  contentId: string,
  toastType: ToastType,
  journeyStage: JourneyStage,
  itemId: string
): void {
  trackEvent({
    widgetId,
    contentId,
    eventType: 'widget_interaction',
    eventData: {
      interaction_type: 'toast_shown' as InteractionType,
      toast_type: toastType,
      journey_stage: journeyStage,
      item_id: itemId,
    },
  });
}

/**
 * Track toast clicked (engagement)
 */
export function trackToastClicked(
  widgetId: string,
  contentId: string,
  toastType: ToastType,
  journeyStage: JourneyStage,
  itemId: string
): void {
  trackEvent({
    widgetId,
    contentId,
    eventType: 'widget_interaction',
    eventData: {
      interaction_type: 'toast_clicked' as InteractionType,
      toast_type: toastType,
      journey_stage: journeyStage,
      item_id: itemId,
    },
  });
}

/**
 * Track CTA clicked (conversion - North Star!)
 */
export function trackCTAClicked(
  widgetId: string,
  contentId: string,
  ctaId: string,
  toastType: ToastType,
  journeyStage: JourneyStage,
  itemId: string
): void {
  trackEvent({
    widgetId,
    contentId,
    eventType: 'widget_conversion',
    eventData: {
      cta_id: ctaId,
      toast_type: toastType,
      journey_stage: journeyStage,
      item_id: itemId,
    },
  });
}

/**
 * Get or create session ID (expires when tab closes)
 */
function getSessionId(): string {
  const key = 'askito_session_id';
  let sessionId = sessionStorage.getItem(key);

  if (!sessionId) {
    sessionId = generateId();
    sessionStorage.setItem(key, sessionId);
  }

  return sessionId;
}

/**
 * Get or create persistent user ID
 */
function getUserId(): string {
  const key = 'askito_user_id';
  let userId = localStorage.getItem(key);

  if (!userId) {
    userId = generateId();
    localStorage.setItem(key, userId);
  }

  return userId;
}

/**
 * Generate unique ID
 */
function generateId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Fallback: use crypto.getRandomValues for older browsers
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
  }
  return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
}
