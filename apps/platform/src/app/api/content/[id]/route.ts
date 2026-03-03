import { NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import { requireOrg } from "@/lib/auth";
import { logError, logAudit } from "@/lib/logger";
import { createDb } from "@/lib/db";
import * as schema from "@askito/db";

interface CTAInput {
	id: string;
	headline: string;
	sub_headline: string;
	button_text: string;
	link: string;
}

interface QuestionInput {
	id: string;
	position: number;
	stage: string;
	question: string;
	answer: string;
	cta: CTAInput;
}

interface ResultInput {
	meta: {
		id: string;
		content_type: string;
		overall_stage: string;
		primary_goal: string;
		brand_voice: string;
	};
	summary: {
		id: string;
		content: string;
	};
	questions: QuestionInput[];
}

function isValidResult(result: unknown): result is ResultInput {
	if (!result || typeof result !== "object") return false;
	const r = result as Record<string, unknown>;

	// Validate meta
	if (!r.meta || typeof r.meta !== "object") return false;
	const meta = r.meta as Record<string, unknown>;
	if (typeof meta.id !== "string" || typeof meta.content_type !== "string") return false;

	// Validate summary
	if (!r.summary || typeof r.summary !== "object") return false;
	const summary = r.summary as Record<string, unknown>;
	if (typeof summary.id !== "string" || typeof summary.content !== "string") return false;

	// Validate questions
	if (!Array.isArray(r.questions)) return false;
	for (const q of r.questions) {
		if (!q || typeof q !== "object") return false;
		const question = q as Record<string, unknown>;
		if (typeof question.id !== "string" || typeof question.question !== "string" || typeof question.answer !== "string") return false;

		// Validate CTA
		if (!question.cta || typeof question.cta !== "object") return false;
		const cta = question.cta as Record<string, unknown>;
		if (typeof cta.headline !== "string" || typeof cta.button_text !== "string" || typeof cta.link !== "string") return false;
	}

	return true;
}

// PATCH /api/content/[id] - Update content result (summary, questions, CTAs)
export async function PATCH(
	request: Request,
	{ params }: { params: Promise<{ id: string }> }
) {
	try {
		const { orgId, userId, env } = await requireOrg();
		const { id } = await params;
		const body = (await request.json()) as { result?: unknown };

		if (!body.result || !isValidResult(body.result)) {
			return NextResponse.json(
				{ error: "Invalid result format" },
				{ status: 400 }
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
			return NextResponse.json(
				{ error: "Content not found" },
				{ status: 404 }
			);
		}

		// Only allow editing processed or live content
		if (content.status !== "processed" && content.status !== "live") {
			return NextResponse.json(
				{ error: "Content cannot be edited in its current state" },
				{ status: 400 }
			);
		}

		await db
			.update(schema.content)
			.set({
				result: body.result,
				updatedAt: new Date(),
			})
			.where(
				and(
					eq(schema.content.id, id),
					eq(schema.content.organizationId, orgId)
				)
			);

		// Purge KV cache if content is live
		if (content.status === "live") {
			const kv = (env as unknown as Record<string, unknown>).CONTENT_CACHE as KVNamespace | undefined;
			if (kv) {
				await kv.delete(`content:${content.widgetId}:${content.urlHash}`).catch(() => {});
			}
		}

		logAudit("content.update", { orgId, userId, resourceId: id });
		return NextResponse.json({ success: true });
	} catch (error) {
		if (error instanceof Error && error.message === "Unauthorized") {
			return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
		}
		logError("Error updating content", error);
		return NextResponse.json(
			{ error: "Failed to update content" },
			{ status: 500 }
		);
	}
}
