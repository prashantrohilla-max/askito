import { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { RevealSection } from "@/components/RevealSection";

export const metadata: Metadata = {
	title: "Smart FAQs | Askito",
	description:
		"AI-generated FAQs that answer reader questions before they ask. Turn content into interactive Q&A that drives engagement and captures intent.",
	keywords: ["content FAQ", "AI FAQ", "smart FAQ", "content engagement", "reader questions"],
	openGraph: {
		title: "Smart FAQs | Askito",
		description: "AI-generated FAQs that answer reader questions before they ask.",
		type: "website",
	},
};

const faqData = [
	{
		q: "How does Askito know what questions to generate?",
		a: "Askito analyzes your content, identifies key concepts, and generates questions that readers typically ask about those topics—based on patterns across thousands of pieces of content.",
	},
	{
		q: "Can I add my own questions?",
		a: "Yes. You can supplement AI-generated FAQs with your own questions, or replace them entirely. Full editorial control.",
	},
	{
		q: "Do FAQs appear inline or as overlays?",
		a: "They appear as interactive toasts or overlays—never modifying your actual content. Readers can expand questions they're interested in.",
	},
	{
		q: "How do FAQs help with conversions?",
		a: "When readers get their questions answered in context, they move further down the funnel. Engaged readers are more likely to convert.",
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

export default function SmartFAQsProduct() {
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

			<Navbar activeSection="features" activeFeature="smart-faqs" />

			<main id="main">
				{/* Hero */}
				<section className="py-24 lg:py-32 relative overflow-hidden">
					<div className="absolute top-0 right-0 w-[600px] h-[600px] bg-gradient-to-bl from-primary-100/40 via-transparent to-transparent rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none" />
					<div className="max-w-5xl mx-auto px-6 relative">
						<RevealSection>
							<div className="max-w-3xl">
								<p className="text-sm font-medium text-primary-600 mb-4">Smart FAQs</p>
								<h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.1] mb-6">
									Answer questions
									<br />
									<span className="text-primary-600">before they&apos;re asked.</span>
								</h1>
								<p className="text-lg lg:text-xl text-neutral-600 leading-relaxed mb-8 max-w-2xl">
									AI-generated FAQs that surface the questions readers have—and answer them right in context. Keep visitors engaged instead of sending them to Google.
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
										Auto-generates from your content
									</p>
								</div>
							</div>
						</RevealSection>
					</div>
				</section>

				{/* Demo */}
				<section className="py-16 lg:py-24">
					<div className="max-w-5xl mx-auto px-6">
						<RevealSection>
							<div className="bg-neutral-50 rounded-2xl border border-neutral-200 p-2">
								<div className="bg-white rounded-xl border border-neutral-100 overflow-hidden">
									{/* Browser bar */}
									<div className="flex items-center gap-2 px-4 py-3 border-b border-neutral-100">
										<div className="flex gap-1.5">
											<div className="w-2.5 h-2.5 rounded-full bg-neutral-200" />
											<div className="w-2.5 h-2.5 rounded-full bg-neutral-200" />
											<div className="w-2.5 h-2.5 rounded-full bg-neutral-200" />
										</div>
										<div className="flex-1 mx-8">
											<div className="bg-neutral-50 rounded px-3 py-1 text-xs text-neutral-400 max-w-xs">
												acme.com/blog/content-strategy
											</div>
										</div>
									</div>
									{/* Content */}
									<div className="p-6 lg:p-8 relative min-h-[300px]">
										<div className="max-w-md">
											<div className="h-5 bg-neutral-100 rounded w-3/4 mb-4" />
											<div className="space-y-2 mb-6">
												<div className="h-3 bg-neutral-50 rounded w-full" />
												<div className="h-3 bg-neutral-50 rounded w-full" />
												<div className="h-3 bg-neutral-50 rounded w-2/3" />
											</div>
											<div className="h-4 bg-neutral-100 rounded w-1/2 mb-3" />
											<div className="space-y-2">
												<div className="h-3 bg-neutral-50 rounded w-full" />
												<div className="h-3 bg-neutral-50 rounded w-5/6" />
											</div>
										</div>
										{/* FAQ Toast */}
										<div className="absolute bottom-6 right-6 left-6 lg:left-auto lg:w-80">
											<div className="bg-white rounded-xl shadow-lg border border-neutral-200 p-5">
												<div className="flex items-center gap-2 mb-4">
													<span className="text-xs font-semibold text-primary-600 bg-primary-50 px-2 py-1 rounded">FAQ</span>
													<span className="text-xs text-neutral-400">Common questions</span>
												</div>
												<div className="space-y-2">
													<div className="p-2.5 bg-neutral-50 rounded-lg">
														<p className="text-sm font-medium text-neutral-800 mb-1">How long does implementation take?</p>
														<p className="text-xs text-neutral-600">Under 5 minutes with GTM.</p>
													</div>
													<div className="p-2.5 hover:bg-neutral-50 rounded-lg cursor-pointer transition-colors flex items-center justify-between">
														<p className="text-sm font-medium text-neutral-800">What about SEO impact?</p>
														<svg className="w-4 h-4 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
															<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
														</svg>
													</div>
												</div>
											</div>
										</div>
									</div>
								</div>
							</div>
							<p className="text-center text-sm text-neutral-500 mt-6">
								Interactive FAQs generated from your content
							</p>
						</RevealSection>
					</div>
				</section>

				{/* Benefits */}
				<section className="py-16 lg:py-24">
					<div className="max-w-5xl mx-auto px-6">
						<RevealSection>
							<h2 className="text-3xl font-bold mb-12 text-center">Why Smart FAQs convert</h2>
						</RevealSection>
						<div className="grid md:grid-cols-3 gap-8">
							{[
								{
									title: "Keep readers on page",
									description: "When readers find answers in context, they don't leave to search elsewhere. Lower bounce, higher engagement.",
								},
								{
									title: "Surface buying signals",
									description: "The questions readers click reveal what they care about. That's intent data you can act on.",
								},
								{
									title: "Scale your content team",
									description: "AI generates FAQs for every piece of content automatically. No manual work required.",
								},
							].map((benefit, i) => (
								<RevealSection key={i} delay={i * 100}>
									<div className="p-6 border border-neutral-200 rounded-xl">
										<h3 className="text-lg font-semibold mb-2">{benefit.title}</h3>
										<p className="text-neutral-600 text-sm">{benefit.description}</p>
									</div>
								</RevealSection>
							))}
						</div>
					</div>
				</section>

				{/* How It Works */}
				<section className="py-16 lg:py-24 bg-neutral-50">
					<div className="max-w-5xl mx-auto px-6">
						<RevealSection>
							<h2 className="text-3xl font-bold mb-12 text-center">How it works</h2>
						</RevealSection>
						<div className="grid md:grid-cols-3 gap-8">
							{[
								{
									step: "1",
									title: "Content analysis",
									description: "Askito reads your content and identifies key concepts, claims, and topics that readers typically question.",
								},
								{
									step: "2",
									title: "Question generation",
									description: "AI generates relevant questions and accurate answers based on your content—no hallucination.",
								},
								{
									step: "3",
									title: "Interactive display",
									description: "FAQs appear as expandable cards. Every click is tracked as intent data for your CRM.",
								},
							].map((step, i) => (
								<RevealSection key={i} delay={i * 100}>
									<div className="text-center">
										<div className="w-10 h-10 bg-primary-600 text-white rounded-full flex items-center justify-center text-lg font-bold mx-auto mb-4">
											{step.step}
										</div>
										<h3 className="text-lg font-semibold mb-2">{step.title}</h3>
										<p className="text-neutral-600 text-sm">{step.description}</p>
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
							<h2 className="text-3xl font-bold mb-4">See Smart FAQs in action</h2>
							<p className="text-neutral-400 mb-8">
								Book a demo and we&apos;ll show you how AI-generated FAQs can transform your content engagement.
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
