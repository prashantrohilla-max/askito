// =============================================================================
// Content Processing Worker Entry Point
// =============================================================================
// This worker:
// 1. Consumes content-processing queue (triggers AI workflow)
// 2. Hosts the ContentProcessingWorkflow (AI processing)
// 3. Provides health check endpoint

import { Client } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { eq, and } from 'drizzle-orm';
import { content } from '@askito/db';
import { ContentProcessingWorkflow } from './processContent';

// Export the workflow class for Cloudflare Workers
export { ContentProcessingWorkflow };

// Environment bindings
interface Env {
  DATABASE: Hyperdrive;
  CONTENT_WORKFLOW?: Workflow;
}

// Message type from queue - just contentId
interface ContentProcessingMessage {
  contentId: string;
}

// Export default worker with fetch and queue handlers
export default {
  /**
   * Fetch handler for health checks only
   */
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Health check endpoint
    if (url.pathname === '/health') {
      return new Response('Content Processing Worker is running', { status: 200 });
    }

    return new Response('Not Found', { status: 404 });
  },

  /**
   * Queue consumer handler
   * Triggered automatically when messages arrive in content-processing queue
   */
  async queue(batch: MessageBatch<ContentProcessingMessage>, env: Env): Promise<void> {
    const client = new Client({
      connectionString: env.DATABASE.connectionString,
      connectionTimeoutMillis: 5000,
      query_timeout: 10000,
    });
    try {
      await client.connect();

      const results = await Promise.allSettled(
        batch.messages.map(msg => processApprovedContent(msg.body, env, client))
      );

      for (let i = 0; i < results.length; i++) {
        if (results[i].status === 'fulfilled') {
          batch.messages[i].ack();
        } else {
          console.error('Failed to process approved content:', (results[i] as PromiseRejectedResult).reason);
          batch.messages[i].retry();
        }
      }
    } finally {
      await client.end();
    }
  },
};

/**
 * Process approved content
 * Atomically transitions status pending→processing and triggers AI workflow
 */
async function processApprovedContent(msg: ContentProcessingMessage, env: Env, client: Client): Promise<void> {
  const { contentId } = msg;

  console.log(`🔄 Processing approved content: ${contentId}`);

  const db = drizzle(client, { schema: { content } });

  // Atomic update: only transitions pending → processing (prevents race conditions)
  const [updated] = await db
    .update(content)
    .set({
      status: 'processing',
      updatedAt: new Date(),
    })
    .where(and(eq(content.id, contentId), eq(content.status, 'pending')))
    .returning();

  if (!updated) {
    console.log(`⏭️ Skipping content ${contentId}: not found or not in 'pending' status`);
    return;
  }

  console.log(`✅ Updated status to 'processing': ${contentId}`);

  // Trigger AI processing workflow
  if (!env.CONTENT_WORKFLOW) {
    await db
      .update(content)
      .set({
        status: 'pending',
        errorMessage: 'Workflow not configured',
        updatedAt: new Date(),
      })
      .where(eq(content.id, contentId));
    throw new Error('Workflow not configured');
  }

  try {
    await env.CONTENT_WORKFLOW.create({
      params: {
        contentId: updated.id,
        widgetId: updated.widgetId,
        organizationId: updated.organizationId,
        url: updated.url,
        htmlPath: updated.htmlPath,
      },
    });

    console.log(`✅ Triggered workflow for: ${contentId}`);
  } catch (error) {
    console.error('Failed to trigger workflow:', error);

    await db
      .update(content)
      .set({
        status: 'pending',
        errorMessage: 'Failed to trigger workflow',
        updatedAt: new Date(),
      })
      .where(eq(content.id, contentId));

    throw new Error('Workflow trigger failed');
  }

  console.log(`✅ Content processing started: ${contentId}`);
}
