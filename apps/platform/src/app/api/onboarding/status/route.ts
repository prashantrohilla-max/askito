import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { requireOrg } from "@/lib/auth";
import { logError } from "@/lib/logger";
import { createDb } from "@/lib/db";
import * as schema from "@askito/db";

// GET /api/onboarding/status - Check if user needs onboarding
export async function GET() {
	try {
		const { orgId, env } = await requireOrg();
		const db = createDb(env.DATABASE.connectionString);

		// Get organization to check onboarding status
		const [org] = await db
			.select({
				onboardingCompletedAt: schema.organization.onboardingCompletedAt,
			})
			.from(schema.organization)
			.where(eq(schema.organization.id, orgId))
			.limit(1);

		// Check if there's a widget (indicates some setup was done)
		const [widget] = await db
			.select({ id: schema.widget.id })
			.from(schema.widget)
			.where(eq(schema.widget.organizationId, orgId))
			.limit(1);

		const needsOnboarding = !org?.onboardingCompletedAt;
		const hasWidget = !!widget;

		// Determine redirect path
		let redirectTo: string;
		if (!needsOnboarding) {
			redirectTo = "/dashboard";
		} else if (hasWidget) {
			// Has widget but onboarding not marked complete - go to install step
			redirectTo = "/onboarding/install";
		} else {
			// No widget yet - start from beginning
			redirectTo = "/onboarding";
		}

		return NextResponse.json({
			needsOnboarding,
			hasWidget,
			redirectTo,
		});
	} catch (error) {
		if (error instanceof Error && error.message === "Unauthorized") {
			return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
		}
		logError("Error checking onboarding status", error);
		return NextResponse.json(
			{ error: "Failed to check onboarding status" },
			{ status: 500 }
		);
	}
}
