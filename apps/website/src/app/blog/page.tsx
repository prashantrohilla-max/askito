import Link from "next/link";
import Image from "next/image";
import { Metadata } from "next";
import { getAllPosts } from "@/lib/blog";
import { Navbar } from "@/components/Navbar";

// Force static generation at build time (required for Cloudflare - no fs at runtime)
export const dynamic = "force-static";

export const metadata: Metadata = {
	title: "Blog | Askito",
	description: "Insights on converting content traffic into pipeline. Tips on engagement, intent data, and content marketing.",
	openGraph: {
		title: "Blog | Askito",
		description: "Insights on converting content traffic into pipeline.",
		type: "website",
	},
};

export default function BlogPage() {
	const posts = getAllPosts();

	return (
		<div className="min-h-screen bg-white text-neutral-900">
			<Navbar activeSection="resources" />

			<main className="py-16 lg:py-24">
				<div className="max-w-5xl mx-auto px-6">
					{/* Header */}
					<div className="max-w-2xl mb-16">
						<h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-4">Blog</h1>
						<p className="text-lg text-neutral-600">
							Insights on turning content traffic into qualified pipeline.
						</p>
					</div>

					{/* Posts Grid */}
					{posts.length === 0 ? (
						<div className="text-center py-16">
							<p className="text-neutral-500">No posts yet. Check back soon!</p>
						</div>
					) : (
						<div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
							{posts.map((post) => (
								<Link
									key={post.slug}
									href={`/blog/${post.slug}`}
									className="group block"
								>
									<article className="h-full border border-neutral-200 rounded-xl overflow-hidden hover:border-neutral-300 hover:shadow-lg transition-all">
										{post.image && (
											<div className="aspect-[16/9] relative overflow-hidden bg-neutral-100">
												<Image
													src={post.image}
													alt={post.title}
													fill
													className="object-cover group-hover:scale-105 transition-transform duration-300"
												/>
											</div>
										)}
										<div className="p-5">
											{post.tags && post.tags.length > 0 && (
												<div className="flex flex-wrap gap-2 mb-3">
													{post.tags.slice(0, 2).map((tag) => (
														<span
															key={tag}
															className="text-xs font-medium text-primary-600 bg-primary-50 px-2 py-0.5 rounded"
														>
															{tag}
														</span>
													))}
												</div>
											)}
											<h2 className="font-semibold text-lg mb-2 group-hover:text-primary-600 transition-colors">
												{post.title}
											</h2>
											<p className="text-neutral-600 text-sm line-clamp-2 mb-3">
												{post.description}
											</p>
											<div className="flex items-center gap-3 text-sm text-neutral-500">
												{post.author && <span>{post.author}</span>}
												{post.author && post.date && <span>·</span>}
												{post.date && (
													<time dateTime={post.date}>
														{new Date(post.date).toLocaleDateString("en-US", {
															month: "short",
															day: "numeric",
															year: "numeric",
														})}
													</time>
												)}
											</div>
										</div>
									</article>
								</Link>
							))}
						</div>
					)}
				</div>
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
