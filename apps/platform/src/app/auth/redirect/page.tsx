"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AskitoLogo } from "@/components/AskitoLogo";

function AuthRedirectContent() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const callbackUrl = searchParams.get("callbackUrl");

	useEffect(() => {
		async function checkAndRedirect() {
			// If there's a specific callback URL (not dashboard), use it
			// Validate it's a relative path to prevent open redirect
			if (callbackUrl && callbackUrl !== "/dashboard" && callbackUrl.startsWith("/") && !callbackUrl.startsWith("//")) {
				router.push(callbackUrl);
				return;
			}

			try {
				// Check onboarding status
				const response = await fetch("/api/onboarding/status");
				const data = (await response.json()) as { redirectTo?: string };

				if (response.ok && data.redirectTo) {
					router.push(data.redirectTo);
				} else {
					// Fallback to dashboard
					router.push("/dashboard");
				}
			} catch {
				// Fallback to dashboard on error
				router.push("/dashboard");
			}
		}

		checkAndRedirect();
	}, [router, callbackUrl]);

	return (
		<div className="min-h-screen flex flex-col items-center justify-center bg-white bg-dots">
			<AskitoLogo className="text-3xl mb-8" />
			<div className="text-neutral-600">Setting up your account...</div>
		</div>
	);
}

export default function AuthRedirectPage() {
	return (
		<Suspense
			fallback={
				<div className="min-h-screen flex flex-col items-center justify-center bg-white bg-dots">
					<AskitoLogo className="text-3xl mb-8" />
					<div className="text-neutral-600">Loading...</div>
				</div>
			}
		>
			<AuthRedirectContent />
		</Suspense>
	);
}
