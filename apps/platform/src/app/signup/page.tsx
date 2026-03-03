"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AskitoLogo } from "@/components/AskitoLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signIn, signUp } from "@/lib/auth-client";

export default function SignupPage() {
	const router = useRouter();

	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(false);

	async function handleEmailSignup(e: React.FormEvent) {
		e.preventDefault();
		setError("");
		setLoading(true);

		try {
			const result = await signUp.email({
				name,
				email,
				password,
				callbackURL: "/auth/redirect",
			});

			if (result.error) {
				setError(result.error.message || "Failed to create account");
			} else {
				// Redirect to check email page for verification
				router.push(`/check-email?email=${encodeURIComponent(email)}`);
			}
		} catch {
			setError("An error occurred. Please try again.");
		} finally {
			setLoading(false);
		}
	}

	async function handleGoogleSignup() {
		setError("");
		setLoading(true);

		try {
			await signIn.social({
				provider: "google",
				callbackURL: "/auth/redirect",
			});
		} catch {
			setError("An error occurred. Please try again.");
			setLoading(false);
		}
	}

	return (
		<div className="min-h-screen flex flex-col bg-white">
			<main className="flex-1 flex items-center justify-center px-6 bg-dots">
				<div className="w-full max-w-sm">
					{/* Logo */}
					<div className="text-center mb-12">
						<AskitoLogo className="text-3xl" />
					</div>

					{/* Welcome */}
					<div className="text-center mb-10">
						<h1 className="text-2xl font-bold tracking-tight text-neutral-900 mb-3">
							Create your account
						</h1>
						<p className="text-neutral-600">Get started with Askito</p>
					</div>

					{/* Error message */}
					{error && (
						<div className="mb-6 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
							{error}
						</div>
					)}

					{/* Google sign up */}
					<Button
						type="button"
						variant="outline"
						className="w-full mb-6 h-11"
						onClick={handleGoogleSignup}
						disabled={loading}
					>
						<svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
							<path
								fill="currentColor"
								d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
							/>
							<path
								fill="currentColor"
								d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
							/>
							<path
								fill="currentColor"
								d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
							/>
							<path
								fill="currentColor"
								d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
							/>
						</svg>
						Continue with Google
					</Button>

					{/* Divider */}
					<div className="relative mb-6">
						<div className="absolute inset-0 flex items-center">
							<div className="w-full border-t border-neutral-200" />
						</div>
						<div className="relative flex justify-center text-sm">
							<span className="px-4 bg-white text-neutral-500">or</span>
						</div>
					</div>

					{/* Email form */}
					<form onSubmit={handleEmailSignup} className="space-y-4">
						<div className="space-y-2">
							<Label htmlFor="name">Name</Label>
							<Input
								id="name"
								type="text"
								value={name}
								onChange={(e) => setName(e.target.value)}
								placeholder="Your name"
								required
								disabled={loading}
							/>
						</div>

						<div className="space-y-2">
							<Label htmlFor="email">Email</Label>
							<Input
								id="email"
								type="email"
								value={email}
								onChange={(e) => setEmail(e.target.value)}
								placeholder="you@example.com"
								required
								disabled={loading}
							/>
						</div>

						<div className="space-y-2">
							<Label htmlFor="password">Password</Label>
							<Input
								id="password"
								type="password"
								value={password}
								onChange={(e) => setPassword(e.target.value)}
								placeholder="At least 8 characters"
								minLength={8}
								required
								disabled={loading}
							/>
						</div>

						<Button type="submit" className="w-full h-11" disabled={loading}>
							{loading ? "Creating account..." : "Create account"}
						</Button>
					</form>

					{/* Terms */}
					<p className="text-center text-xs text-neutral-500 mt-6">
						By creating an account, you agree to our{" "}
						<a
							href="https://askito.ai/terms"
							className="underline hover:text-neutral-700"
						>
							Terms of Service
						</a>{" "}
						and{" "}
						<a
							href="https://askito.ai/privacy"
							className="underline hover:text-neutral-700"
						>
							Privacy Policy
						</a>
					</p>

					{/* Sign in link */}
					<p className="text-center text-sm text-neutral-600 mt-8">
						Already have an account?{" "}
						<Link
							href="/login"
							className="text-primary-600 hover:text-primary-700 font-medium"
						>
							Sign in
						</Link>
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
