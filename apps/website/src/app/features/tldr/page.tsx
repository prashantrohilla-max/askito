import { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { RevealSection } from "@/components/RevealSection";

export const metadata: Metadata = {
	title: "TL;DR Summaries | Askito",
	description:
		"AI-generated content summaries that give readers instant value. Help visitors understand your content in seconds without skimming.",
	keywords: ["content summary", "AI summary", "TL;DR", "content engagement", "reader engagement"],
	openGraph: {
		title: "TL;DR Summaries | Askito",
		description: "AI-generated content summaries that give readers instant value.",
		type: "website",
	},
};

const faqData = [
	{
		q: "How does the AI generate summaries?",
		a: "Askito analyzes your content structure, key points, and conclusions to create concise, accurate summaries that capture the essence of your content.",
	},
	{
		q: "Can I customize or edit the summaries?",
		a: "Yes. Auto-generated summaries can be overridden with your own text. You have full control over what appears.",
	},
	{
		q: "Where do TL;DRs appear on my content?",
		a: "They appear as an unobtrusive toast or overlay—never modifying your actual content. Visitors can dismiss or engage with them.",
	},
	{
		q: "Do summaries update when I update content?",
		a: "Yes. When you update your content, Askito automatically regenerates the summary to reflect the changes.",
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

export default function TLDRProduct() {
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

			<Navbar activeSection="features" activeFeature="tldr" />

			<main id="main">
				{/* Hero */}
				<section className="py-24 lg:py-32 relative overflow-hidden">
					<div className="absolute top-0 right-0 w-[600px] h-[600px] bg-gradient-to-bl from-primary-100/40 via-transparent to-transparent rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none" />
					<div className="max-w-5xl mx-auto px-6 relative">
						<RevealSection>
							<div className="max-w-3xl">
								<p className="text-sm font-medium text-primary-600 mb-4">TL;DR Summaries</p>
								<h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.1] mb-6">
									Give readers instant value.
									<br />
									<span className="text-primary-600">Before they scroll.</span>
								</h1>
								<p className="text-lg lg:text-xl text-neutral-600 leading-relaxed mb-8 max-w-2xl">
									AI-generated summaries that capture the essence of your content. Visitors understand your key points in seconds—no skimming required.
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
										Works on any content platform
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
										{/* TL;DR Toast */}
										<div className="absolute bottom-6 right-6 left-6 lg:left-auto lg:w-80">
											<div className="bg-white rounded-xl shadow-lg border border-neutral-200 p-5">
												<div className="flex items-center gap-2 mb-3">
													<span className="text-xs font-semibold text-primary-600 bg-primary-50 px-2 py-1 rounded">TL;DR</span>
												</div>
												<p className="text-neutral-700 text-sm leading-relaxed">
													This article covers 3 key strategies for improving content ROI: focusing on bottom-of-funnel content, adding interactive elements, and measuring engagement beyond pageviews.
												</p>
												<div className="mt-4 pt-4 border-t border-neutral-100 flex items-center justify-between">
													<span className="text-xs text-neutral-400">1 min read</span>
													<button className="text-xs text-primary-600 font-medium hover:text-primary-700">Read full summary →</button>
												</div>
											</div>
										</div>
									</div>
								</div>
							</div>
							<p className="text-center text-sm text-neutral-500 mt-6">
								Appears automatically on your content pages
							</p>
						</RevealSection>
					</div>
				</section>

				{/* Benefits */}
				<section className="py-16 lg:py-24">
					<div className="max-w-5xl mx-auto px-6">
						<RevealSection>
							<h2 className="text-3xl font-bold mb-12 text-center">Why TL;DR summaries work</h2>
						</RevealSection>
						<div className="grid md:grid-cols-3 gap-8">
							{[
								{
									title: "Reduce bounce rates",
									description: "Visitors immediately see the value of your content, encouraging them to stay and read more.",
								},
								{
									title: "Capture busy readers",
									description: "Executives and decision-makers get key insights instantly—even when they don't have time to read the full piece.",
								},
								{
									title: "Increase engagement",
									description: "When readers know what they're getting, they engage more deeply with content that matches their needs.",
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
									title: "Add the script",
									description: "One line of code via GTM or directly on your site. No engineering required.",
								},
								{
									step: "2",
									title: "AI analyzes content",
									description: "Askito reads your content and generates concise, accurate summaries automatically.",
								},
								{
									step: "3",
									title: "Visitors engage",
									description: "TL;DRs appear as subtle toasts—giving value without disrupting the reading experience.",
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
							<h2 className="text-3xl font-bold mb-4">See TL;DR in action</h2>
							<p className="text-neutral-400 mb-8">
								Book a demo and we&apos;ll show you how AI-generated summaries can transform your content engagement.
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
