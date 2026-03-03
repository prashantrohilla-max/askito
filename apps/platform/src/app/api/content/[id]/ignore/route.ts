import { NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import { requireOrg } from "@/lib/auth";
import { logError, logAudit } from "@/lib/logger";
import { createDb } from "@/lib/db";
import * as schema from "@askito/db";

// POST /api/content/[id]/ignore - Ignore content
export async function POST(
	_request: Request,
	{ params }: { params: Promise<{ id: string }> }
) {
	try {
		const { orgId, userId, env } = await requireOrg();
		const { id } = await params;
		const db = createDb(env.DATABASE.connectionString);

		const [content] = await db
			.select({ id: schema.content.id, status: schema.content.status })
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

		if (content.status !== "processed") {
			return NextResponse.json(
				{ error: "Only processed content can be ignored" },
				{ status: 400 }
			);
		}

		await db
			.update(schema.content)
			.set({
				status: "ignored",
				ignoredAt: new Date(),
				updatedAt: new Date(),
			})
			.where(
				and(
					eq(schema.content.id, id),
					eq(schema.content.organizationId, orgId)
				)
			);

		logAudit("content.ignore", { orgId, userId, resourceId: id });
		return NextResponse.json({ success: true });
	} catch (error) {
		if (error instanceof Error && error.message === "Unauthorized") {
			return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
		}
		logError("Error ignoring content", error);
		return NextResponse.json(
			{ error: "Failed to ignore content" },
			{ status: 500 }
		);
	}
}
