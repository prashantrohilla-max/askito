import { NextRequest, NextResponse } from "next/server";
import { eq, and, sql, notInArray } from "drizzle-orm";
import { requireOrg } from "@/lib/auth";
import { logError } from "@/lib/logger";
import { createDb } from "@/lib/db";
import * as schema from "@askito/db";

// GET /api/content - List content for the organization
export async function GET(request: NextRequest) {
	try {
		const { orgId, env } = await requireOrg();
		const db = createDb(env.DATABASE.connectionString);

		const status = request.nextUrl.searchParams.get("status");

		// Parse pagination parameters
		const page = Math.max(1, Number.parseInt(request.nextUrl.searchParams.get("page") || "1", 10) || 1);
		const limit = Math.min(100, Math.max(1, Number.parseInt(request.nextUrl.searchParams.get("limit") || "25", 10) || 25));
		const offset = (page - 1) * limit;

		// Build where conditions
		const baseCondition = eq(schema.content.organizationId, orgId);

		let whereCondition;
		if (status === "processed") {
			whereCondition = and(baseCondition, eq(schema.content.status, "processed"));
		} else if (status === "live") {
			whereCondition = and(baseCondition, eq(schema.content.status, "live"));
		} else {
			// "all" - exclude pending and processing (not actionable)
			whereCondition = and(
				baseCondition,
				notInArray(schema.content.status, ["pending", "processing"])
			);
		}

		// Get total count for pagination
		const [{ count: total }] = await db
			.select({ count: sql<number>`count(*)::int` })
			.from(schema.content)
			.where(whereCondition);

		// Fetch content
		const contentList = await db
			.select({
				id: schema.content.id,
				url: schema.content.url,
				title: schema.content.title,
				status: schema.content.status,
				wordCount: schema.content.wordCount,
				result: schema.content.result,
				detectedAt: schema.content.detectedAt,
				processedAt: schema.content.processedAt,
				publishedAt: schema.content.publishedAt,
			})
			.from(schema.content)
			.where(whereCondition)
			.orderBy(sql`${schema.content.detectedAt} DESC`)
			.limit(limit)
			.offset(offset);

		// Get counts for tab badges
		const countRows = await db
			.select({
				status: schema.content.status,
				count: sql<number>`count(*)::int`,
			})
			.from(schema.content)
			.where(baseCondition)
			.groupBy(schema.content.status);

		const countMap: Record<string, number> = {};
		for (const row of countRows) {
			countMap[row.status] = row.count;
		}

		const counts = {
			needsReview: countMap["processed"] || 0,
			live: countMap["live"] || 0,
			all:
				(countMap["processed"] || 0) +
				(countMap["live"] || 0) +
				(countMap["ignored"] || 0) +
				(countMap["failed"] || 0),
		};

		const totalPages = Math.ceil(total / limit);

		return NextResponse.json({
			content: contentList,
			counts,
			pagination: {
				page,
				limit,
				total,
				totalPages,
				hasNext: page < totalPages,
				hasPrev: page > 1,
			},
		});
	} catch (error) {
		if (error instanceof Error && error.message === "Unauthorized") {
			return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
		}
		logError("Error fetching content", error);
		return NextResponse.json(
			{ error: "Failed to fetch content" },
			{ status: 500 }
		);
	}
}
