import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { requireOrg } from "@/lib/auth";
import { logError } from "@/lib/logger";
import { createDb } from "@/lib/db";
import * as schema from "@askito/db";

// POST /api/onboarding/complete - Mark onboarding as completed
export async function POST() {
	try {
		const { orgId, env } = await requireOrg();
		const db = createDb(env.DATABASE.connectionString);

		await db
			.update(schema.organization)
			.set({ onboardingCompletedAt: new Date() })
			.where(eq(schema.organization.id, orgId));

		return NextResponse.json({ success: true });
	} catch (error) {
		if (error instanceof Error && error.message === "Unauthorized") {
			return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
		}
		logError("Error completing onboarding", error);
		return NextResponse.json(
			{ error: "Failed to complete onboarding" },
			{ status: 500 }
		);
	}
}
