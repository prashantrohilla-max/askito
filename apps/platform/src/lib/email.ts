import * as postmark from "postmark";

export interface SendEmailOptions {
	to: string;
	from: string;
	subject: string;
	htmlBody: string;
	textBody: string;
	tag?: string;
}

/**
 * Send an email using Postmark
 * This is a generic email sending function - all content is passed by the caller.
 */
export async function sendEmail(options: SendEmailOptions): Promise<boolean> {
	if (!process.env.POSTMARK_API_KEY) {
		console.log("[Email] No POSTMARK_API_KEY found, email sending disabled");
		return false;
	}

	const client = new postmark.ServerClient(process.env.POSTMARK_API_KEY);

	try {
		await client.sendEmail({
			From: options.from,
			To: options.to,
			Subject: options.subject,
			HtmlBody: options.htmlBody,
			TextBody: options.textBody,
			MessageStream: "outbound",
			Tag: options.tag,
		});

		console.log(`[Email] Sent email to ${options.to}: ${options.subject}`);
		return true;
	} catch (error) {
		console.error(`[Email] Failed to send email to ${options.to}:`, error);
		return false;
	}
}
