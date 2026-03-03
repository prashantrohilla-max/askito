"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { AskitoLogo } from "@/components/AskitoLogo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Pagination } from "@/components/ui/pagination";
import { signOut, useSession } from "@/lib/auth-client";
import {
	Loader2,
	ChevronRight,
	X,
	Globe,
	Eye,
	EyeOff,
	ExternalLink,
	RefreshCw,
	FileText,
	BarChart3,
	Pencil,
} from "lucide-react";
import { sanitizeHtml } from "@/lib/sanitize";

interface ContentResult {
	meta?: {
		id: string;
		content_type: string;
		overall_stage: string;
		primary_goal: string;
		brand_voice: string;
	};
	summary?: {
		id: string;
		content: string;
	};
	questions?: Array<{
		id: string;
		position: number;
		stage: string;
		question: string;
		answer: string;
		cta: {
			id: string;
			headline: string;
			sub_headline: string;
			button_text: string;
			link: string;
		};
	}>;
}

interface ContentItem {
	id: string;
	url: string;
	title: string;
	status: string;
	wordCount: number | null;
	result: ContentResult | null;
	detectedAt: string;
	processedAt: string | null;
	publishedAt: string | null;
}

interface Widget {
	id: string;
	domain: string;
	name: string | null;
	status: string;
}

type TabValue = "processed" | "live" | "all";

