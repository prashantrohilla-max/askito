import Image from "next/image";
import { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { RevealSection } from "@/components/RevealSection";
import { ToastRotator } from "@/components/ToastRotator";
import { SiHubspot } from "@icons-pack/react-simple-icons";

export const metadata: Metadata = {
	title: "Askito for Case Studies | Convert Customer Stories into Pipeline",
	description:
		"Turn case study readers into qualified leads. Askito adds smart engagement to your customer stories—key results, FAQs, and contextual CTAs—without touching your content.",
	keywords: ["case study conversion", "customer story engagement", "case study leads", "customer success stories", "case study CTA"],
	openGraph: {
		title: "Askito for Case Studies | Convert Customer Stories into Pipeline",
		description: "Turn case study readers into qualified leads without touching your content.",
		type: "website",
	},
};

// Case study specific toasts
const caseStudyToasts = [
	{
		label: "Key Results",
		content: "TechCorp achieved 3x ROI in 6 months and reduced churn by 45%.",
		bg: "bg-primary-50",
		border: "border-primary-200",
		iconBg: "bg-primary-600",
		textColor: "text-primary-600",
		icon: (
			<svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
				<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
			</svg>
		),
	},
	{
		label: "Similar to you?",
		content: "TechCorp is a 200-person B2B SaaS company in the MarTech space.",
		bg: "bg-primary-50",
		border: "border-primary-200",
		iconBg: "bg-primary-600",
		textColor: "text-primary-600",
		icon: (
			<svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
				<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5" />
			</svg>
		),
	},
	{
		label: "Want similar results?",
		content: "See how we can help you achieve the same outcomes.",
		bg: "bg-primary-50",
		border: "border-primary-200",
		iconBg: "bg-primary-600",
		textColor: "text-primary-700",
		icon: (
			<svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
				<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5" />
			</svg>
		),
		hasButton: true,
	},
];

const faqData = [
	{
		q: "Does Askito work with different case study formats?",
		a: "Yes. PDF case studies, web pages, landing pages—Askito adapts to any format and extracts key information.",
	},
	{
		q: "How does it know what results to highlight?",
		a: "Askito AI analyzes your case study and automatically identifies key metrics, outcomes, and customer details to surface.",
	},
	{
		q: "Can I customize the messaging for each case study?",
		a: "Yes. Auto-generated content can be overridden. Set custom CTAs, highlights, or questions for specific case studies.",
	},
	{
		q: "Will it affect our case study SEO?",
		a: "No. Askito loads asynchronously and never modifies your case study content or page structure.",
	},
	{
		q: "Does it integrate with our CRM?",
		a: "Yes. HubSpot, Salesforce, Marketo, and more. Intent data syncs automatically with full case study context.",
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

export default function ForCaseStudies() {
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

			<Navbar activeSection="use-cases" activeUseCase="for-case-studies" />

			<main id="main">
				{/* Hero */}
				<section className="py-24 lg:py-32 relative overflow-hidden">
					<div className="absolute top-0 right-0 w-[600px] h-[600px] bg-gradient-to-bl from-primary-100/40 via-transparent to-transparent rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none" />
					<div className="max-w-5xl mx-auto px-6 relative">
						<RevealSection>
							<div className="max-w-3xl">
								<p className="text-sm font-medium text-primary-600 mb-4">Askito for Case Studies</p>
								<h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.1] mb-6">
									Your case studies prove value.
									<br />
									<span className="text-primary-600">Make them convert.</span>
								</h1>
								<p className="text-lg lg:text-xl text-neutral-600 leading-relaxed mb-8 max-w-2xl">
									Turn case study readers into qualified pipeline. Askito surfaces key results, answers prospect questions, and presents CTAs when buyers are most engaged.
								</p>
								<div className="flex flex-col sm:flex-row sm:items-center items-start gap-4">
									<a
										href="https://calendly.com/prashant-rohilla-askito/30min"
										target="_blank"
										rel="noopener noreferrer"
										className="inline-flex items-center gap-2 px-6 py-3 bg-neutral-900 hover:bg-neutral-800 text-white text-base font-medium rounded-lg transition-colors"
									>
										Book a demo
										<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
											<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
										</svg>
									</a>
									<div className="flex items-center gap-4 text-sm text-neutral-500">
										<span className="flex items-center gap-1.5">
											<svg className="w-4 h-4 text-neutral-400" fill="currentColor" viewBox="0 0 20 20">
												<path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
											</svg>
											5-min setup
										</span>
										<span className="flex items-center gap-1.5">
											<svg className="w-4 h-4 text-neutral-400" fill="currentColor" viewBox="0 0 20 20">
												<path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
											</svg>
											Works with any format
										</span>
									</div>
								</div>
							</div>
						</RevealSection>

						{/* Demo Visual */}
						<RevealSection delay={100}>
							<div className="mt-16 lg:mt-20">
								<div className="bg-neutral-50 rounded-2xl border border-neutral-200 p-2">
									<div className="bg-white rounded-xl border border-neutral-100 overflow-hidden">
										<div className="flex items-center gap-2 px-4 py-3 border-b border-neutral-100">
											<div className="flex gap-1.5">
												<div className="w-2.5 h-2.5 rounded-full bg-neutral-200" />
												<div className="w-2.5 h-2.5 rounded-full bg-neutral-200" />
												<div className="w-2.5 h-2.5 rounded-full bg-neutral-200" />
											</div>
											<div className="flex-1 mx-8">
												<div className="bg-neutral-50 rounded px-3 py-1 text-xs text-neutral-400 max-w-xs">
													acme.com/customers/techcorp-case-study
												</div>
											</div>
										</div>
										<div className="p-6 lg:p-8 relative min-h-[300px]">
											<div className="max-w-md">
												<div className="flex items-center gap-3 mb-4">
													<div className="w-10 h-10 bg-neutral-200 rounded" />
													<div className="h-4 bg-neutral-100 rounded w-32" />
												</div>
												<div className="h-6 bg-neutral-100 rounded w-3/4 mb-4" />
												<div className="space-y-2 mb-6">
													<div className="h-3 bg-neutral-50 rounded w-full" />
													<div className="h-3 bg-neutral-50 rounded w-full" />
													<div className="h-3 bg-neutral-50 rounded w-2/3" />
												</div>
												<div className="flex gap-4">
													<div className="p-3 bg-green-50 rounded-lg">
														<div className="h-5 bg-green-200 rounded w-12 mb-1" />
														<div className="h-2 bg-green-100 rounded w-16" />
													</div>
													<div className="p-3 bg-blue-50 rounded-lg">
														<div className="h-5 bg-blue-200 rounded w-12 mb-1" />
														<div className="h-2 bg-blue-100 rounded w-16" />
													</div>
												</div>
											</div>
											<div className="absolute bottom-6 right-6 left-6 lg:left-auto lg:w-80">
												<ToastRotator toasts={caseStudyToasts} variant="full" />
											</div>
										</div>
									</div>
								</div>
							</div>
						</RevealSection>
					</div>
				</section>

				{/* Social Proof */}
				<section className="py-12 border-y border-neutral-100">
					<div className="max-w-5xl mx-auto px-6">
						<div className="flex flex-col sm:flex-row items-center justify-center gap-8 sm:gap-16 text-center">
							<div>
								<div className="text-3xl font-bold text-neutral-900">+52%</div>
								<div className="text-sm text-neutral-500 mt-1">Case study to demo</div>
							</div>
							<div className="hidden sm:block w-px h-10 bg-neutral-200" />
							<div>
								<div className="text-3xl font-bold text-neutral-900">3.1x</div>
								<div className="text-sm text-neutral-500 mt-1">Time on case study</div>
							</div>
							<div className="hidden sm:block w-px h-10 bg-neutral-200" />
							<div>
								<div className="text-3xl font-bold text-neutral-900">5 min</div>
								<div className="text-sm text-neutral-500 mt-1">Setup time</div>
							</div>
						</div>
					</div>
				</section>

				{/* Problem */}
				<section className="py-24 lg:py-32">
					<div className="max-w-5xl mx-auto px-6">
						<RevealSection>
							<div className="max-w-2xl">
								<p className="text-sm font-medium text-red-600 mb-4">The problem</p>
								<h2 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight mb-6">
									Case studies build trust, but don&apos;t capture intent
								</h2>
								<p className="text-lg text-neutral-600 leading-relaxed mb-8">
									Prospects read your customer stories to validate their decision—they&apos;re already interested. But most leave without a clear next step.
								</p>
							</div>
							<div className="grid sm:grid-cols-2 gap-4 mt-8">
								{[
									{ stat: "85%", text: "of case study readers are evaluating a purchase" },
									{ stat: "< 2%", text: "click the CTA at the bottom" },
									{ stat: "0", text: "context captured about what they read" },
									{ stat: "???", text: "sales conversations influenced by case studies" },
								].map((item, i) => (
									<div key={i} className="p-5 rounded-xl border border-neutral-200 bg-neutral-50/50">
										<div className="text-2xl font-bold text-neutral-900 mb-1">{item.stat}</div>
										<div className="text-sm text-neutral-600">{item.text}</div>
									</div>
								))}
							</div>
						</RevealSection>
					</div>
				</section>

				{/* How it Works */}
				<section className="py-24 lg:py-32 border-t border-neutral-100">
					<div className="max-w-5xl mx-auto px-6">
						<RevealSection>
							<p className="text-sm font-medium text-primary-600 mb-4">How it works</p>
							<h2 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight mb-16">
								Turn customer stories into qualified pipeline
							</h2>
						</RevealSection>

						<div className="space-y-24">
							{/* Step 1 */}
							<RevealSection>
								<div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
									<div>
										<div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-neutral-900 text-white text-sm font-bold mb-6">
											1
										</div>
										<h3 className="text-2xl font-bold mb-4">Add via Google Tag Manager</h3>
										<p className="text-lg text-neutral-600 leading-relaxed mb-6">
											Deploy through GTM. Askito auto-indexes your case studies and identifies key metrics, outcomes, and customer details.
										</p>
										<ul className="space-y-3 text-neutral-600">
											{["Works with web pages or PDFs", "Auto-extracts key results", "Live in under 5 minutes"].map((item, i) => (
												<li key={i} className="flex items-center gap-3">
													<svg className="w-5 h-5 text-primary-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
														<path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
													</svg>
													{item}
												</li>
											))}
										</ul>
									</div>
									<div className="bg-neutral-900 rounded-xl p-6 text-sm font-mono">
										<div className="text-neutral-500 mb-2">{/* GTM or direct install */}</div>
										<div className="text-green-400">&lt;script src=&quot;https://cdn.askito.ai/widget.js&quot;&gt;&lt;/script&gt;</div>
									</div>
								</div>
							</RevealSection>

							{/* Step 2 */}
							<RevealSection>
								<div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
									<div className="lg:order-2">
										<div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-neutral-900 text-white text-sm font-bold mb-6">
											2
										</div>
										<h3 className="text-2xl font-bold mb-4">Surface results that matter</h3>
										<p className="text-lg text-neutral-600 leading-relaxed mb-6">
											Askito highlights key metrics, ROI, and outcomes from each case study. Prospects see what matters most—without scrolling.
										</p>
										<ul className="space-y-3 text-neutral-600">
											{["Auto-extracted key results", "Industry/company context surfaced", "Contextual CTAs when engaged"].map((item, i) => (
												<li key={i} className="flex items-center gap-3">
													<svg className="w-5 h-5 text-primary-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
														<path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
													</svg>
													{item}
												</li>
											))}
										</ul>
									</div>
									<div className="lg:order-1 bg-neutral-50 rounded-xl border border-neutral-200 p-6">
										<div className="space-y-4">
											<div className="bg-white rounded-lg border border-neutral-200 p-4">
												<div className="flex items-center gap-2 mb-2">
													<div className="w-5 h-5 bg-green-100 rounded flex items-center justify-center">
														<svg className="w-3 h-3 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
															<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
														</svg>
													</div>
													<span className="text-xs font-semibold text-green-600">Key Results</span>
												</div>
												<p className="text-sm text-neutral-600">3x ROI in 6 months · 45% churn reduction · 2 week implementation</p>
											</div>
											<div className="bg-white rounded-lg border border-neutral-200 p-4">
												<div className="flex items-center gap-2 mb-2">
													<div className="w-5 h-5 bg-primary-100 rounded flex items-center justify-center">
														<svg className="w-3 h-3 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
															<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5" />
														</svg>
													</div>
													<span className="text-xs font-semibold text-primary-600">Company Profile</span>
												</div>
												<p className="text-sm text-neutral-600">200-person B2B SaaS · MarTech industry · Series B</p>
											</div>
											<div className="bg-white rounded-lg border border-neutral-200 p-4">
												<div className="flex items-center gap-2 mb-2">
													<div className="w-5 h-5 bg-amber-100 rounded flex items-center justify-center">
														<svg className="w-3 h-3 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
															<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5" />
														</svg>
													</div>
													<span className="text-xs font-semibold text-amber-600">CTA</span>
												</div>
												<p className="text-sm text-neutral-600 mb-2">Want similar results?</p>
												<button className="px-3 py-1.5 bg-primary-600 text-white text-xs font-medium rounded">
													Talk to sales
												</button>
											</div>
										</div>
									</div>
								</div>
							</RevealSection>

							{/* Step 3 */}
							<RevealSection>
								<div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
									<div>
										<div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-neutral-900 text-white text-sm font-bold mb-6">
											3
										</div>
										<h3 className="text-2xl font-bold mb-4">Sync buying intent to your CRM</h3>
										<p className="text-lg text-neutral-600 leading-relaxed mb-6">
											Every interaction syncs to your CRM with full context. Sales sees which case studies prospects read, which results caught their attention.
										</p>
										<div className="flex items-center gap-6 mt-8">
											<div className="flex items-center gap-2">
												<SiHubspot size={24} className="text-[#FF7A59]" />
												<span className="text-sm font-medium text-neutral-700">HubSpot</span>
											</div>
											<div className="flex items-center gap-2">
												<span className="text-sm font-medium text-neutral-700">Salesforce</span>
											</div>
											<span className="text-sm text-neutral-400">+ Marketo, Segment</span>
										</div>
									</div>
									<div className="bg-neutral-50 rounded-xl border border-neutral-200 p-6">
										<div className="bg-white rounded-lg border border-neutral-200 p-4">
											<div className="flex items-center gap-3 mb-4">
												<div className="w-10 h-10 bg-primary-600 rounded-full flex items-center justify-center text-white font-bold text-sm">
													AR
												</div>
												<div>
													<div className="font-semibold text-sm">Alex Rodriguez</div>
													<div className="text-xs text-neutral-500">VP Sales · SalesTech Inc</div>
												</div>
												<div className="ml-auto px-2 py-1 bg-red-100 text-red-700 text-xs font-semibold rounded">
													Hot Lead
												</div>
											</div>
											<div className="space-y-2 text-sm text-neutral-600">
												<div className="flex items-center gap-2">
													<span className="text-neutral-400">→</span>
													Read TechCorp case study (similar industry)
												</div>
												<div className="flex items-center gap-2">
													<span className="text-neutral-400">→</span>
													Viewed &ldquo;3x ROI&rdquo; results 3 times
												</div>
												<div className="flex items-center gap-2 font-medium text-primary-600">
													<span className="text-primary-400">→</span>
													Clicked &ldquo;Get Similar Results&rdquo;
												</div>
											</div>
										</div>
									</div>
								</div>
							</RevealSection>
						</div>
					</div>
				</section>

				{/* Testimonial */}
				<section className="py-24 lg:py-32 border-t border-neutral-100">
					<div className="max-w-4xl mx-auto px-6">
						<RevealSection>
							<div className="relative bg-neutral-50 rounded-2xl p-8 sm:p-12 lg:p-16">
								<svg className="absolute top-6 left-6 w-12 h-12 text-neutral-200" fill="currentColor" viewBox="0 0 24 24">
									<path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-9.983zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h3.983v10h-9.983z" />
								</svg>
								<blockquote className="relative">
									<p className="text-xl sm:text-2xl lg:text-3xl font-medium leading-relaxed mb-8 text-neutral-800">
										Our case studies were getting traffic but zero conversions. After Askito, prospects tell us exactly which results resonated with them before the first call.
									</p>
									<footer className="flex items-center gap-4">
										<div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-primary-600 rounded-full flex items-center justify-center text-white font-bold text-sm">
											KP
										</div>
										<div>
											<div className="font-semibold text-neutral-900">Katie Park</div>
											<div className="text-sm text-neutral-500">Director of Marketing, EnterpriseCo</div>
										</div>
									</footer>
								</blockquote>
							</div>
						</RevealSection>
					</div>
				</section>

				{/* FAQ */}
				<section className="py-24 lg:py-32 border-t border-neutral-100">
					<div className="max-w-3xl mx-auto px-6">
						<RevealSection>
							<h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-12">Questions</h2>
							<div className="space-y-0 divide-y divide-neutral-200">
								{faqData.map((faq, i) => (
									<details key={i} className="group py-6">
										<summary className="flex items-center justify-between cursor-pointer list-none font-medium text-lg">
											{faq.q}
											<svg className="w-5 h-5 text-neutral-400 group-open:rotate-180 transition-transform flex-shrink-0 ml-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
												<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
											</svg>
										</summary>
										<p className="mt-4 text-neutral-600 leading-relaxed">{faq.a}</p>
									</details>
								))}
							</div>
						</RevealSection>
					</div>
				</section>

				{/* CTA */}
				<section className="py-24 lg:py-32 border-t border-neutral-100 relative overflow-hidden">
					<div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-gradient-to-tr from-primary-100/30 via-transparent to-transparent rounded-full blur-3xl translate-y-1/2 -translate-x-1/4 pointer-events-none" />
					<div className="max-w-3xl mx-auto px-6 text-center relative">
						<RevealSection>
							<h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-6">Turn customer stories into pipeline</h2>
							<p className="text-lg text-neutral-600 mb-8">See results in your first week. No code changes required.</p>
							<div className="flex flex-col items-center gap-6">
								<a
									href="https://calendly.com/prashant-rohilla-askito/30min"
									target="_blank"
									rel="noopener noreferrer"
									className="inline-flex items-center gap-2 px-8 py-4 bg-neutral-900 hover:bg-neutral-800 text-white text-lg font-medium rounded-lg transition-colors"
								>
									Book a demo
									<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
									</svg>
								</a>
								<div className="flex items-center gap-3 text-sm text-neutral-500">
									<Image src="/pvrheadshot.jpeg" alt="Prashant Rohilla" width={32} height={32} className="rounded-full object-cover" />
									<span>Chat with Prashant, Founder</span>
								</div>
							</div>
						</RevealSection>
					</div>
				</section>
			</main>

			{/* Footer */}
			<footer className="py-8 border-t border-neutral-100">
				<div className="max-w-5xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-neutral-500">
					<div>&copy; {new Date().getFullYear()} askito</div>
					<div className="flex gap-6">
						<a href="/privacy" className="hover:text-neutral-900 transition-colors">
							Privacy
						</a>
						<a href="/terms" className="hover:text-neutral-900 transition-colors">
							Terms
						</a>
					</div>
				</div>
			</footer>
		</div>
	);
}
