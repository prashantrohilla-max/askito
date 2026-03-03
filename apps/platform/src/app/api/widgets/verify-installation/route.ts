import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { requireOrg } from "@/lib/auth";
import { logError } from "@/lib/logger";
import { createDb } from "@/lib/db";
import * as schema from "@askito/db";

// POST /api/widgets/verify-installation - Check if widget has detected any content
export async function POST() {
	try {
		const { orgId, env } = await requireOrg();
		const db = createDb(env.DATABASE.connectionString);

		// Get the organization's widget
		const [widget] = await db
			.select({ id: schema.widget.id })
			.from(schema.widget)
			.where(eq(schema.widget.organizationId, orgId))
			.limit(1);

		if (!widget) {
			return NextResponse.json(
				{ error: "No widget found" },
				{ status: 404 }
			);
		}

		// Check if any content has been detected for this widget
		const [contentRecord] = await db
			.select({ id: schema.content.id })
			.from(schema.content)
			.where(eq(schema.content.widgetId, widget.id))
			.limit(1);

		if (contentRecord) {
			return NextResponse.json({
				detected: true,
				widgetId: widget.id,
			});
		}

		return NextResponse.json({
			detected: false,
			widgetId: widget.id,
		});
	} catch (error) {
		if (error instanceof Error && error.message === "Unauthorized") {
			return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
		}
		logError("Error verifying installation", error);
		return NextResponse.json(
			{ error: "Failed to verify installation" },
			{ status: 500 }
		);
	}
}
