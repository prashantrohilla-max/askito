"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { AskitoLogo } from "@/components/AskitoLogo";
import { Button } from "@/components/ui/button";
import { authClient, useSession } from "@/lib/auth-client";
import { Mail } from "lucide-react";

function CheckEmailContent() {
	const searchParams = useSearchParams();
	const router = useRouter();
	const email = searchParams.get("email") || "";
	const { data: session } = useSession();

	const [resending, setResending] = useState(false);
	const [resent, setResent] = useState(false);

	// Redirect to dashboard if already verified and logged in
	useEffect(() => {
		if (session?.user?.emailVerified) {
			router.push("/dashboard");
		}
	}, [session, router]);

	async function handleResend() {
		if (!email) return;

		setResending(true);
		setResent(false);

		try {
			await authClient.sendVerificationEmail({
				email,
				callbackURL: "/dashboard",
			});
			setResent(true);
		} catch {
			// Silently fail - don't expose whether email exists
		} finally {
			setResending(false);
		}
	}

	return (
		<div className="min-h-screen flex flex-col bg-white">
			<main className="flex-1 flex items-center justify-center px-6 bg-dots">
				<div className="w-full max-w-sm text-center">
					{/* Logo */}
					<div className="mb-12">
						<AskitoLogo className="text-3xl" />
					</div>

					{/* Icon */}
					<div className="mb-8 flex justify-center">
						<div className="w-16 h-16 bg-primary-50 rounded-full flex items-center justify-center">
							<Mail className="w-8 h-8 text-primary-600" />
						</div>
					</div>

					{/* Message */}
					<h1 className="text-2xl font-bold tracking-tight text-neutral-900 mb-3">
						Check your email
					</h1>
					<p className="text-neutral-600 mb-2">
						We sent a verification link to
					</p>
					{email && (
						<p className="font-medium text-neutral-900 mb-8">{email}</p>
					)}

					<p className="text-sm text-neutral-500 mb-8">
						Click the link in the email to verify your account and get started.
					</p>

					{/* Resend button */}
					<div className="space-y-4">
						{resent ? (
							<p className="text-sm text-green-600">
								Verification email sent! Check your inbox.
							</p>
						) : (
							<Button
								variant="outline"
								onClick={handleResend}
								disabled={resending || !email}
								className="w-full"
							>
								{resending ? "Sending..." : "Resend verification email"}
							</Button>
						)}
					</div>

					{/* Back to login */}
					<p className="text-sm text-neutral-500 mt-8">
						Wrong email?{" "}
						<a
							href="/signup"
							className="text-primary-600 hover:text-primary-700 font-medium"
						>
							Try again
						</a>
					</p>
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

export default function CheckEmailPage() {
	return (
		<Suspense
			fallback={
				<div className="min-h-screen flex flex-col items-center justify-center bg-white bg-dots">
					<AskitoLogo className="text-3xl mb-8" />
					<div className="text-neutral-600">Loading...</div>
				</div>
			}
		>
			<CheckEmailContent />
		</Suspense>
	);
}
