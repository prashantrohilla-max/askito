import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Protected UI routes - require authentication
const protectedRoutes = ["/dashboard", "/settings", "/onboarding", "/auth/redirect"];

// Protected API routes - require authentication
const protectedApiRoutes = [
	"/api/organizations",
	"/api/settings",
	"/api/widgets",
	"/api/onboarding",
	"/api/content",
];

// Public paths that don't require authentication
const publicPaths = [
	"/",
	"/login",
	"/signup",
	"/api/auth",
	"/verify-email",
	"/check-email",
	"/reset-password",
];

function isPublicPath(pathname: string): boolean {
	return publicPaths.some((path) => {
		if (path === "/") {
			return pathname === "/";
		}
		return pathname === path || pathname.startsWith(path + "/");
	});
}

function isProtectedRoute(pathname: string): boolean {
	return protectedRoutes.some((route) => pathname.startsWith(route));
}

function isProtectedApiRoute(pathname: string): boolean {
	return protectedApiRoutes.some((route) => pathname.startsWith(route));
}

export function middleware(request: NextRequest) {
	const { pathname } = request.nextUrl;

	// Allow public paths
	if (isPublicPath(pathname)) {
		return addSecurityHeaders(NextResponse.next());
	}

	// Allow static assets and Next.js internals
	if (
		pathname.startsWith("/_next") ||
		pathname.startsWith("/favicon") ||
		pathname.includes(".")
	) {
		return NextResponse.next();
	}

	// CSRF protection: verify Origin header on state-changing API requests
	if (
		isProtectedApiRoute(pathname) &&
		(request.method === "POST" || request.method === "PATCH" || request.method === "DELETE")
	) {
		const origin = request.headers.get("origin");
		const host = request.headers.get("host");
		if (origin && host) {
			try {
				const originHost = new URL(origin).host;
				if (originHost !== host) {
					return addSecurityHeaders(
						NextResponse.json({ error: "Forbidden" }, { status: 403 })
					);
				}
			} catch {
				return addSecurityHeaders(
					NextResponse.json({ error: "Forbidden" }, { status: 403 })
				);
			}
		}
	}

	// Check if route is protected
	const needsAuth = isProtectedRoute(pathname) || isProtectedApiRoute(pathname);

	if (needsAuth) {
		// Check for Better Auth session cookie (check both prefixed and non-prefixed)
		const sessionToken =
			request.cookies.get("better-auth.session_token") ||
			request.cookies.get("__Secure-better-auth.session_token") ||
			request.cookies.get("session_token");

		if (!sessionToken?.value) {
			if (isProtectedApiRoute(pathname)) {
				// Return 401 for API routes
				return addSecurityHeaders(
					NextResponse.json({ error: "Unauthorized" }, { status: 401 })
				);
			}

			// Redirect to login with callback URL for UI routes
			const loginUrl = new URL("/login", request.url);
			loginUrl.searchParams.set("callbackUrl", pathname);
			return addSecurityHeaders(NextResponse.redirect(loginUrl));
		}
	}

	return addSecurityHeaders(NextResponse.next());
}

function addSecurityHeaders(response: NextResponse): NextResponse {
	response.headers.set("X-Content-Type-Options", "nosniff");
	response.headers.set("X-Frame-Options", "DENY");
	response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
	response.headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains");
	return response;
}

export const config = {
	matcher: [
		// Skip Next.js internals and all static files
		"/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
	],
};
