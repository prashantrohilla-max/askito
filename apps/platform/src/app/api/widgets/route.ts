import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { requireOrg } from "@/lib/auth";
import { logError } from "@/lib/logger";
import { createDb } from "@/lib/db";
import * as schema from "@askito/db";
import {
	generateWidgetId,
	normalizeDomain,
	isValidDomain,
} from "@/lib/widget";

// GET /api/widgets - Get the organization's widget
export async function GET() {
	try {
		const { orgId, env } = await requireOrg();
		const db = createDb(env.DATABASE.connectionString);

		const [widget] = await db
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
			.where(eq(schema.widget.organizationId, orgId))
			.limit(1);

		if (!widget) {
			return NextResponse.json({ widget: null });
		}

		return NextResponse.json({ widget });
	} catch (error) {
		if (error instanceof Error && error.message === "Unauthorized") {
			return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
		}
		logError("Error fetching widget", error);
		return NextResponse.json(
			{ error: "Failed to fetch widget" },
			{ status: 500 }
		);
	}
}

// POST /api/widgets - Create a new widget
export async function POST(request: Request) {
	try {
		const { orgId, env } = await requireOrg();
		const body = (await request.json()) as { domain?: string; name?: string };
		const { domain: rawDomain, name } = body;

		if (!rawDomain) {
			return NextResponse.json(
				{ error: "Domain is required" },
				{ status: 400 }
			);
		}

		// Normalize and validate domain
		const domain = normalizeDomain(rawDomain);

		if (!isValidDomain(domain)) {
			return NextResponse.json(
				{ error: "Invalid domain format" },
				{ status: 400 }
			);
		}

		const db = createDb(env.DATABASE.connectionString);

		// Check if organization already has a widget
		const [existingOrgWidget] = await db
			.select({ id: schema.widget.id })
			.from(schema.widget)
			.where(eq(schema.widget.organizationId, orgId))
			.limit(1);

		if (existingOrgWidget) {
			return NextResponse.json(
				{ error: "Organization already has a widget" },
				{ status: 400 }
			);
		}

		// Check if domain is already registered by another organization
		const [existingDomainWidget] = await db
			.select({ id: schema.widget.id })
			.from(schema.widget)
			.where(eq(schema.widget.domain, domain))
			.limit(1);

		if (existingDomainWidget) {
			return NextResponse.json(
				{ error: "This domain is already registered" },
				{ status: 400 }
			);
		}

		// Create the widget
		const widgetId = generateWidgetId();
		const now = new Date();

		await db.insert(schema.widget).values({
			id: widgetId,
			organizationId: orgId,
			domain,
			name: name || null,
			status: "active",
			createdAt: now,
			updatedAt: now,
		});

		const [widget] = await db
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
			.where(eq(schema.widget.id, widgetId))
			.limit(1);

		return NextResponse.json({ widget }, { status: 201 });
	} catch (error) {
		if (error instanceof Error && error.message === "Unauthorized") {
			return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
		}
		logError("Error creating widget", error);
		return NextResponse.json(
			{ error: "Failed to create widget" },
			{ status: 500 }
		);
	}
}
