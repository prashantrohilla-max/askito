import { NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import { requireOrg } from "@/lib/auth";
import { logError } from "@/lib/logger";
import { createDb } from "@/lib/db";
import * as schema from "@askito/db";
import { sendEmail } from "@/lib/email";
import { getEmbedCode } from "@/lib/widget";
import { checkRateLimit } from "@/lib/rate-limit";

function escapeHtml(str: string): string {
	return str
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;");
}

// POST /api/widgets/[id]/email-instructions - Send installation instructions to a developer
export async function POST(
	request: Request,
	{ params }: { params: Promise<{ id: string }> }
) {
	try {
		const { orgId, user, env } = await requireOrg();
		const { id: widgetId } = await params;

		// Rate limit: 5 emails per hour per org
		const { allowed } = await checkRateLimit(`email:${orgId}`, 5, 3600);
		if (!allowed) {
			return NextResponse.json(
				{ error: "Too many requests. Please try again later." },
				{ status: 429 }
			);
		}

		const body = (await request.json()) as { email?: string };
		const { email } = body;

		if (!email) {
			return NextResponse.json(
				{ error: "Email is required" },
				{ status: 400 }
			);
		}

		// Validate email format (RFC 5321 local@domain.tld, TLD >= 2 chars)
		const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;
		if (!emailRegex.test(email) || email.length > 254) {
			return NextResponse.json(
				{ error: "Invalid email format" },
				{ status: 400 }
			);
		}

		const db = createDb(env.DATABASE.connectionString);

		// Verify the widget belongs to the user's organization
		const [widget] = await db
			.select({
				id: schema.widget.id,
				domain: schema.widget.domain,
			})
			.from(schema.widget)
			.where(
				and(
					eq(schema.widget.id, widgetId),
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

		const senderName = escapeHtml(user.name || "A team member");
		const senderEmail = escapeHtml(user.email);
		const embedCode = getEmbedCode(widget.id);
		const embedCodeHtml = escapeHtml(embedCode);

		// Send the email
		const sent = await sendEmail({
			from: "noreply@askito.ai",
			to: email,
			subject: `Askito widget installation instructions for ${widget.domain}`,
			htmlBody: `
				<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px;">
					<h1 style="color: #1c1917; font-size: 24px; margin-bottom: 24px;">Widget Installation Instructions</h1>
					<p style="color: #57534e; font-size: 16px; line-height: 24px; margin-bottom: 24px;">
						${senderName} (${senderEmail}) has requested your help installing the Askito widget on <strong>${escapeHtml(widget.domain)}</strong>.
					</p>

					<h2 style="color: #1c1917; font-size: 18px; margin-bottom: 16px;">Installation Code</h2>
					<p style="color: #57534e; font-size: 14px; margin-bottom: 12px;">
						Add this code before the closing <code style="background: #f5f5f4; padding: 2px 6px; border-radius: 4px;">&lt;/body&gt;</code> tag:
					</p>
					<pre style="background: #1c1917; color: #fafaf9; padding: 16px; border-radius: 8px; overflow-x: auto; font-size: 14px; margin-bottom: 24px;"><code>${embedCodeHtml}</code></pre>

					<h2 style="color: #1c1917; font-size: 18px; margin-bottom: 16px;">Alternative: Google Tag Manager</h2>
					<ol style="color: #57534e; font-size: 14px; line-height: 24px; padding-left: 20px; margin-bottom: 24px;">
						<li>Go to Google Tag Manager and select your container</li>
						<li>Click <strong>Tags</strong> → <strong>New</strong></li>
						<li>Choose <strong>Custom HTML</strong> as the tag type</li>
						<li>Paste the code above into the HTML field</li>
						<li>Set the trigger to <strong>All Pages</strong></li>
						<li>Save and publish your container</li>
					</ol>

					<p style="color: #78716c; font-size: 14px; line-height: 20px; margin-top: 32px;">
						Need more help? Visit our <a href="https://askito.ai/docs/installation" style="color: #ea580c;">installation guide</a> for detailed instructions for WordPress, Next.js, and other platforms.
					</p>
				</div>
			`,
			textBody: `
Widget Installation Instructions for ${widget.domain}

${senderName} (${user.email}) has requested your help installing the Askito widget.

INSTALLATION CODE
Add this code before the closing </body> tag:

${embedCode}

ALTERNATIVE: GOOGLE TAG MANAGER
1. Go to Google Tag Manager and select your container
2. Click Tags → New
3. Choose Custom HTML as the tag type
4. Paste the code above into the HTML field
5. Set the trigger to All Pages
6. Save and publish your container

Need more help? Visit https://askito.ai/docs/installation
			`,
			tag: "installation-instructions",
		});

		if (!sent) {
			return NextResponse.json(
				{ error: "Failed to send email" },
				{ status: 500 }
			);
		}

		return NextResponse.json({ success: true });
	} catch (error) {
		if (error instanceof Error && error.message === "Unauthorized") {
			return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
		}
		logError("Error sending installation email", error);
		return NextResponse.json(
			{ error: "Failed to send email" },
			{ status: 500 }
		);
	}
}
