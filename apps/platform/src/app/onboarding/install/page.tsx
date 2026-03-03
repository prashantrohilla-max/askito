"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AskitoLogo } from "@/components/AskitoLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Check, Copy, Mail, Loader2, CheckCircle, AlertCircle } from "lucide-react";
import { getEmbedCode, getGtmEmbedCode } from "@/lib/widget";

interface Widget {
	id: string;
	domain: string;
	name: string | null;
}

export default function OnboardingInstallPage() {
	const router = useRouter();
	const [widget, setWidget] = useState<Widget | null>(null);
	const [loading, setLoading] = useState(true);
	const [copied, setCopied] = useState<string | null>(null);
	const [showEmailForm, setShowEmailForm] = useState(false);
	const [developerEmail, setDeveloperEmail] = useState("");
	const [sendingEmail, setSendingEmail] = useState(false);
	const [emailSent, setEmailSent] = useState(false);
	const [emailError, setEmailError] = useState("");

	// Verification state
	const [verifying, setVerifying] = useState(false);
	const [detected, setDetected] = useState(false);
	const [verifyError, setVerifyError] = useState("");

	useEffect(() => {
		async function fetchWidget() {
			try {
				const response = await fetch("/api/widgets");
				const data = (await response.json()) as { widget: Widget | null };

				if (data.widget) {
					setWidget(data.widget);
				} else {
					// No widget yet, redirect to first step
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

	const embedCode = widget ? getEmbedCode(widget.id) : "";
	const gtmEmbedCode = widget ? getGtmEmbedCode(widget.id) : "";

	async function copyToClipboard(code: string, id: string) {
		await navigator.clipboard.writeText(code);
		setCopied(id);
		setTimeout(() => setCopied(null), 2000);
	}

	async function handleSendEmail(e: React.FormEvent) {
		e.preventDefault();
		setEmailError("");
		setSendingEmail(true);

		try {
			const response = await fetch(`/api/widgets/${widget?.id}/email-instructions`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ email: developerEmail }),
			});

			const data = (await response.json()) as { error?: string };

			if (!response.ok) {
				setEmailError(data.error || "Failed to send email");
				return;
			}

			setEmailSent(true);
		} catch {
			setEmailError("An error occurred. Please try again.");
		} finally {
			setSendingEmail(false);
		}
	}

	async function verifyInstallation() {
		setVerifying(true);
		setVerifyError("");

		try {
			const response = await fetch("/api/widgets/verify-installation", {
				method: "POST",
			});

			const data = (await response.json()) as { detected?: boolean; error?: string };

			if (!response.ok) {
				setVerifyError(data.error || "Failed to verify installation");
				return;
			}

			if (data.detected) {
				setDetected(true);
				// Mark onboarding complete and redirect after a brief moment
				await fetch("/api/onboarding/complete", { method: "POST" });
				setTimeout(() => {
					router.push("/dashboard");
				}, 1500);
			} else {
				setVerifyError(
					"Widget not detected yet. Make sure you've installed the code and visited your site."
				);
			}
		} catch {
			setVerifyError("An error occurred. Please try again.");
		} finally {
			setVerifying(false);
		}
	}

	if (loading) {
		return (
			<div className="min-h-screen flex items-center justify-center">
				<div className="text-neutral-600">Loading...</div>
			</div>
		);
	}

	// Success state - detected
	if (detected) {
		return (
			<div className="min-h-screen flex flex-col bg-white">
				<main className="flex-1 flex items-center justify-center px-6 py-12 bg-dots">
					<div className="w-full max-w-md text-center">
						<div className="mb-8">
							<AskitoLogo className="text-3xl" />
						</div>
						<div className="mb-8 flex justify-center">
							<div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center">
								<CheckCircle className="w-8 h-8 text-green-600" />
							</div>
						</div>
						<h1 className="text-2xl font-bold tracking-tight text-neutral-900 mb-3">
							Widget detected!
						</h1>
						<p className="text-neutral-600 mb-8">
							Taking you to your dashboard...
						</p>
						<Loader2 className="w-5 h-5 animate-spin mx-auto text-neutral-400" />
					</div>
				</main>
			</div>
		);
	}

	return (
		<div className="min-h-screen flex flex-col bg-white">
			<main className="flex-1 flex items-center justify-center px-6 py-12 bg-dots">
				<div className="w-full max-w-2xl">
					{/* Logo */}
					<div className="text-center mb-8">
						<AskitoLogo className="text-3xl" />
					</div>

					{/* Header */}
					<div className="text-center mb-8">
						<h1 className="text-2xl font-bold tracking-tight text-neutral-900 mb-3">
							Install your widget
						</h1>
						<p className="text-neutral-600">
							Add this code to <span className="font-medium">{widget?.domain}</span> to get started
						</p>
					</div>

					{/* Installation Code */}
					<div className="bg-white border border-neutral-200 rounded-lg overflow-hidden mb-6">
						<Tabs defaultValue="html" className="w-full">
							<TabsList className="w-full justify-start border-b border-neutral-200 rounded-none bg-neutral-50 p-0 h-auto">
								<TabsTrigger
									value="html"
									className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary-600 data-[state=active]:bg-transparent px-4 py-3"
								>
									HTML
								</TabsTrigger>
								<TabsTrigger
									value="gtm"
									className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary-600 data-[state=active]:bg-transparent px-4 py-3"
								>
									Google Tag Manager
								</TabsTrigger>
								<TabsTrigger
									value="wordpress"
									className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary-600 data-[state=active]:bg-transparent px-4 py-3"
								>
									WordPress
								</TabsTrigger>
								<TabsTrigger
									value="nextjs"
									className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary-600 data-[state=active]:bg-transparent px-4 py-3"
								>
									Next.js
								</TabsTrigger>
							</TabsList>

							<TabsContent value="html" className="p-4 m-0">
								<div className="relative">
									<pre className="bg-neutral-900 text-neutral-100 p-4 rounded-lg text-sm overflow-x-auto">
										<code>{embedCode}</code>
									</pre>
									<Button
										variant="outline"
										size="sm"
										className="absolute top-2 right-2 bg-white"
										onClick={() => copyToClipboard(embedCode, "html")}
									>
										{copied === "html" ? (
											<>
												<Check className="w-4 h-4 mr-1" /> Copied
											</>
										) : (
											<>
												<Copy className="w-4 h-4 mr-1" /> Copy
											</>
										)}
									</Button>
								</div>
								<ol className="mt-4 space-y-2 text-sm text-neutral-600">
									<li>1. Copy the code above</li>
									<li>2. Paste it before the closing <code className="bg-neutral-100 px-1 rounded">&lt;/head&gt;</code> tag in your HTML</li>
									<li>3. Save and publish your changes</li>
									<li>4. Visit your site, then click "Verify Installation" below</li>
								</ol>
							</TabsContent>

							<TabsContent value="gtm" className="p-4 m-0">
								<div className="relative">
									<pre className="bg-neutral-900 text-neutral-100 p-4 rounded-lg text-sm overflow-x-auto">
										<code>{gtmEmbedCode}</code>
									</pre>
									<Button
										variant="outline"
										size="sm"
										className="absolute top-2 right-2 bg-white"
										onClick={() => copyToClipboard(gtmEmbedCode, "gtm")}
									>
										{copied === "gtm" ? (
											<>
												<Check className="w-4 h-4 mr-1" /> Copied
											</>
										) : (
											<>
												<Copy className="w-4 h-4 mr-1" /> Copy
											</>
										)}
									</Button>
								</div>
								<ol className="mt-4 space-y-2 text-sm text-neutral-600">
									<li>1. Go to Google Tag Manager and select your container</li>
									<li>2. Click <strong>Tags</strong> → <strong>New</strong></li>
									<li>3. Choose <strong>Custom HTML</strong> as the tag type</li>
									<li>4. Paste the code above into the HTML field</li>
									<li>5. Set the trigger to <strong>All Pages</strong></li>
									<li>6. Save and publish your container</li>
									<li>7. Visit your site, then click "Verify Installation" below</li>
								</ol>
							</TabsContent>

							<TabsContent value="wordpress" className="p-4 m-0">
								<div className="relative">
									<pre className="bg-neutral-900 text-neutral-100 p-4 rounded-lg text-sm overflow-x-auto">
										<code>{embedCode}</code>
									</pre>
									<Button
										variant="outline"
										size="sm"
										className="absolute top-2 right-2 bg-white"
										onClick={() => copyToClipboard(embedCode, "wordpress")}
									>
										{copied === "wordpress" ? (
											<>
												<Check className="w-4 h-4 mr-1" /> Copied
											</>
										) : (
											<>
												<Copy className="w-4 h-4 mr-1" /> Copy
											</>
										)}
									</Button>
								</div>
								<ol className="mt-4 space-y-2 text-sm text-neutral-600">
									<li>1. Install the <strong>Insert Headers and Footers</strong> plugin</li>
									<li>2. Go to <strong>Settings</strong> → <strong>Insert Headers and Footers</strong></li>
									<li>3. Paste the code into the <strong>Scripts in Header</strong> section</li>
									<li>4. Save your changes</li>
									<li>5. Visit your site, then click "Verify Installation" below</li>
								</ol>
							</TabsContent>

							<TabsContent value="nextjs" className="p-4 m-0">
								<pre className="bg-neutral-900 text-neutral-100 p-4 rounded-lg text-sm overflow-x-auto">
									<code>{`import Script from 'next/script'

export default function RootLayout({ children }) {
  return (
    <html>
      <head>
        <Script
          src="https://cdn.askito.ai/askito.js"
          data-askito-id="${widget?.id}"
          strategy="afterInteractive"
        />
      </head>
      <body>{children}</body>
    </html>
  )
}`}</code>
								</pre>
								<ol className="mt-4 space-y-2 text-sm text-neutral-600">
									<li>1. Open your root layout file (<code className="bg-neutral-100 px-1 rounded">app/layout.tsx</code>)</li>
									<li>2. Import <code className="bg-neutral-100 px-1 rounded">Script</code> from <code className="bg-neutral-100 px-1 rounded">next/script</code></li>
									<li>3. Add the Script component to your layout</li>
									<li>4. Deploy your changes</li>
									<li>5. Visit your site, then click "Verify Installation" below</li>
								</ol>
							</TabsContent>
						</Tabs>
					</div>

					{/* Verify Installation */}
					<div className="text-center mb-6">
						<Button
							onClick={verifyInstallation}
							disabled={verifying}
							className="h-11 px-8"
						>
							{verifying ? (
								<>
									<Loader2 className="w-4 h-4 mr-2 animate-spin" />
									Checking...
								</>
							) : (
								"Verify Installation"
							)}
						</Button>

						{verifyError && (
							<div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-sm flex items-start gap-2">
								<AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
								<span>{verifyError}</span>
							</div>
						)}
					</div>

					{/* Help Options */}
					<div className="border-t border-neutral-200 pt-6">
						<p className="text-sm text-neutral-500 text-center mb-4">
							Need help installing?
						</p>

						{!showEmailForm ? (
							<div className="flex justify-center gap-3">
								<Button
									variant="outline"
									onClick={() => setShowEmailForm(true)}
								>
									<Mail className="w-4 h-4 mr-2" />
									Share instructions
								</Button>
								<Button
									variant="outline"
									asChild
								>
									<a href="mailto:support@askito.ai">
										Contact support
									</a>
								</Button>
							</div>
						) : emailSent ? (
							<div className="text-center">
								<div className="inline-flex items-center gap-2 px-4 py-2 bg-green-50 text-green-700 rounded-lg mb-4">
									<Check className="w-4 h-4" />
									Instructions sent to {developerEmail}
								</div>
								<p className="text-sm text-neutral-500">
									Your developer will receive the installation instructions shortly.
								</p>
							</div>
						) : (
							<form onSubmit={handleSendEmail} className="max-w-md mx-auto">
								<div className="flex gap-2">
									<div className="flex-1">
										<Label htmlFor="developerEmail" className="sr-only">
											Developer email
										</Label>
										<Input
											id="developerEmail"
											type="email"
											value={developerEmail}
											onChange={(e) => setDeveloperEmail(e.target.value)}
											placeholder="developer@company.com"
											required
											disabled={sendingEmail}
										/>
									</div>
									<Button type="submit" disabled={sendingEmail}>
										{sendingEmail ? "Sending..." : "Send"}
									</Button>
								</div>
								{emailError && (
									<p className="text-sm text-red-600 mt-2">{emailError}</p>
								)}
								<button
									type="button"
									onClick={() => setShowEmailForm(false)}
									className="text-sm text-neutral-500 hover:text-neutral-700 mt-2"
								>
									Cancel
								</button>
							</form>
						)}
					</div>
				</div>
			</main>

		</div>
	);
}
