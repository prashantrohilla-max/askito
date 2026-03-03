import { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { RevealSection } from "@/components/RevealSection";
import { SiHubspot } from "@icons-pack/react-simple-icons";

export const metadata: Metadata = {
	title: "Intent Data | Askito",
	description:
		"First-party intent data from your content. See what topics readers care about, which questions they ask, and when they're ready to buy—synced to your CRM.",
	keywords: ["intent data", "buyer intent", "first-party data", "CRM integration", "sales intelligence"],
	openGraph: {
		title: "Intent Data | Askito",
		description: "First-party intent data from your content, synced to your CRM.",
		type: "website",
	},
};

const faqData = [
	{
		q: "What kind of intent data does Askito capture?",
		a: "Content topics viewed, questions clicked, CTA interactions, time spent, scroll depth, and engagement patterns—all tied to individual visitors or accounts.",
	},
	{
		q: "How does it integrate with my CRM?",
		a: "Native integrations with HubSpot, Salesforce, and Marketo. Segment and webhook support for custom integrations. Data syncs automatically.",
	},
	{
		q: "Is this first-party or third-party data?",
		a: "First-party. This is data from visitors engaging with your own content—not purchased lists or scraped data. Higher quality, fully compliant.",
	},
	{
		q: "Can I see intent at the account level?",
		a: "Yes. Askito enriches anonymous visitors with company data and aggregates signals at the account level for ABM workflows.",
	},
];

function JsonLd() {
	const faqSchema = {
		"@context": "https://schema.org",
		"@type": "FAQPage",
		mainEntity: faqData.map((faq) => ({
			"@type": "Question",
			name: faq.q,
			acceptedAnswer: { "@type": "Answer", text: faq.a },
		})),
	};

	return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />;
}

export default function IntentDataProduct() {
	return (
		<div className="min-h-screen bg-white text-neutral-900 bg-dots">
			<JsonLd />

			{/* Skip Link */}
			<a
				href="#main"
				className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[100] focus:bg-white focus:px-4 focus:py-2 focus:rounded-lg focus:shadow-lg focus:text-primary-600 focus:font-medium"
			>
				Skip to main content
			</a>

			<Navbar activeSection="features" activeFeature="intent-data" />

			<main id="main">
				{/* Hero */}
				<section className="py-24 lg:py-32 relative overflow-hidden">
					<div className="absolute top-0 right-0 w-[600px] h-[600px] bg-gradient-to-bl from-primary-100/40 via-transparent to-transparent rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none" />
					<div className="max-w-5xl mx-auto px-6 relative">
						<RevealSection>
							<div className="max-w-3xl">
								<p className="text-sm font-medium text-primary-600 mb-4">Intent Data</p>
								<h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.1] mb-6">
									Know what readers want.
									<br />
									<span className="text-primary-600">Before they tell you.</span>
								</h1>
								<p className="text-lg lg:text-xl text-neutral-600 leading-relaxed mb-8 max-w-2xl">
									First-party intent signals from your content—topics they explore, questions they ask, CTAs they click. All synced to your CRM so sales knows who&apos;s ready to buy.
								</p>
								<div className="flex flex-col sm:flex-row sm:items-center items-start gap-4">
									<a
										href="https://calendly.com/prashant-rohilla-askito/30min"
										target="_blank"
										rel="noopener noreferrer"
										className="inline-flex items-center gap-2 px-6 py-3 bg-neutral-900 hover:bg-neutral-800 text-white text-base font-medium rounded-lg transition-colors"
									>
										See it in action
										<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
											<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
										</svg>
									</a>
									<p className="text-sm text-neutral-500 flex items-center gap-2">
										<svg className="w-4 h-4 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
											<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
										</svg>
										Syncs with HubSpot, Salesforce & more
									</p>
								</div>
							</div>
						</RevealSection>
					</div>
				</section>

				{/* CRM Logos */}
				<section className="py-12 border-y border-neutral-100">
					<div className="max-w-5xl mx-auto px-6">
						<p className="text-sm text-neutral-500 text-center mb-6">Integrates with your stack</p>
						<div className="flex items-center justify-center gap-12">
							<SiHubspot className="w-8 h-8 text-neutral-400" />
							<span className="w-10 h-10 text-neutral-400 text-xs flex items-center">SF</span>
							<div className="flex items-center gap-2 text-neutral-400">
								<svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
									<path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
								</svg>
								<span className="text-sm font-medium">Segment</span>
							</div>
							<div className="flex items-center gap-2 text-neutral-400">
								<svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
									<path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
								</svg>
								<span className="text-sm font-medium">Marketo</span>
							</div>
						</div>
					</div>
				</section>

				{/* Demo */}
				<section className="py-16 lg:py-24">
					<div className="max-w-5xl mx-auto px-6">
						<RevealSection>
							<div className="bg-neutral-50 rounded-2xl border border-neutral-200 p-2">
								<div className="bg-white rounded-xl border border-neutral-100 overflow-hidden">
									{/* App bar */}
									<div className="flex items-center gap-2 px-4 py-3 border-b border-neutral-100">
										<div className="flex gap-1.5">
											<div className="w-2.5 h-2.5 rounded-full bg-neutral-200" />
											<div className="w-2.5 h-2.5 rounded-full bg-neutral-200" />
											<div className="w-2.5 h-2.5 rounded-full bg-neutral-200" />
										</div>
										<div className="flex-1 mx-8">
											<div className="bg-neutral-50 rounded px-3 py-1 text-xs text-neutral-400 max-w-xs">
												CRM Contact View
											</div>
										</div>
									</div>
									{/* CRM Content */}
									<div className="p-6 lg:p-8">
										<div className="max-w-md mx-auto">
											<div className="flex items-center gap-4 mb-6">
												<div className="w-14 h-14 bg-gradient-to-br from-primary-400 to-primary-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
													JD
												</div>
												<div>
													<h3 className="font-semibold text-lg">Jane Doe</h3>
													<p className="text-sm text-neutral-500">VP Marketing @ Acme Corp</p>
												</div>
											</div>
											<div className="space-y-3 mb-6">
												<div className="flex items-center justify-between text-sm">
													<span className="text-neutral-600">Content Intent Score</span>
													<span className="font-semibold text-green-600">High (87)</span>
												</div>
												<div className="h-2 bg-neutral-100 rounded-full overflow-hidden">
													<div className="h-full w-[87%] bg-green-500 rounded-full"></div>
												</div>
											</div>
											<div className="space-y-3">
												<p className="text-xs font-medium text-neutral-500 uppercase">Recent Activity</p>
												<div className="space-y-2.5 text-sm">
													<div className="flex items-center gap-3 text-neutral-600">
														<span className="w-2 h-2 bg-primary-500 rounded-full flex-shrink-0"></span>
														Read &quot;ROI of Content Marketing&quot; (4 min)
													</div>
													<div className="flex items-center gap-3 text-neutral-600">
														<span className="w-2 h-2 bg-primary-500 rounded-full flex-shrink-0"></span>
														Clicked FAQ: &quot;How does pricing work?&quot;
													</div>
													<div className="flex items-center gap-3 text-neutral-600">
														<span className="w-2 h-2 bg-green-500 rounded-full flex-shrink-0"></span>
														Clicked CTA: &quot;Book a demo&quot;
													</div>
												</div>
											</div>
										</div>
									</div>
								</div>
							</div>
							<p className="text-center text-sm text-neutral-500 mt-6">
								Intent signals synced directly to contact records
							</p>
						</RevealSection>
					</div>
				</section>

				{/* What We Track */}
				<section className="py-16 lg:py-24">
					<div className="max-w-5xl mx-auto px-6">
						<RevealSection>
							<h2 className="text-3xl font-bold mb-12 text-center">Signals we capture</h2>
						</RevealSection>
						<div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
							{[
								{
									title: "Topics explored",
									description: "What content categories and themes resonate with each visitor.",
								},
								{
									title: "Questions asked",
									description: "Which FAQs they click reveals what they care about.",
								},
								{
									title: "CTAs clicked",
									description: "Which offers resonate—demos, downloads, pricing.",
								},
								{
									title: "Engagement depth",
									description: "Time spent, scroll depth, return visits.",
								},
							].map((signal, i) => (
								<RevealSection key={i} delay={i * 100}>
									<div className="p-5 border border-neutral-200 rounded-xl">
										<h3 className="font-semibold mb-2">{signal.title}</h3>
										<p className="text-neutral-600 text-sm">{signal.description}</p>
									</div>
								</RevealSection>
							))}
						</div>
					</div>
				</section>

				{/* Benefits */}
				<section className="py-16 lg:py-24 bg-neutral-50">
					<div className="max-w-5xl mx-auto px-6">
						<RevealSection>
							<h2 className="text-3xl font-bold mb-12 text-center">Why first-party intent wins</h2>
						</RevealSection>
						<div className="grid md:grid-cols-3 gap-8">
							{[
								{
									title: "Higher quality signals",
									description: "This is your audience engaging with your content—not scraped data from unknown sources.",
								},
								{
									title: "Sales prioritization",
									description: "Sales focuses on leads showing real buying signals, not just form fills. Close rates go up.",
								},
								{
									title: "Privacy compliant",
									description: "First-party data you collect on your own properties. No third-party cookie dependencies.",
								},
							].map((benefit, i) => (
								<RevealSection key={i} delay={i * 100}>
									<div className="p-6 bg-white border border-neutral-200 rounded-xl">
										<h3 className="text-lg font-semibold mb-2">{benefit.title}</h3>
										<p className="text-neutral-600 text-sm">{benefit.description}</p>
									</div>
								</RevealSection>
							))}
						</div>
					</div>
				</section>

				{/* FAQ */}
				<section className="py-16 lg:py-24">
					<div className="max-w-3xl mx-auto px-6">
						<RevealSection>
							<h2 className="text-3xl font-bold mb-12 text-center">Frequently asked questions</h2>
						</RevealSection>
						<div className="space-y-6">
							{faqData.map((faq, i) => (
								<RevealSection key={i} delay={i * 50}>
									<div className="border border-neutral-200 rounded-xl p-6">
										<h3 className="font-semibold mb-2">{faq.q}</h3>
										<p className="text-neutral-600 text-sm">{faq.a}</p>
									</div>
								</RevealSection>
							))}
						</div>
					</div>
				</section>

				{/* CTA */}
				<section className="py-16 lg:py-24 bg-neutral-900 text-white">
					<div className="max-w-3xl mx-auto px-6 text-center">
						<RevealSection>
							<h2 className="text-3xl font-bold mb-4">See Intent Data in action</h2>
							<p className="text-neutral-400 mb-8">
								Book a demo and we&apos;ll show you how content intent data can transform your sales pipeline.
							</p>
							<a
								href="https://calendly.com/prashant-rohilla-askito/30min"
								target="_blank"
								rel="noopener noreferrer"
								className="inline-flex items-center gap-2 px-6 py-3 bg-white text-neutral-900 font-medium rounded-lg hover:bg-neutral-100 transition-colors"
							>
								Book a demo
								<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
									<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
								</svg>
							</a>
						</RevealSection>
					</div>
				</section>
			</main>

			{/* Footer */}
			<footer className="py-12 border-t border-neutral-200">
				<div className="max-w-5xl mx-auto px-6 flex flex-col sm:flex-row justify-between items-center gap-4 text-sm text-neutral-500">
					<p>&copy; {new Date().getFullYear()} askito. All rights reserved.</p>
					<div className="flex gap-6">
						<a href="/privacy" className="hover:text-neutral-900 transition-colors">Privacy</a>
						<a href="/terms" className="hover:text-neutral-900 transition-colors">Terms</a>
					</div>
				</div>
			</footer>
		</div>
	);
}
