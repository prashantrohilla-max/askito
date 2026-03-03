import fs from "fs";
import path from "path";
import matter from "gray-matter";

const BLOG_DIR = path.join(process.cwd(), "content/blog");
const IMAGES_DIR = path.join(process.cwd(), "content/images/blog");
const R2_CDN_URL = "https://askito-website-content.askito.ai";

// Check if a hero image exists for a post (convention: content/images/blog/{slug}/hero.*)
function getHeroImage(slug: string): string | undefined {
	const imageDir = path.join(IMAGES_DIR, slug);
	if (!fs.existsSync(imageDir)) return undefined;

	const extensions = [".jpg", ".jpeg", ".png", ".webp", ".gif"];
	for (const ext of extensions) {
		if (fs.existsSync(path.join(imageDir, `hero${ext}`))) {
			return `${R2_CDN_URL}/blog/${slug}/hero${ext}`;
		}
	}
	return undefined;
}

export interface BlogPost {
	slug: string;
	title: string;
	date: string;
	description: string;
	image?: string;
	author?: string;
	tags?: string[];
	content: string;
}

export interface BlogPostMeta {
	slug: string;
	title: string;
	date: string;
	description: string;
	image?: string;
	author?: string;
	tags?: string[];
}

export function getAllPosts(): BlogPostMeta[] {
	if (!fs.existsSync(BLOG_DIR)) {
		return [];
	}

	const files = fs.readdirSync(BLOG_DIR).filter((file) => file.endsWith(".mdx"));

	const posts = files
		.map((file) => {
			const slug = file.replace(/\.mdx$/, "");
			const filePath = path.join(BLOG_DIR, file);
			const fileContents = fs.readFileSync(filePath, "utf8");
			const { data } = matter(fileContents);

			return {
				slug,
				title: data.title || slug,
				date: data.date || "",
				description: data.description || "",
				image: data.image || getHeroImage(slug),
				author: data.author,
				tags: data.tags,
			};
		})
		.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

	return posts;
}

export function getPostBySlug(slug: string): BlogPost | null {
	const filePath = path.join(BLOG_DIR, `${slug}.mdx`);

	if (!fs.existsSync(filePath)) {
		return null;
	}

	const fileContents = fs.readFileSync(filePath, "utf8");
	const { data, content } = matter(fileContents);

	return {
		slug,
		title: data.title || slug,
		date: data.date || "",
		description: data.description || "",
		image: data.image || getHeroImage(slug),
		author: data.author,
		tags: data.tags,
		content,
	};
}

export function getAllSlugs(): string[] {
	if (!fs.existsSync(BLOG_DIR)) {
		return [];
	}

	return fs
		.readdirSync(BLOG_DIR)
		.filter((file) => file.endsWith(".mdx"))
		.map((file) => file.replace(/\.mdx$/, ""));
}
