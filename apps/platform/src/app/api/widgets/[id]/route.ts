import { NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import { requireOrg } from "@/lib/auth";
import { logError } from "@/lib/logger";
import { createDb } from "@/lib/db";
import * as schema from "@askito/db";

// PATCH /api/widgets/[id] - Update widget settings
export async function PATCH(
	request: Request,
	{ params }: { params: Promise<{ id: string }> }
) {
	try {
		const { orgId, env } = await requireOrg();
		const { id } = await params;
		const body = (await request.json()) as Record<string, unknown>;
		const { allowedPaths } = body as { allowedPaths?: string[] | null };

		const db = createDb(env.DATABASE.connectionString);

		// Verify widget belongs to this organization
		const [widget] = await db
			.select({ id: schema.widget.id })
			.from(schema.widget)
			.where(
				and(
					eq(schema.widget.id, id),
					eq(schema.widget.organizationId, orgId)
				)
			)
			.limit(1);

		if (!widget) {
			return NextResponse.json(
				{ error: "Widget not found" },
				{ status: 404 }
			);
		}

		// Whitelist: only allowed fields can be updated
		const updates: { allowedPaths?: string[] | null; updatedAt: Date } = {
			updatedAt: new Date(),
		};

		if ("allowedPaths" in body) {
			// Normalize: strip trailing slashes from each path, filter empty strings
			if (allowedPaths === null || (Array.isArray(allowedPaths) && allowedPaths.length === 0)) {
				updates.allowedPaths = null;
			} else if (Array.isArray(allowedPaths)) {
				updates.allowedPaths = allowedPaths
					.map((p) => String(p).trim().replace(/\/+$/, ""))
					.filter((p) => p.startsWith("/") && p.length > 0);
			}
		}

		await db
			.update(schema.widget)
			.set(updates)
			.where(
				and(
					eq(schema.widget.id, id),
					eq(schema.widget.organizationId, orgId)
				)
			);

		const [updated] = await db
			.select({
				id: schema.widget.id,
				organizationId: schema.widget.organizationId,
				domain: schema.widget.domain,
				name: schema.widget.name,
				status: schema.widget.status,
				viewLimit: schema.widget.viewLimit,
				primaryColor: schema.widget.primaryColor,
				allowedPaths: schema.widget.allowedPaths,
				createdAt: schema.widget.createdAt,
				updatedAt: schema.widget.updatedAt,
			})
			.from(schema.widget)
			.where(
				and(
					eq(schema.widget.id, id),
					eq(schema.widget.organizationId, orgId)
				)
			)
			.limit(1);

		return NextResponse.json({ widget: updated });
	} catch (error) {
		if (error instanceof Error && error.message === "Unauthorized") {
			return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
		}
		logError("Error updating widget", error);
		return NextResponse.json(
			{ error: "Failed to update widget" },
			{ status: 500 }
		);
	}
}
