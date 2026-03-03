"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AskitoLogo } from "@/components/AskitoLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, X } from "lucide-react";

interface Widget {
	id: string;
	domain: string;
	allowedPaths: string[] | null;
}

export default function OnboardingPathsPage() {
	const router = useRouter();
	const [widget, setWidget] = useState<Widget | null>(null);
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [mode, setMode] = useState<"all" | "specific">("all");
	const [paths, setPaths] = useState<string[]>(["/blog"]);
	const [error, setError] = useState("");

	useEffect(() => {
		async function fetchWidget() {
			try {
				const response = await fetch("/api/widgets");
				const data = (await response.json()) as { widget: Widget | null };

				if (data.widget) {
					setWidget(data.widget);
					if (data.widget.allowedPaths && data.widget.allowedPaths.length > 0) {
						setMode("specific");
						setPaths(data.widget.allowedPaths);
					}
				} else {
					router.push("/onboarding");
				}
			} catch {
				console.error("Failed to fetch widget");
			} finally {
				setLoading(false);
			}
		}

		fetchWidget();
	}, [router]);

	function addPath() {
		setPaths([...paths, ""]);
	}

	function removePath(index: number) {
		setPaths(paths.filter((_, i) => i !== index));
	}

	function updatePath(index: number, value: string) {
		const updated = [...paths];
		// Auto-prepend slash if user types without it
		if (value && !value.startsWith("/")) {
			value = "/" + value;
		}
		updated[index] = value;
		setPaths(updated);
	}

	async function handleContinue() {
		if (!widget) return;
		setError("");
		setSaving(true);

		try {
			const allowedPaths = mode === "all" ? null : paths.filter((p) => p.trim().length > 0);

			const response = await fetch(`/api/widgets/${widget.id}`, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ allowedPaths }),
			});

			const data = (await response.json()) as { error?: string };

			if (!response.ok) {
				setError(data.error || "Failed to save settings");
				return;
			}

			router.push("/onboarding/install");
		} catch {
			setError("An error occurred. Please try again.");
		} finally {
			setSaving(false);
		}
	}

	if (loading) {
		return (
			<div className="min-h-screen flex items-center justify-center">
				<div className="text-neutral-600">Loading...</div>
			</div>
		);
	}

	return (
		<div className="min-h-screen flex flex-col bg-white">
			<main className="flex-1 flex items-center justify-center px-6 py-12 bg-dots">
				<div className="w-full max-w-md">
					{/* Logo */}
					<div className="text-center mb-12">
						<AskitoLogo className="text-3xl" />
					</div>

					{/* Header */}
					<div className="text-center mb-10">
						<h1 className="text-2xl font-bold tracking-tight text-neutral-900 mb-3">
							Which pages should Askito process?
						</h1>
						<p className="text-neutral-600">
							Choose which pages on{" "}
							<span className="font-medium">{widget?.domain}</span> Askito
							should analyze
						</p>
					</div>

					{/* Error */}
					{error && (
						<div className="mb-6 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
							{error}
						</div>
					)}

					{/* Mode Selection */}
					<div className="space-y-3 mb-8">
						<button
							type="button"
							onClick={() => setMode("all")}
							className={`w-full text-left p-4 rounded-lg border-2 transition-colors ${
								mode === "all"
									? "border-neutral-900 bg-neutral-50"
									: "border-neutral-200 hover:border-neutral-300"
							}`}
						>
							<div className="font-medium text-neutral-900">All pages</div>
							<div className="text-sm text-neutral-500 mt-1">
								Askito will process every page on your site
							</div>
						</button>

						<button
							type="button"
							onClick={() => setMode("specific")}
							className={`w-full text-left p-4 rounded-lg border-2 transition-colors ${
								mode === "specific"
									? "border-neutral-900 bg-neutral-50"
									: "border-neutral-200 hover:border-neutral-300"
							}`}
						>
							<div className="font-medium text-neutral-900">
								Specific paths only
							</div>
							<div className="text-sm text-neutral-500 mt-1">
								Only process pages under certain paths (e.g. /blog, /docs)
							</div>
						</button>
					</div>

					{/* Path Inputs */}
					{mode === "specific" && (
						<div className="mb-8 space-y-3">
							{paths.map((path, index) => (
								<div key={index} className="flex gap-2">
									<div className="flex-1 relative">
										<span className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 text-sm">
											{widget?.domain}
										</span>
										<Input
											value={path}
											onChange={(e) => updatePath(index, e.target.value)}
											placeholder="/blog"
											className="pl-[calc(var(--domain-width,120px)+12px)]"
											style={
												{
													"--domain-width": `${(widget?.domain?.length || 10) * 7.5}px`,
												} as React.CSSProperties
											}
										/>
									</div>
									{paths.length > 1 && (
										<Button
											variant="outline"
											size="icon"
											onClick={() => removePath(index)}
											className="flex-shrink-0"
										>
											<X className="w-4 h-4" />
										</Button>
									)}
								</div>
							))}
							<Button
								variant="outline"
								size="sm"
								onClick={addPath}
								className="w-full"
							>
								<Plus className="w-4 h-4 mr-2" />
								Add path
							</Button>
							<p className="text-xs text-neutral-500">
								Pages under these paths will be processed. For example,
								&ldquo;/blog&rdquo; matches /blog, /blog/my-post, /blog/2024/hello
							</p>
						</div>
					)}

					{/* Actions */}
					<Button
						onClick={handleContinue}
						className="w-full h-11"
						disabled={saving}
					>
						{saving ? "Saving..." : "Continue"}
					</Button>

					<div className="text-center mt-4">
						<button
							type="button"
							onClick={() => router.push("/onboarding")}
							className="text-sm text-neutral-500 hover:text-neutral-700"
						>
							Back
						</button>
					</div>
				</div>
			</main>
		</div>
	);
}
