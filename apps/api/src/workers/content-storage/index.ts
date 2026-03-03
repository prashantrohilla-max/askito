// =============================================================================
// Content Storage Worker
// =============================================================================
// Consumes content-storage queue
// Responsibilities:
// 1. Store HTML in R2
// 2. Extract title from HTML
// 3. Create database record with status='pending'
// 4. Push to content-processing queue for AI processing

import { Client } from 'pg';
import { drizzle, NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq, and } from 'drizzle-orm';
import { content } from '@askito/db';

// Environment bindings
interface Env {
  DATABASE: Hyperdrive;
  CONTENT_STORAGE: R2Bucket;
  CONTENT_PROCESSING_QUEUE: Queue<ContentProcessingMessage>;
}

// Message to send to content-processing queue
interface ContentProcessingMessage {
  contentId: string;
}

// Message type from queue (matches ContentQueueMessage from API worker)
interface ContentStorageMessage {
  contentId: string;
  widgetId: string;
  organizationId: string;
  url: string;
  urlHash: string;
  html: string;
  title: string;
  requestId?: string;
}

export default {
  /**
   * Queue consumer handler
   * Triggered automatically when messages arrive in content-storage queue
   * Uses a single DB connection for the entire batch
   */
  async queue(batch: MessageBatch<ContentStorageMessage>, env: Env): Promise<void> {
    const client = new Client({ connectionString: env.DATABASE.connectionString });
    await client.connect();
    const db = drizzle(client, { schema: { content } });

    try {
      for (const message of batch.messages) {
        try {
          await storeContentMessage(message.body, env, db);
          message.ack(); // Mark message as successfully processed
        } catch (error) {
          console.error(`Failed to store content: ${error instanceof Error ? error.message : 'Unknown error'}`);
          message.retry(); // Retry message (automatic exponential backoff)
        }
      }
    } finally {
      await client.end();
    }
  },
};

/**
 * Store a single content message
 * Handles: R2 storage, title extraction, DB insert with status='pending'
 */
async function storeContentMessage(
  msg: ContentStorageMessage,
  env: Env,
  db: NodePgDatabase<{ content: typeof content }>
): Promise<void> {
  const { contentId, widgetId, organizationId, url, urlHash, html, title, requestId } = msg;
  const logPrefix = requestId ? `[${requestId}] ` : '';

  console.log(`${logPrefix}Storing content: ${contentId} (${url})`);

    // Check if content already exists
    const existingContent = await db.query.content.findFirst({
      where: and(eq(content.widgetId, widgetId), eq(content.urlHash, urlHash)),
    });

    // If already processed or live, skip (don't re-store already processed content)
    if (existingContent?.status === 'processed' || existingContent?.status === 'live') {
      console.log(`${logPrefix}Content already processed/live: ${contentId}`);
      return;
    }

    // If pending or processing, skip (content is already in the pipeline)
    if (
      existingContent &&
      existingContent.id !== contentId &&
      (existingContent.status === 'pending' || existingContent.status === 'processing')
    ) {
      console.log(`${logPrefix}Content already exists: ${existingContent.id}`);
      return;
    }

    // 1. Store HTML in R2
    let htmlPath = '';
    try {
      htmlPath = await storeHtml(env.CONTENT_STORAGE, widgetId, url, urlHash, html);
      console.log(`${logPrefix}Stored HTML in R2: ${htmlPath}`);
    } catch (error) {
      console.error(`${logPrefix}Failed to store HTML in R2: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw new Error('R2 storage failed');
    }

    // 2. Extract title and word count from HTML
    const contentTitle = title || extractTitle(html) || url;
    const wordCount = extractWordCount(html);

    console.log(`${logPrefix}Extracted word count: ${wordCount} words`);

    // 3. Create database record with status='pending'
    // The content ID to use for processing (either new or existing failed content)
    let processingContentId = contentId;

    try {
      if (existingContent && existingContent.status === 'failed') {
        // Update existing failed content
        await db
          .update(content)
          .set({
            status: 'pending',
            htmlPath: htmlPath,
            title: contentTitle,
            wordCount: wordCount,
            errorMessage: null,
            updatedAt: new Date(),
            detectedAt: new Date(),
          })
          .where(eq(content.id, existingContent.id));

        processingContentId = existingContent.id;
        console.log(`${logPrefix}Updated existing content: ${existingContent.id}`);
      } else {
        // Create new content record (ON CONFLICT handles race between concurrent queue messages)
        const inserted = await db.insert(content).values({
          id: contentId,
          organizationId: organizationId,
          widgetId: widgetId,
          url: url,
          urlHash: urlHash,
          title: contentTitle,
          htmlPath: htmlPath,
          wordCount: wordCount,
          status: 'pending',
          createdAt: new Date(),
          updatedAt: new Date(),
          detectedAt: new Date(),
        }).onConflictDoNothing({ target: [content.widgetId, content.urlHash] });

        if (inserted.rowCount === 0) {
          console.log(`${logPrefix}Content already exists (concurrent insert): ${contentId}`);
          return;
        }

        console.log(`${logPrefix}Created new content: ${contentId}`);
      }
    } catch (error) {
      console.error(`${logPrefix}Failed to insert/update database record: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw new Error('Database operation failed');
    }

    // 4. Push to content-processing queue for AI processing
    try {
      await env.CONTENT_PROCESSING_QUEUE.send({ contentId: processingContentId });
      console.log(`${logPrefix}Queued for processing: ${processingContentId}`);
    } catch (error) {
      console.error(`${logPrefix}Failed to queue for processing: ${error instanceof Error ? error.message : 'Unknown error'}`);
      // Don't throw - content is stored, processing can be retried later
    }

    console.log(`${logPrefix}Content stored and queued: ${processingContentId}`);
}

/**
 * Store HTML content in R2
 */
async function storeHtml(
  r2: R2Bucket,
  widgetId: string,
  url: string,
  urlHash: string,
  html: string
): Promise<string> {
  // Validate urlHash format to prevent path traversal in R2 keys
  if (!/^[a-f0-9]{16}$/.test(urlHash)) {
    throw new Error('Invalid URL hash format');
  }

  const path = `html/${widgetId}/${urlHash}.html`;

  await r2.put(path, html, {
    httpMetadata: {
      contentType: 'text/html; charset=utf-8',
    },
    customMetadata: {
      url: url,
      widgetId: widgetId,
      storedAt: new Date().toISOString(),
    },
  });

  return path;
}

/**
 * Extract title from HTML
 */
function extractTitle(html: string): string | null {
  const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  if (titleMatch && titleMatch[1]) {
    return titleMatch[1].trim();
  }
  return null;
}

/**
 * Extract word count from HTML
 * Strips tags, scripts, styles and counts words
 */
function extractWordCount(html: string): number {
  // Remove script and style tags with their content
  let text = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  text = text.replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '');

  // Remove HTML tags
  text = text.replace(/<[^>]+>/g, ' ');

  // Decode common HTML entities
  text = text.replace(/&nbsp;/g, ' ');
  text = text.replace(/&amp;/g, '&');
  text = text.replace(/&lt;/g, '<');
  text = text.replace(/&gt;/g, '>');
  text = text.replace(/&quot;/g, '"');

  // Clean up whitespace and count words
  text = text.replace(/\s+/g, ' ').trim();

  if (!text) return 0;

  return text.split(/\s+/).length;
}
