"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AskitoLogo } from "@/components/AskitoLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function OnboardingPage() {
	const router = useRouter();
	const [domain, setDomain] = useState("");
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(false);

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		setError("");

		if (!domain.trim()) {
			setError("Please enter your website URL");
			return;
		}

		setLoading(true);

		try {
			const response = await fetch("/api/widgets", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ domain }),
			});

			const data = (await response.json()) as { error?: string };

			if (!response.ok) {
				setError(data.error || "Failed to create widget");
				return;
			}

			// Redirect to path filtering step
			router.push("/onboarding/paths");
		} catch {
			setError("An error occurred. Please try again.");
		} finally {
			setLoading(false);
		}
	}

	return (
		<div className="min-h-screen flex flex-col bg-white">
			<main className="flex-1 flex items-center justify-center px-6 bg-dots">
				<div className="w-full max-w-md">
					{/* Logo */}
					<div className="text-center mb-12">
						<AskitoLogo className="text-3xl" />
					</div>

					{/* Header */}
					<div className="text-center mb-10">
						<h1 className="text-2xl font-bold tracking-tight text-neutral-900 mb-3">
							Let&apos;s set up your widget
						</h1>
						<p className="text-neutral-600">
							Enter the website where you want to add Askito
						</p>
					</div>

					{/* Error message */}
					{error && (
						<div className="mb-6 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
							{error}
						</div>
					)}

					{/* Form */}
					<form onSubmit={handleSubmit} className="space-y-6">
						<div className="space-y-2">
							<Label htmlFor="domain">Website URL</Label>
							<Input
								id="domain"
								type="text"
								value={domain}
								onChange={(e) => setDomain(e.target.value)}
								placeholder="https://myblog.com"
								disabled={loading}
								autoFocus
							/>
							<p className="text-xs text-neutral-500">
								Enter the URL of the blog or website where you want to add Askito
							</p>
						</div>

						<Button type="submit" className="w-full h-11" disabled={loading}>
							{loading ? "Setting up..." : "Continue"}
						</Button>
					</form>
				</div>
			</main>

		</div>
	);
}
