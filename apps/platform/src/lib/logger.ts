/**
 * Safe logger that only outputs the error message, never the full object.
 * Prevents stack traces and internal details from leaking into production logs.
 */
export function logError(context: string, error: unknown): void {
	const message = error instanceof Error ? error.message : "Unknown error";
	console.error(`${context}: ${message}`);
}

/**
 * Log a sensitive operation for audit trail.
 * Structured JSON for easy parsing in log aggregators.
 */
export function logAudit(
	action: string,
	details: { orgId: string; userId?: string; resourceId?: string; [key: string]: unknown }
): void {
	console.log(
		JSON.stringify({
			type: "audit",
			action,
			...details,
			timestamp: new Date().toISOString(),
		})
	);
}
