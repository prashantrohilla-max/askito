import Link from "next/link";
import Image from "next/image";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import { getPostBySlug, getAllSlugs } from "@/lib/blog";
import { mdxComponents } from "@/lib/mdx-components";
import { Navbar } from "@/components/Navbar";

interface PageProps {
	params: Promise<{ slug: string }>;
}

// Only serve pre-generated pages (no runtime fs access on Cloudflare)
export const dynamicParams = false;

export async function generateStaticParams() {
	const slugs = getAllSlugs();
	return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
	const { slug } = await params;
	const post = getPostBySlug(slug);

	if (!post) {
		return { title: "Post Not Found | Askito" };
	}

	const ogImage = post.image || "/og-image.png";

	return {
		title: `${post.title} | Askito Blog`,
		description: post.description,
		authors: post.author ? [{ name: post.author }] : undefined,
		keywords: post.tags,
		alternates: {
			canonical: `/blog/${slug}`,
		},
		openGraph: {
			title: post.title,
			description: post.description,
			type: "article",
			publishedTime: post.date,
			authors: post.author ? [post.author] : undefined,
			tags: post.tags,
			images: [
				{
					url: ogImage,
					width: 1200,
					height: 630,
					alt: post.title,
				},
			],
		},
		twitter: {
			card: "summary_large_image",
			title: post.title,
			description: post.description,
			images: [ogImage],
		},
	};
}

function JsonLd({ post }: { post: { title: string; description: string; date: string; author?: string; image?: string; tags?: string[] } }) {
	const articleSchema = {
		"@context": "https://schema.org",
		"@type": "Article",
		headline: post.title,
		description: post.description,
		datePublished: post.date,
		dateModified: post.date,
		author: post.author
			? {
					"@type": "Person",
					name: post.author,
				}
			: {
					"@type": "Organization",
					name: "Askito",
				},
		publisher: {
			"@type": "Organization",
			name: "Askito",
			logo: {
				"@type": "ImageObject",
				url: "https://askito.ai/favicon.svg",
			},
		},
		image: post.image
			? post.image.startsWith("http")
				? post.image
				: `https://askito.ai${post.image}`
			: "https://askito.ai/og-image.png",
		mainEntityOfPage: {
			"@type": "WebPage",
		},
		keywords: post.tags?.join(", "),
	};

	return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }} />;
}

export default async function BlogPostPage({ params }: PageProps) {
	const { slug } = await params;
	const post = getPostBySlug(slug);

	if (!post) {
		notFound();
	}

	return (
		<div className="min-h-screen bg-white text-neutral-900">
			<JsonLd post={post} />
			<Navbar activeSection="resources" />

			<main className="py-16 lg:py-24">
				<article className="max-w-3xl mx-auto px-6">
					{/* Back link */}
					<Link
						href="/blog"
						className="inline-flex items-center gap-2 text-sm text-neutral-500 hover:text-neutral-900 transition-colors mb-8"
					>
						<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
						</svg>
						Back to blog
					</Link>

					{/* Post header */}
					<header className="mb-10">
						{post.tags && post.tags.length > 0 && (
							<div className="flex flex-wrap gap-2 mb-4">
								{post.tags.map((tag) => (
									<span
										key={tag}
										className="text-xs font-medium text-primary-600 bg-primary-50 px-2 py-0.5 rounded"
									>
										{tag}
									</span>
								))}
							</div>
						)}
						<h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight mb-4">
							{post.title}
						</h1>
						<p className="text-xl text-neutral-600 mb-6">{post.description}</p>
						<div className="flex items-center gap-4 text-sm text-neutral-500">
							{post.author && (
								<div className="flex items-center gap-2">
									<div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center text-primary-600 font-semibold text-xs">
										{post.author
											.split(" ")
											.map((n) => n[0])
											.join("")}
									</div>
									<span>{post.author}</span>
								</div>
							)}
							{post.date && (
								<time dateTime={post.date}>
									{new Date(post.date).toLocaleDateString("en-US", {
										month: "long",
										day: "numeric",
										year: "numeric",
									})}
								</time>
							)}
						</div>
					</header>

					{/* Hero image */}
					{post.image && (
						<div className="mb-10 -mx-6 sm:mx-0">
							<Image
								src={post.image}
								alt={post.title}
								width={800}
								height={450}
								className="w-full rounded-none sm:rounded-xl"
								priority
							/>
						</div>
					)}

					{/* Content */}
					<div className="prose prose-neutral max-w-none">
						{/* Askito Widget */}
						<div id="askito-widget" />
						<MDXRemote source={post.content} components={mdxComponents} />
					</div>

					{/* CTA */}
					<div className="mt-16 p-8 bg-neutral-50 rounded-2xl border border-neutral-200 text-center">
						<h3 className="text-xl font-bold mb-2">Want to turn your content into pipeline?</h3>
						<p className="text-neutral-600 mb-6">
							See how Askito can help you convert readers into qualified leads.
						</p>
						<a
							href="https://calendly.com/prashant-rohilla-askito/30min"
							target="_blank"
							rel="noopener noreferrer"
							className="inline-flex items-center gap-2 px-6 py-3 bg-neutral-900 hover:bg-neutral-800 text-white font-medium rounded-lg transition-colors"
						>
							Book a demo
							<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
							</svg>
						</a>
					</div>
				</article>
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
