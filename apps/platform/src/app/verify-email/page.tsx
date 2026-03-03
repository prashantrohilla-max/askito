"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { AskitoLogo } from "@/components/AskitoLogo";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { CheckCircle, XCircle, Loader2 } from "lucide-react";

function VerifyEmailContent() {
	const searchParams = useSearchParams();
	const router = useRouter();
	const token = searchParams.get("token");

	const [status, setStatus] = useState<"loading" | "success" | "error">(
		"loading"
	);
	const [error, setError] = useState("");

	useEffect(() => {
		async function verifyEmail() {
			if (!token) {
				setStatus("error");
				setError("No verification token provided");
				return;
			}

			try {
				const result = await authClient.verifyEmail({
					query: { token },
				});

				if (result.error) {
					setStatus("error");
					setError(result.error.message || "Verification failed");
				} else {
					setStatus("success");
					// Redirect to onboarding check after a short delay
					setTimeout(() => {
						router.push("/auth/redirect");
					}, 2000);
				}
			} catch {
				setStatus("error");
				setError("An error occurred during verification");
			}
		}

		verifyEmail();
	}, [token, router]);

	return (
		<div className="min-h-screen flex flex-col bg-white">
			<main className="flex-1 flex items-center justify-center px-6 bg-dots">
				<div className="w-full max-w-sm text-center">
					{/* Logo */}
					<div className="mb-12">
						<AskitoLogo className="text-3xl" />
					</div>

					{/* Loading state */}
					{status === "loading" && (
						<>
							<div className="mb-8 flex justify-center">
								<Loader2 className="w-12 h-12 text-primary-600 animate-spin" />
							</div>
							<h1 className="text-2xl font-bold tracking-tight text-neutral-900 mb-3">
								Verifying your email
							</h1>
							<p className="text-neutral-600">Please wait...</p>
						</>
					)}

					{/* Success state */}
					{status === "success" && (
						<>
							<div className="mb-8 flex justify-center">
								<div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center">
									<CheckCircle className="w-8 h-8 text-green-600" />
								</div>
							</div>
							<h1 className="text-2xl font-bold tracking-tight text-neutral-900 mb-3">
								Email verified!
							</h1>
							<p className="text-neutral-600 mb-8">
								Your email has been verified successfully. Redirecting...
							</p>
							<Button onClick={() => router.push("/auth/redirect")} className="w-full">
								Continue
							</Button>
						</>
					)}

					{/* Error state */}
					{status === "error" && (
						<>
							<div className="mb-8 flex justify-center">
								<div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center">
									<XCircle className="w-8 h-8 text-red-600" />
								</div>
							</div>
							<h1 className="text-2xl font-bold tracking-tight text-neutral-900 mb-3">
								Verification failed
							</h1>
							<p className="text-neutral-600 mb-8">{error}</p>
							<div className="space-y-3">
								<Button
									onClick={() => router.push("/signup")}
									variant="outline"
									className="w-full"
								>
									Try signing up again
								</Button>
								<Button onClick={() => router.push("/login")} className="w-full">
									Go to Login
								</Button>
							</div>
						</>
					)}
				</div>
			</main>

			{/* Footer */}
			<footer className="py-6 border-t border-neutral-100">
				<div className="max-w-5xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-neutral-500">
					<div>&copy; {new Date().getFullYear()} askito</div>
					<div className="flex gap-6">
						<a
							href="https://askito.ai/privacy"
							className="hover:text-neutral-900 transition-colors"
						>
							Privacy
						</a>
						<a
							href="https://askito.ai/terms"
							className="hover:text-neutral-900 transition-colors"
						>
							Terms
						</a>
					</div>
				</div>
			</footer>
		</div>
	);
}

export default function VerifyEmailPage() {
	return (
		<Suspense
			fallback={
				<div className="min-h-screen flex flex-col items-center justify-center bg-white bg-dots">
					<AskitoLogo className="text-3xl mb-8" />
					<Loader2 className="w-12 h-12 text-primary-600 animate-spin" />
				</div>
			}
		>
			<VerifyEmailContent />
		</Suspense>
	);
}
