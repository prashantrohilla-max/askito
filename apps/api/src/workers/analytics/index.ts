// =============================================================================
// Analytics Queue Consumer Worker
// =============================================================================
// Consumes analytics-events queue and batch-inserts into database
// Optimized for high-throughput event ingestion

import { Client } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { analytics } from '@askito/db';

// Environment bindings
interface Env {
  DATABASE: Hyperdrive;
}

// Analytics event message from queue
interface AnalyticsQueueMessage {
  widget_id: string;
  content_id: string | null;
  event_type: 'widget_loaded' | 'widget_interaction' | 'widget_conversion';
  session_id: string;
  user_id: string | null;
  ip_address: string | null;
  user_agent: string | null;
  referrer: string | null;
  event_data: Record<string, unknown> | null;
  timestamp: number;
  request_id?: string;
}

// Type enums matching schema
type InteractionType = 'toast_shown' | 'toast_clicked';
type ToastType = 'summary' | 'question';
type JourneyStage = 'awareness' | 'discovery' | 'consideration' | 'decision';

// Allowed enum values for validation
const VALID_INTERACTION_TYPES: string[] = ['toast_shown', 'toast_clicked'];
const VALID_TOAST_TYPES: string[] = ['summary', 'question'];
const VALID_JOURNEY_STAGES: string[] = ['awareness', 'discovery', 'consideration', 'decision'];

/**
 * Extract promoted fields from event_data based on event_type.
 * Validates enum values — invalid values are stored as null.
 */
function extractPromotedFields(eventType: string, eventData: Record<string, unknown> | null) {
  if (!eventData) return {};

  const result: {
    interactionType?: InteractionType | null;
    toastType?: ToastType | null;
    journeyStage?: JourneyStage | null;
    itemId?: string | null;
    ctaId?: string | null;
  } = {};

  // Extract common fields for interaction and conversion events
  if (eventType === 'widget_interaction' || eventType === 'widget_conversion') {
    const tt = String(eventData.toast_type || '');
    result.toastType = VALID_TOAST_TYPES.includes(tt) ? (tt as ToastType) : null;
    const js = String(eventData.journey_stage || '');
    result.journeyStage = VALID_JOURNEY_STAGES.includes(js) ? (js as JourneyStage) : null;
    result.itemId = typeof eventData.item_id === 'string' ? eventData.item_id.slice(0, 100) : null;
  }

  // Interaction-specific fields
  if (eventType === 'widget_interaction') {
    const it = String(eventData.interaction_type || '');
    result.interactionType = VALID_INTERACTION_TYPES.includes(it) ? (it as InteractionType) : null;
  }

  // Conversion-specific fields
  if (eventType === 'widget_conversion') {
    result.ctaId = typeof eventData.cta_id === 'string' ? eventData.cta_id.slice(0, 100) : null;
  }

  return result;
}

export default {
  /**
   * Queue consumer handler
   * Triggered automatically when messages arrive in analytics-events queue
   * Processes messages in batches for optimal database performance
   */
  async queue(batch: MessageBatch<AnalyticsQueueMessage>, env: Env): Promise<void> {
    console.log(`Processing ${batch.messages.length} analytics events`);

    // Get database connection
    const client = new Client({ connectionString: env.DATABASE.connectionString });
    await client.connect();
    const db = drizzle(client, { schema: { analytics } });

    // Prepare batch insert values
    const values = batch.messages.map((message) => {
      // Extract promoted fields from event_data
      const promoted = extractPromotedFields(message.body.event_type, message.body.event_data);

      return {
        widgetId: message.body.widget_id,
        contentId: message.body.content_id,
        eventType: message.body.event_type,
        sessionId: message.body.session_id,
        userId: message.body.user_id,
        ipAddress: message.body.ip_address,
        userAgent: message.body.user_agent,
        referrer: message.body.referrer,
        // Promoted fields (for fast indexed queries)
        interactionType: promoted.interactionType || null,
        toastType: promoted.toastType || null,
        journeyStage: promoted.journeyStage || null,
        itemId: promoted.itemId || null,
        ctaId: promoted.ctaId || null,
        // Keep event_data for non-promoted fields (viewport, page_url, etc.)
        eventData: message.body.event_data ? JSON.stringify(message.body.event_data) : null,
        createdAt: new Date(message.body.timestamp),
      };
    });

    try {
      // Batch insert all events in a single database transaction
      await db.insert(analytics).values(values);

      console.log(`Inserted ${values.length} analytics events into database`);

      // Acknowledge all messages as successfully processed
      batch.messages.forEach((message) => message.ack());
    } catch (error) {
      console.error(`Failed to insert analytics events: ${error instanceof Error ? error.message : 'Unknown error'}`);

      // Retry all messages (automatic exponential backoff)
      batch.messages.forEach((message) => message.retry());
    } finally {
      await client.end();
    }
  },
};
