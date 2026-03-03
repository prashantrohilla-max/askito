import Image from "next/image";
import Link from "next/link";
import type { MDXComponents } from "mdx/types";

export const mdxComponents: MDXComponents = {
	// Override default elements
	h1: ({ children }) => <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mt-8 mb-4">{children}</h1>,
	h2: ({ children }) => <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mt-8 mb-4">{children}</h2>,
	h3: ({ children }) => <h3 className="text-xl sm:text-2xl font-semibold mt-6 mb-3">{children}</h3>,
	h4: ({ children }) => <h4 className="text-lg font-semibold mt-4 mb-2">{children}</h4>,
	p: ({ children }) => <p className="text-neutral-600 leading-relaxed mb-4">{children}</p>,
	a: ({ href, children }) => (
		<Link href={href || "#"} className="text-primary-600 hover:text-primary-700 underline underline-offset-2">
			{children}
		</Link>
	),
	ul: ({ children }) => <ul className="list-disc list-inside space-y-2 mb-4 text-neutral-600">{children}</ul>,
	ol: ({ children }) => <ol className="list-decimal list-inside space-y-2 mb-4 text-neutral-600">{children}</ol>,
	li: ({ children }) => <li className="leading-relaxed">{children}</li>,
	blockquote: ({ children }) => (
		<blockquote className="border-l-4 border-primary-500 pl-4 py-2 my-4 bg-neutral-50 rounded-r-lg italic text-neutral-700">
			{children}
		</blockquote>
	),
	code: ({ children }) => (
		<code className="bg-neutral-100 text-neutral-800 px-1.5 py-0.5 rounded text-sm font-mono">{children}</code>
	),
	pre: ({ children }) => (
		<pre className="bg-neutral-900 text-neutral-100 p-4 rounded-lg overflow-x-auto mb-4 text-sm">{children}</pre>
	),
	hr: () => <hr className="my-8 border-neutral-200" />,

	// Custom Image component with Next.js optimization
	Image: ({ src, alt, width, height, caption }: { src: string; alt: string; width?: number; height?: number; caption?: string }) => (
		<figure className="my-6">
			<Image
				src={src}
				alt={alt || ""}
				width={width || 800}
				height={height || 450}
				className="rounded-lg border border-neutral-200"
			/>
			{caption && <figcaption className="text-sm text-neutral-500 mt-2 text-center">{caption}</figcaption>}
		</figure>
	),

	// Callout component for tips, warnings, etc.
	Callout: ({ type = "info", children }: { type?: "info" | "warning" | "tip"; children: React.ReactNode }) => {
		const styles = {
			info: "bg-blue-50 border-blue-200 text-blue-800",
			warning: "bg-amber-50 border-amber-200 text-amber-800",
			tip: "bg-green-50 border-green-200 text-green-800",
		};
		return <div className={`p-4 rounded-lg border mb-4 ${styles[type]}`}>{children}</div>;
	},
};