export default function DashboardPage() {
	const router = useRouter();
	const { data: session, isPending: sessionPending } = useSession();

	const [widget, setWidget] = useState<Widget | null>(null);
	const [contentList, setContentList] = useState<ContentItem[]>([]);
	const [counts, setCounts] = useState({ needsReview: 0, live: 0, all: 0 });
	const [loading, setLoading] = useState(true);
	const [activeTab, setActiveTab] = useState<TabValue>("processed");
	const [expandedId, setExpandedId] = useState<string | null>(null);
	const [actionLoading, setActionLoading] = useState<string | null>(null);
	const [editingId, setEditingId] = useState<string | null>(null);
	const [editResult, setEditResult] = useState<ContentResult | null>(null);
	const [saveLoading, setSaveLoading] = useState(false);
	const [page, setPage] = useState(1);
	const [pagination, setPagination] = useState({
		totalPages: 0,
		hasNext: false,
		hasPrev: false,
		total: 0,
	});

	const fetchContent = useCallback(async (status: TabValue, pageNum: number = 1) => {
		try {
			const response = await fetch(`/api/content?status=${status}&page=${pageNum}&limit=8`);
			const data = (await response.json()) as {
				content: ContentItem[];
				counts: { needsReview: number; live: number; all: number };
				pagination: {
					page: number;
					limit: number;
					total: number;
					totalPages: number;
					hasNext: boolean;
					hasPrev: boolean;
				};
			};
			setContentList(data.content);
			setCounts(data.counts);
			setPagination(data.pagination);
			setPage(pageNum);
		} catch {
			console.error("Failed to fetch content");
		}
	}, []);

	useEffect(() => {
		async function init() {
			try {
				const widgetRes = await fetch("/api/widgets");
				const widgetData = (await widgetRes.json()) as { widget: Widget | null };
				setWidget(widgetData.widget);

				await fetchContent("processed");
			} catch {
				console.error("Failed to initialize dashboard");
			} finally {
				setLoading(false);
			}
		}

		init();
	}, [fetchContent]);

	async function handleTabChange(value: string) {
		const tab = value as TabValue;
		setActiveTab(tab);
		setPage(1);
		setExpandedId(null);
		setLoading(true);
		await fetchContent(tab, 1);
		setLoading(false);
	}

	async function handlePageChange(newPage: number) {
		setExpandedId(null);
		setLoading(true);
		await fetchContent(activeTab, newPage);
		setLoading(false);
		window.scrollTo({ top: 0, behavior: "smooth" });
	}

	async function handleAction(contentId: string, action: "publish" | "unpublish" | "ignore" | "regenerate") {
		setActionLoading(contentId);
		try {
			const response = await fetch(`/api/content/${contentId}/${action}`, {
				method: "POST",
			});

			if (response.ok) {
				setExpandedId(null);
				await fetchContent(activeTab);
			}
		} catch {
			console.error(`Failed to ${action} content`);
		} finally {
			setActionLoading(null);
		}
	}

	async function handleSignOut() {
		await signOut();
		router.push("/login");
	}

	function startEditing(item: ContentItem) {
		if (!item.result) return;
		setEditingId(item.id);
		setEditResult(JSON.parse(JSON.stringify(item.result)));
	}

	function cancelEditing() {
		setEditingId(null);
		setEditResult(null);
	}

	async function saveEdit(contentId: string) {
		if (!editResult) return;
		setSaveLoading(true);
		try {
			const response = await fetch(`/api/content/${contentId}`, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ result: editResult }),
			});
			if (response.ok) {
				setContentList((prev) =>
					prev.map((item) =>
						item.id === contentId ? { ...item, result: editResult } : item
					)
				);
				setEditingId(null);
				setEditResult(null);
			}
		} catch {
			console.error("Failed to save content");
		} finally {
			setSaveLoading(false);
		}
	}

	function updateSummary(value: string) {
		if (!editResult?.summary) return;
		setEditResult({
			...editResult,
			summary: { ...editResult.summary, content: value },
		});
	}

	function updateQuestion(index: number, field: "question" | "answer", value: string) {
		if (!editResult?.questions) return;
		const questions = [...editResult.questions];
		questions[index] = { ...questions[index], [field]: value };
		setEditResult({ ...editResult, questions });
	}

	function updateCta(qIndex: number, field: string, value: string) {
		if (!editResult?.questions) return;
		const questions = [...editResult.questions];
		questions[qIndex] = {
			...questions[qIndex],
			cta: { ...questions[qIndex].cta, [field]: value },
		};
		setEditResult({ ...editResult, questions });
	}

	function timeAgo(dateStr: string): string {
		const now = new Date();
		const date = new Date(dateStr);
		const diffMs = now.getTime() - date.getTime();
		const diffMin = Math.floor(diffMs / 60000);
		const diffHr = Math.floor(diffMin / 60);
		const diffDay = Math.floor(diffHr / 24);

		if (diffMin < 1) return "just now";
		if (diffMin < 60) return `${diffMin}m ago`;
		if (diffHr < 24) return `${diffHr}h ago`;
		if (diffDay < 30) return `${diffDay}d ago`;
		return date.toLocaleDateString();
	}

	function stripUrl(url: string): string {
		try {
			const u = new URL(url);
			return u.hostname + u.pathname.replace(/\/$/, "");
		} catch {
			return url;
		}
	}

	if (sessionPending || loading) {
		return (
			<div className="min-h-screen flex items-center justify-center">
				<Loader2 className="w-5 h-5 animate-spin text-neutral-400" />
			</div>
		);
	}

	const hasAnyContent = counts.all > 0;

	return (
		<div className="min-h-screen bg-neutral-50">
			{/* Header */}
			<header className="bg-white border-b border-neutral-200">
				<div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
					<AskitoLogo />
					<div className="flex items-center gap-4">
						<span className="text-sm text-neutral-600">
							{session?.user?.email}
						</span>
						<Button variant="outline" size="sm" onClick={handleSignOut}>
							Sign out
						</Button>
					</div>
				</div>
			</header>

			<main className="max-w-5xl mx-auto px-6 py-8">
				{/* Navigation */}
				<div className="flex items-center gap-4 mb-6">
					<Button variant="secondary" size="sm">
						<FileText className="w-4 h-4 mr-2" />
						Content
					</Button>
					<Button
						variant="ghost"
						size="sm"
						className="text-neutral-600"
						onClick={() => router.push("/dashboard/analytics")}
					>
						<BarChart3 className="w-4 h-4 mr-2" />
						Analytics
					</Button>
					<div className="flex-1" />
					{widget && (
						<div className="flex items-center gap-2 text-sm text-neutral-500">
							<Globe className="w-4 h-4" />
							{widget.domain}
						</div>
					)}
				</div>

				{/* Page header */}
				<div className="mb-6">
					<h1 className="text-2xl font-bold text-neutral-900">Content</h1>
				</div>

				{!hasAnyContent ? (
					/* Empty state */
					<div className="bg-white rounded-lg border border-neutral-200 p-12 text-center">
						<div className="w-12 h-12 bg-neutral-100 rounded-full flex items-center justify-center mx-auto mb-4">
							<Globe className="w-6 h-6 text-neutral-400" />
						</div>
						<h2 className="text-lg font-semibold text-neutral-900 mb-2">
							Waiting for your first page
						</h2>
						<p className="text-neutral-600 max-w-md mx-auto mb-4">
							Content will appear here as visitors browse{" "}
							<span className="font-medium">{widget?.domain}</span>. Each page
							is automatically detected and processed by AI.
						</p>
						<p className="text-sm text-neutral-400">
							Make sure your{" "}
							<a
								href="/onboarding/install"
								className="text-neutral-600 underline hover:text-neutral-900"
							>
								widget is installed
							</a>{" "}
							and your site has traffic.
						</p>
					</div>
				) : (
					/* Content inbox */
					<>
						<Tabs value={activeTab} onValueChange={handleTabChange}>
							<TabsList className="mb-4">
								<TabsTrigger value="processed">
									Needs Review
									{counts.needsReview > 0 && (
										<Badge variant="secondary" className="ml-2 text-xs">
											{counts.needsReview}
										</Badge>
									)}
								</TabsTrigger>
								<TabsTrigger value="live">
									Live
									{counts.live > 0 && (
										<Badge variant="secondary" className="ml-2 text-xs">
											{counts.live}
										</Badge>
									)}
								</TabsTrigger>
								<TabsTrigger value="all">All</TabsTrigger>
							</TabsList>
						</Tabs>

						{contentList.length === 0 ? (
							<div className="bg-white rounded-lg border border-neutral-200 p-8 text-center">
								<p className="text-neutral-500">
									{activeTab === "processed" && "No content needs review right now."}
									{activeTab === "live" && "No content is live yet."}
									{activeTab === "all" && "No content found."}
								</p>
							</div>
						) : (
							<>
								<div className="bg-white rounded-lg border border-neutral-200 divide-y divide-neutral-200">
									{contentList.map((item) => (
									<div key={item.id}>
										{/* Collapsed row */}
										{expandedId !== item.id && (
											<div
												className="flex items-center justify-between px-4 py-3 hover:bg-neutral-50 cursor-pointer"
												onClick={() => setExpandedId(item.id)}
											>
												<div className="min-w-0 flex-1">
													<div className="flex items-center gap-2 mb-1">
														<span className="font-medium text-neutral-900 truncate">
															{item.title}
														</span>
														{activeTab === "all" && (
															<Badge
																variant="outline"
																className="text-xs shrink-0"
															>
																{item.status}
															</Badge>
														)}
													</div>
													<div className="flex items-center gap-2 text-sm text-neutral-500">
														<span className="truncate">{stripUrl(item.url)}</span>
														<span>&middot;</span>
														<span className="shrink-0">{timeAgo(item.detectedAt)}</span>
														{item.wordCount && (
															<>
																<span>&middot;</span>
																<span className="shrink-0">
																	{item.wordCount.toLocaleString()} words
																</span>
															</>
														)}
													</div>
												</div>
												<ChevronRight className="w-4 h-4 text-neutral-400 shrink-0 ml-4" />
											</div>
										)}

										{/* Expanded review view */}
										{expandedId === item.id && (
											<div className="px-4 py-4">
												{/* Header */}
												<div className="flex items-start justify-between mb-4">
													<div>
														<h3 className="font-semibold text-neutral-900 text-lg">
															{item.title}
														</h3>
														<div className="flex items-center gap-2 text-sm text-neutral-500 mt-1">
															<a
																href={item.url}
																target="_blank"
																rel="noopener noreferrer"
																className="hover:text-neutral-700 flex items-center gap-1"
															>
																{stripUrl(item.url)}
																<ExternalLink className="w-3 h-3" />
															</a>
															{item.wordCount && (
																<>
																	<span>&middot;</span>
																	<span>{item.wordCount.toLocaleString()} words</span>
																</>
															)}
														</div>
													</div>
													<div className="flex items-center gap-1">
													{item.result && (item.status === "processed" || item.status === "live") && editingId !== item.id && (
														<button
															onClick={() => startEditing(item)}
															className="text-neutral-400 hover:text-neutral-600 p-1"
															title="Edit content"
														>
															<Pencil className="w-4 h-4" />
														</button>
													)}
													<button
														onClick={() => { setExpandedId(null); cancelEditing(); }}
														className="text-neutral-400 hover:text-neutral-600 p-1"
													>
														<X className="w-5 h-5" />
													</button>
												</div>
												</div>

												{editingId === item.id && editResult ? (
													<>
														{/* Editable Summary */}
														{editResult.summary && (
															<div className="mb-4">
																<h4 className="text-sm font-medium text-neutral-700 mb-2">
																	Summary
																</h4>
																<textarea
																	className="w-full bg-white border border-neutral-300 rounded-lg p-4 text-sm text-neutral-700 min-h-[100px] focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
																	value={editResult.summary.content}
																	onChange={(e) => updateSummary(e.target.value)}
																/>
															</div>
														)}

														{/* Editable Questions */}
														{editResult.questions && editResult.questions.length > 0 && (
															<div className="mb-4">
																<h4 className="text-sm font-medium text-neutral-700 mb-2">
																	Questions &amp; Answers ({editResult.questions.length})
																</h4>
																<div className="space-y-3">
																	{editResult.questions.map((q, qi) => (
																		<div
																			key={q.id}
																			className="bg-neutral-50 rounded-lg p-4 space-y-3"
																		>
																			<div>
																				<label className="text-xs font-medium text-neutral-500 mb-1 block">Question</label>
																				<input
																					type="text"
																					className="w-full bg-white border border-neutral-300 rounded px-3 py-2 text-sm font-medium text-neutral-900 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
																					value={q.question}
																					onChange={(e) => updateQuestion(qi, "question", e.target.value)}
																				/>
																			</div>
																			<div>
																				<label className="text-xs font-medium text-neutral-500 mb-1 block">Answer</label>
																				<textarea
																					className="w-full bg-white border border-neutral-300 rounded px-3 py-2 text-sm text-neutral-600 min-h-[80px] focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
																					value={q.answer}
																					onChange={(e) => updateQuestion(qi, "answer", e.target.value)}
																				/>
																			</div>
																			{q.cta && (
																				<div className="border-t border-neutral-200 pt-3 mt-2">
																					<label className="text-xs font-medium text-neutral-500 mb-2 block">CTA</label>
																					<div className="grid grid-cols-2 gap-2">
																						<input
																							type="text"
																							placeholder="Headline"
																							className="bg-white border border-neutral-300 rounded px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
																							value={q.cta.headline}
																							onChange={(e) => updateCta(qi, "headline", e.target.value)}
																						/>
																						<input
																							type="text"
																							placeholder="Sub-headline"
																							className="bg-white border border-neutral-300 rounded px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
																							value={q.cta.sub_headline}
																							onChange={(e) => updateCta(qi, "sub_headline", e.target.value)}
																						/>
																						<input
																							type="text"
																							placeholder="Button text"
																							className="bg-white border border-neutral-300 rounded px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
																							value={q.cta.button_text}
																							onChange={(e) => updateCta(qi, "button_text", e.target.value)}
																						/>
																						<input
																							type="text"
																							placeholder="Link URL"
																							className="bg-white border border-neutral-300 rounded px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
																							value={q.cta.link}
																							onChange={(e) => updateCta(qi, "link", e.target.value)}
																						/>
																					</div>
																				</div>
																			)}
																		</div>
																	))}
																</div>
															</div>
														)}

														{/* Save / Cancel */}
														<div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-100 mb-2">
															<Button
																variant="outline"
																size="sm"
																onClick={cancelEditing}
																disabled={saveLoading}
															>
																Cancel
															</Button>
															<Button
																size="sm"
																onClick={() => saveEdit(item.id)}
																disabled={saveLoading}
															>
																{saveLoading ? (
																	<Loader2 className="w-4 h-4 mr-1 animate-spin" />
																) : null}
																Save Changes
															</Button>
														</div>
													</>
												) : item.result ? (
													<>
														{/* Summary */}
														{item.result.summary && (
															<div className="mb-4">
																<h4 className="text-sm font-medium text-neutral-700 mb-2">
																	Summary
																</h4>
																<div
																	className="bg-neutral-50 rounded-lg p-4 text-sm text-neutral-700 prose prose-sm max-w-none"
																	dangerouslySetInnerHTML={{
																		__html: sanitizeHtml(item.result.summary.content),
																	}}
																/>
															</div>
														)}

														{/* Questions */}
														{item.result.questions && item.result.questions.length > 0 && (
															<div className="mb-4">
																<h4 className="text-sm font-medium text-neutral-700 mb-2">
																	Questions &amp; Answers ({item.result.questions.length})
																</h4>
																<div className="space-y-3">
																	{item.result.questions.map((q) => (
																		<div
																			key={q.id}
																			className="bg-neutral-50 rounded-lg p-4"
																		>
																			<p className="font-medium text-sm text-neutral-900 mb-2">
																				{q.question}
																			</p>
																			<div
																				className="text-sm text-neutral-600 prose prose-sm max-w-none mb-3"
																				dangerouslySetInnerHTML={{ __html: sanitizeHtml(q.answer) }}
																			/>
																			{q.cta && (
																				<div className="border-t border-neutral-200 pt-2 mt-2">
																					<p className="text-xs text-neutral-500">
																						CTA: <span className="font-medium text-neutral-700">{q.cta.headline}</span>
																					</p>
																					<p className="text-xs text-neutral-400">
																						{q.cta.button_text} &rarr; {q.cta.link}
																					</p>
																				</div>
																			)}
																		</div>
																	))}
																</div>
															</div>
														)}
													</>
												) : (
													<div className="bg-neutral-50 rounded-lg p-4 text-sm text-neutral-500 mb-4">
														No AI results available for this content.
													</div>
												)}

												{/* Actions */}
												{editingId !== item.id && (
												<div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-100">
													{item.status === "processed" && (
														<>
															<Button
																variant="outline"
																size="sm"
																disabled={actionLoading === item.id}
																onClick={() => handleAction(item.id, "regenerate")}
															>
																<RefreshCw className="w-4 h-4 mr-1" />
																Regenerate
															</Button>
															<Button
																variant="outline"
																size="sm"
																disabled={actionLoading === item.id}
																onClick={() => handleAction(item.id, "ignore")}
															>
																<EyeOff className="w-4 h-4 mr-1" />
																Ignore
															</Button>
															<Button
																size="sm"
																disabled={actionLoading === item.id}
																onClick={() => handleAction(item.id, "publish")}
															>
																{actionLoading === item.id ? (
																	<Loader2 className="w-4 h-4 mr-1 animate-spin" />
																) : (
																	<Eye className="w-4 h-4 mr-1" />
																)}
																Publish
															</Button>
														</>
													)}
													{item.status === "live" && (
														<>
															<Button
																variant="outline"
																size="sm"
																disabled={actionLoading === item.id}
																onClick={() => handleAction(item.id, "regenerate")}
															>
																<RefreshCw className="w-4 h-4 mr-1" />
																Regenerate
															</Button>
															<Button
																variant="outline"
																size="sm"
																disabled={actionLoading === item.id}
																onClick={() => handleAction(item.id, "unpublish")}
															>
																{actionLoading === item.id ? (
																	<Loader2 className="w-4 h-4 mr-1 animate-spin" />
																) : (
																	<EyeOff className="w-4 h-4 mr-1" />
																)}
																Unpublish
															</Button>
														</>
													)}
												</div>
												)}
											</div>
										)}
									</div>
								))}
								</div>

								{pagination.totalPages > 1 && (
									<div className="mt-4 flex justify-center">
										<Pagination
											currentPage={page}
											totalPages={pagination.totalPages}
											hasNext={pagination.hasNext}
											hasPrev={pagination.hasPrev}
											onPageChange={handlePageChange}
										/>
									</div>
								)}
							</>
						)}
					</>
				)}
			</main>
		</div>
	);
}
