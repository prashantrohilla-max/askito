import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { organization } from "better-auth/plugins";
import { emailHarmony } from "better-auth-harmony";
import { eq } from "drizzle-orm";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { headers } from "next/headers";
import { createDb } from "./db";
import * as schema from "@askito/db";
import { sendEmail } from "./email";

// Get auth instance with Cloudflare context
export async function getAuth() {
	const { env } = await getCloudflareContext();
	const db = createDb(env.DATABASE.connectionString);
	const baseURL = process.env.BETTER_AUTH_URL || "http://localhost:3000";

	return betterAuth({
		database: drizzleAdapter(db, {
			provider: "pg",
			schema,
		}),
		secret: process.env.BETTER_AUTH_SECRET,
		baseURL,
		trustedOrigins: [baseURL],
		socialProviders: {
			google: {
				clientId: process.env.GOOGLE_CLIENT_ID || "",
				clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
				accessType: "offline",
				prompt: "select_account",
			},
		},
		emailAndPassword: {
			enabled: true,
			requireEmailVerification: true,
			minPasswordLength: 8,
			maxPasswordLength: 128,
			sendResetPassword: async ({ user, url }) => {
				await sendEmail({
					from: "noreply@askito.ai",
					to: user.email,
					subject: "Reset your password",
					htmlBody: `
						<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px;">
							<h1 style="color: #1c1917; font-size: 24px; margin-bottom: 24px;">Reset your password</h1>
							<p style="color: #57534e; font-size: 16px; line-height: 24px; margin-bottom: 24px;">
								Click the button below to reset your password.
							</p>
							<a href="${url}" style="display: inline-block; background-color: #ea580c; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 500;">
								Reset Password
							</a>
							<p style="color: #78716c; font-size: 14px; line-height: 20px; margin-top: 32px;">
								If you didn't request a password reset, you can safely ignore this email.
							</p>
							<p style="color: #a8a29e; font-size: 12px; margin-top: 40px;">
								This link will expire in 1 hour.
							</p>
						</div>
					`,
					textBody: `Reset your password by visiting this link: ${url}`,
					tag: "password-reset",
				});
			},
		},
		emailVerification: {
			sendVerificationEmail: async ({ user, url }) => {
				await sendEmail({
					from: "noreply@askito.ai",
					to: user.email,
					subject: "Verify your email address",
					htmlBody: `
						<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px;">
							<h1 style="color: #1c1917; font-size: 24px; margin-bottom: 24px;">Verify your email address</h1>
							<p style="color: #57534e; font-size: 16px; line-height: 24px; margin-bottom: 24px;">
								Click the button below to verify your email address and complete your registration.
							</p>
							<a href="${url}" style="display: inline-block; background-color: #ea580c; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 500;">
								Verify Email
							</a>
							<p style="color: #78716c; font-size: 14px; line-height: 20px; margin-top: 32px;">
								If you didn't create an account with Askito, you can safely ignore this email.
							</p>
							<p style="color: #a8a29e; font-size: 12px; margin-top: 40px;">
								This link will expire in 24 hours.
							</p>
						</div>
					`,
					textBody: `Verify your email address by visiting this link: ${url}`,
					tag: "email-verification",
				});
			},
			sendOnSignUp: true,
			autoSignInAfterVerification: true,
		},
		session: {
			expiresIn: 60 * 60 * 24 * 7, // 7 days
			updateAge: 60 * 60 * 24, // 24 hours
			cookieCache: {
				enabled: true,
				maxAge: 60 * 5, // 5 minutes
			},
		},
		advanced: {
			cookiePrefix: "better-auth",
			useSecureCookies: baseURL.startsWith("https"),
		},
		account: {
			accountLinking: {
				enabled: true,
				trustedProviders: ["google"],
			},
		},
		plugins: [
			organization({
				allowUserToCreateOrganization: false,
				creatorRole: "owner",
			}),
			emailHarmony(),
		],
		databaseHooks: {
			user: {
				create: {
					after: async (user) => {
						try {
							const orgSlug = `default-${user.id.substring(0, 8)}`;
							const orgId = crypto.randomUUID();
							const memberId = crypto.randomUUID();
							const now = new Date();

							console.log(`[Better Auth] Creating default org for user ${user.id}`);

							await db.insert(schema.organization).values({
								id: orgId,
								name: "Default",
								slug: orgSlug,
								createdAt: now,
							});

							await db.insert(schema.member).values({
								id: memberId,
								organizationId: orgId,
								userId: user.id,
								role: "owner",
								createdAt: now,
							});

							console.log(`[Better Auth] Created org ${orgId} for user ${user.id}`);
						} catch (error) {
							console.error(`[Better Auth] Failed to create org for user ${user.id}:`, error);
						}
					},
				},
			},
		},
		callbacks: {
			async onOAuthAccountCreated({
				user,
				account,
			}: {
				user: { id: string; emailVerified: boolean };
				account: { providerId: string };
			}) {
				if (account.providerId === "google" && !user.emailVerified) {
					await db
						.update(schema.user)
						.set({ emailVerified: true })
						.where(eq(schema.user.id, user.id));
				}
			},
		},
	});
}

export type Auth = Awaited<ReturnType<typeof getAuth>>;

// Helper to get session in API routes
export async function getSession() {
	const auth = await getAuth();
	const session = await auth.api.getSession({
		headers: await headers(),
	});
	return session;
}

// Helper to require authentication in API routes
export async function requireAuth() {
	const session = await getSession();
	if (!session) {
		throw new Error("Unauthorized");
	}
	return session;
}

// Helper to require organization membership
export async function requireOrg() {
	const session = await getSession();
	if (!session) {
		throw new Error("Unauthorized");
	}

	const { env } = await getCloudflareContext();

	const sessionWithOrg = session.session as typeof session.session & {
		activeOrganizationId?: string | null;
	};

	if (sessionWithOrg.activeOrganizationId) {
		return {
			userId: session.user.id,
			orgId: sessionWithOrg.activeOrganizationId,
			user: session.user,
			session: session.session,
			env,
		};
	}

	const db = createDb(env.DATABASE.connectionString);

	const [membership] = await db
		.select({ organizationId: schema.member.organizationId })
		.from(schema.member)
		.where(eq(schema.member.userId, session.user.id))
		.limit(1);

	if (!membership) {
		const orgSlug = `default-${session.user.id.substring(0, 8)}`;
		const orgId = crypto.randomUUID();
		const memberId = crypto.randomUUID();
		const now = new Date();

		await db.insert(schema.organization).values({
			id: orgId,
			name: "Default",
			slug: orgSlug,
			createdAt: now,
		});

		await db.insert(schema.member).values({
			id: memberId,
			organizationId: orgId,
			userId: session.user.id,
			role: "owner",
			createdAt: now,
		});

		return {
			userId: session.user.id,
			orgId: orgId,
			user: session.user,
			session: session.session,
			env,
		};
	}

	return {
		userId: session.user.id,
		orgId: membership.organizationId,
		user: session.user,
		session: session.session,
		env,
	};
}
