import { NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import { requireOrg } from "@/lib/auth";
import { logError, logAudit } from "@/lib/logger";
import { createDb } from "@/lib/db";
import * as schema from "@askito/db";
import { checkRateLimit } from "@/lib/rate-limit";

// POST /api/content/[id]/regenerate - Regenerate content (processed/live → pending)
export async function POST(
	_request: Request,
	{ params }: { params: Promise<{ id: string }> }
) {
	try {
		const { orgId, userId, env } = await requireOrg();
		const { id } = await params;

		// Rate limit: 20 regenerations per hour per org
		const { allowed } = await checkRateLimit(`regen:${orgId}`, 20, 3600);
		if (!allowed) {
			return NextResponse.json(
				{ error: "Too many requests. Please try again later." },
				{ status: 429 }
			);
		}

		const db = createDb(env.DATABASE.connectionString);

		// Fetch content and verify ownership
		const [content] = await db
			.select({
				id: schema.content.id,
				status: schema.content.status,
				widgetId: schema.content.widgetId,
				urlHash: schema.content.urlHash,
			})
			.from(schema.content)
			.where(
				and(
					eq(schema.content.id, id),
					eq(schema.content.organizationId, orgId)
				)
			)
			.limit(1);

		if (!content) {
			return NextResponse.json({ error: "Content not found" }, { status: 404 });
		}

		if (content.status !== "processed" && content.status !== "live") {
			return NextResponse.json(
				{ error: "Only processed or live content can be regenerated" },
				{ status: 400 }
			);
		}

		// Reset content for reprocessing
		await db
			.update(schema.content)
			.set({
				status: "pending",
				result: null,
				errorMessage: null,
				processedAt: null,
				updatedAt: new Date(),
			})
			.where(
				and(
					eq(schema.content.id, id),
					eq(schema.content.organizationId, orgId)
				)
			);

		// Purge KV cache so visitors don't see stale content during regeneration
		const kv = (env as unknown as Record<string, unknown>).CONTENT_CACHE as KVNamespace | undefined;
		if (kv) {
			await kv.delete(`content:${content.widgetId}:${content.urlHash}`).catch(() => {});
		}

		// Queue for processing
		await env.CONTENT_PROCESSING_QUEUE.send({ contentId: id });

		logAudit("content.regenerate", { orgId, userId, resourceId: id });
		return NextResponse.json({ success: true });
	} catch (error) {
		if (error instanceof Error && error.message === "Unauthorized") {
			return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
		}
		logError("Error regenerating content", error);
		return NextResponse.json(
			{ error: "Failed to regenerate content" },
			{ status: 500 }
		);
	}
}
