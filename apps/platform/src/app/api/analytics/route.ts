import { NextRequest, NextResponse } from "next/server";
import { eq, and, sql, gte } from "drizzle-orm";
import { requireOrg } from "@/lib/auth";
import { logError } from "@/lib/logger";
import { createDb } from "@/lib/db";
import * as schema from "@askito/db";

// GET /api/analytics - Get analytics data for the organization
export async function GET(request: NextRequest) {
	try {
		const { orgId, env } = await requireOrg();
		const db = createDb(env.DATABASE.connectionString);

		// Get time range from query params (default: last 7 days)
		const days = Math.min(90, Math.max(1, Number.parseInt(request.nextUrl.searchParams.get("days") || "7", 10) || 7));
		const startDate = new Date();
		startDate.setDate(startDate.getDate() - days);

		// Get widget for this org
		const [widget] = await db
			.select({ id: schema.widget.id })
			.from(schema.widget)
			.where(eq(schema.widget.organizationId, orgId))
			.limit(1);

		if (!widget) {
			return NextResponse.json({
				funnel: { loaded: 0, shown: 0, clicked: 0, converted: 0 },
				journeyStages: [],
				topContent: [],
				dailyTrend: [],
			});
		}

		const baseCondition = and(
			eq(schema.analytics.widgetId, widget.id),
			gte(schema.analytics.createdAt, startDate)
		);

		// Funnel metrics
		const funnelRows = await db
			.select({
				eventType: schema.analytics.eventType,
				interactionType: schema.analytics.interactionType,
				count: sql<number>`count(distinct ${schema.analytics.sessionId})::int`,
			})
			.from(schema.analytics)
			.where(baseCondition)
			.groupBy(schema.analytics.eventType, schema.analytics.interactionType);

		const funnel = {
			loaded: 0,
			shown: 0,
			clicked: 0,
			converted: 0,
		};

		for (const row of funnelRows) {
			if (row.eventType === "widget_loaded") {
				funnel.loaded = row.count;
			} else if (row.eventType === "widget_interaction") {
				if (row.interactionType === "toast_shown") {
					funnel.shown = row.count;
				} else if (row.interactionType === "toast_clicked") {
					funnel.clicked = row.count;
				}
			} else if (row.eventType === "widget_conversion") {
				funnel.converted = row.count;
			}
		}

		// Journey stage breakdown
		const journeyRows = await db
			.select({
				journeyStage: schema.analytics.journeyStage,
				shown: sql<number>`count(distinct case when ${schema.analytics.interactionType} = 'toast_shown' then ${schema.analytics.sessionId} end)::int`,
				clicked: sql<number>`count(distinct case when ${schema.analytics.interactionType} = 'toast_clicked' then ${schema.analytics.sessionId} end)::int`,
				converted: sql<number>`count(distinct case when ${schema.analytics.eventType} = 'widget_conversion' then ${schema.analytics.sessionId} end)::int`,
			})
			.from(schema.analytics)
			.where(and(baseCondition, sql`${schema.analytics.journeyStage} is not null`))
			.groupBy(schema.analytics.journeyStage);

		const stageOrder = ["awareness", "discovery", "consideration", "decision"];
		const journeyStages = stageOrder
			.map((stage) => {
				const row = journeyRows.find((r) => r.journeyStage === stage);
				return {
					stage,
					shown: row?.shown || 0,
					clicked: row?.clicked || 0,
					converted: row?.converted || 0,
				};
			})
			.filter((s) => s.shown > 0 || s.clicked > 0 || s.converted > 0);

		// Top content by conversions
		const topContentRows = await db
			.select({
				contentId: schema.analytics.contentId,
				title: schema.content.title,
				url: schema.content.url,
				shown: sql<number>`count(distinct case when ${schema.analytics.interactionType} = 'toast_shown' then ${schema.analytics.sessionId} end)::int`,
				clicked: sql<number>`count(distinct case when ${schema.analytics.interactionType} = 'toast_clicked' then ${schema.analytics.sessionId} end)::int`,
				converted: sql<number>`count(distinct case when ${schema.analytics.eventType} = 'widget_conversion' then ${schema.analytics.sessionId} end)::int`,
			})
			.from(schema.analytics)
			.leftJoin(schema.content, eq(schema.analytics.contentId, schema.content.id))
			.where(and(baseCondition, sql`${schema.analytics.contentId} is not null`))
			.groupBy(schema.analytics.contentId, schema.content.title, schema.content.url)
			.orderBy(sql`count(distinct case when ${schema.analytics.eventType} = 'widget_conversion' then ${schema.analytics.sessionId} end) desc`)
			.limit(10);

		const topContent = topContentRows.map((row) => ({
			contentId: row.contentId,
			title: row.title || "Unknown",
			url: row.url || "",
			shown: row.shown,
			clicked: row.clicked,
			converted: row.converted,
		}));

		// Daily trend (last N days)
		const dailyRows = await db
			.select({
				date: sql<string>`date(${schema.analytics.createdAt})::text`,
				loaded: sql<number>`count(distinct case when ${schema.analytics.eventType} = 'widget_loaded' then ${schema.analytics.sessionId} end)::int`,
				shown: sql<number>`count(distinct case when ${schema.analytics.interactionType} = 'toast_shown' then ${schema.analytics.sessionId} end)::int`,
				clicked: sql<number>`count(distinct case when ${schema.analytics.interactionType} = 'toast_clicked' then ${schema.analytics.sessionId} end)::int`,
				converted: sql<number>`count(distinct case when ${schema.analytics.eventType} = 'widget_conversion' then ${schema.analytics.sessionId} end)::int`,
			})
			.from(schema.analytics)
			.where(baseCondition)
			.groupBy(sql`date(${schema.analytics.createdAt})`)
			.orderBy(sql`date(${schema.analytics.createdAt})`);

		return NextResponse.json({
			funnel,
			journeyStages,
			topContent,
			dailyTrend: dailyRows,
		});
	} catch (error) {
		if (error instanceof Error && error.message === "Unauthorized") {
			return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
		}
		logError("Error fetching analytics", error);
		return NextResponse.json(
			{ error: "Failed to fetch analytics" },
			{ status: 500 }
		);
	}
}
