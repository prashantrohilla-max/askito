# Askito Widget Analytics API

## Overview

The Askito widget tracks user interactions through a simple funnel:

```
Widget Loaded → Toast Shown → Toast Clicked → CTA Clicked
    │              │              │              │
 Baseline     Impression    Engagement     Conversion
```

## Endpoint

```
POST https://api.askito.ai/v1/analytics/track
Content-Type: application/json
```

## Base Payload Structure

All events share this structure:

```json
{
  "widgetId": "string",      // Widget identifier (e.g., "wk_abc123")
  "contentId": "string",     // Content identifier (e.g., "cnt_xyz789")
  "eventType": "string",     // Event type (see below)
  "sessionId": "string",     // Session ID (UUID, expires when tab closes)
  "userId": "string",        // Persistent user ID (UUID, stored in localStorage)
  "eventData": {
    "timestamp": "number",   // Unix timestamp in milliseconds
    // ... event-specific fields
  }
}
```

## Event Types

### 1. `widget_loaded` (Baseline)

Fired when the widget successfully loads content on a page.

```json
{
  "widgetId": "wk_abc123",
  "contentId": "cnt_xyz789",
  "eventType": "widget_loaded",
  "sessionId": "550e8400-e29b-41d4-a716-446655440000",
  "userId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "eventData": {
    "timestamp": 1738771200000,
    "page_url": "https://example.com/pricing",
    "viewport_width": 1440,
    "viewport_height": 900
  }
}
```

| Field | Type | Description |
|-------|------|-------------|
| `page_url` | string | Full URL of the page |
| `viewport_width` | number | Browser viewport width in pixels |
| `viewport_height` | number | Browser viewport height in pixels |

---

### 2. `widget_interaction` - Toast Shown (Impression)

Fired when a toast notification appears on screen.

```json
{
  "widgetId": "wk_abc123",
  "contentId": "cnt_xyz789",
  "eventType": "widget_interaction",
  "sessionId": "550e8400-e29b-41d4-a716-446655440000",
  "userId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "eventData": {
    "timestamp": 1738771205000,
    "interaction_type": "toast_shown",
    "toast_type": "summary",
    "journey_stage": "awareness",
    "item_id": "sum_abc123"
  }
}
```

| Field | Type | Values | Description |
|-------|------|--------|-------------|
| `interaction_type` | string | `"toast_shown"` | Interaction subtype |
| `toast_type` | string | `"summary"` \| `"question"` | Type of content shown |
| `journey_stage` | string | `"awareness"` \| `"discovery"` \| `"consideration"` \| `"decision"` | Customer journey stage |
| `item_id` | string | - | ID of the summary or question shown |

---

### 3. `widget_interaction` - Toast Clicked (Engagement)

Fired when user clicks/taps a toast to expand it.

```json
{
  "widgetId": "wk_abc123",
  "contentId": "cnt_xyz789",
  "eventType": "widget_interaction",
  "sessionId": "550e8400-e29b-41d4-a716-446655440000",
  "userId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "eventData": {
    "timestamp": 1738771210000,
    "interaction_type": "toast_clicked",
    "toast_type": "question",
    "journey_stage": "consideration",
    "item_id": "q_def456"
  }
}
```

| Field | Type | Values | Description |
|-------|------|--------|-------------|
| `interaction_type` | string | `"toast_clicked"` | Interaction subtype |
| `toast_type` | string | `"summary"` \| `"question"` | Type of content clicked |
| `journey_stage` | string | `"awareness"` \| `"discovery"` \| `"consideration"` \| `"decision"` | Customer journey stage |
| `item_id` | string | - | ID of the summary or question clicked |

---

### 4. `widget_conversion` - CTA Clicked (Conversion)

Fired when user clicks a CTA button. **This is the North Star metric.**

```json
{
  "widgetId": "wk_abc123",
  "contentId": "cnt_xyz789",
  "eventType": "widget_conversion",
  "sessionId": "550e8400-e29b-41d4-a716-446655440000",
  "userId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "eventData": {
    "timestamp": 1738771220000,
    "cta_id": "cta_789",
    "toast_type": "question",
    "journey_stage": "decision",
    "item_id": "q_ghi789"
  }
}
```

| Field | Type | Values | Description |
|-------|------|--------|-------------|
| `cta_id` | string | - | ID of the CTA that was clicked |
| `toast_type` | string | `"summary"` \| `"question"` | Content type that led to conversion |
| `journey_stage` | string | `"awareness"` \| `"discovery"` \| `"consideration"` \| `"decision"` | Stage where conversion occurred |
| `item_id` | string | - | ID of the summary or question containing the CTA |

---

## Enums Reference

### `eventType`
| Value | Description |
|-------|-------------|
| `widget_loaded` | Widget initialized successfully |
| `widget_interaction` | User interaction (impression or engagement) |
| `widget_conversion` | User converted (clicked CTA) |

### `interaction_type`
| Value | Description |
|-------|-------------|
| `toast_shown` | Toast appeared on screen (impression) |
| `toast_clicked` | User clicked toast to expand (engagement) |

### `toast_type`
| Value | Description |
|-------|-------------|
| `summary` | AI-generated summary content |
| `question` | FAQ/question content |

### `journey_stage`
| Value | Scroll Depth | Description |
|-------|--------------|-------------|
| `awareness` | First scroll | Summary toast - user becomes aware |
| `discovery` | 33% | FAQ #1 - user discovers details |
| `consideration` | 66% | FAQ #2 - user considers options |
| `decision` | 90% | FAQ #3 - user ready to decide |

---

## Key Metrics

### Funnel Metrics

```
Impression Rate = COUNT(toast_shown) / COUNT(widget_loaded)
Engagement Rate = COUNT(toast_clicked) / COUNT(toast_shown)
Conversion Rate = COUNT(cta_clicked) / COUNT(toast_clicked)
```

### Segmentation Dimensions

- **By Content Type**: `toast_type` (summary vs question)
- **By Journey Stage**: `journey_stage` (awareness → decision)
- **By Specific Content**: `item_id` (individual summary/question performance)
- **By Widget**: `widgetId`
- **By Page Content**: `contentId`

---

## Session & User Identification

| ID | Storage | Lifecycle | Purpose |
|----|---------|-----------|---------|
| `sessionId` | sessionStorage | Tab session | Track single visit journey |
| `userId` | localStorage | Persistent | Track returning users |

Both are UUIDs generated client-side using `crypto.randomUUID()` (with fallback for older browsers).

---

## Notes

- All events are fire-and-forget (non-blocking)
- Events include `keepalive: true` for page close scenarios
- Failed requests are silently ignored (widget never breaks)
- Timestamps are Unix milliseconds (client-side)
