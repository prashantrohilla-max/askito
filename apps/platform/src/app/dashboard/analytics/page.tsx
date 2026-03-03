"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AskitoLogo } from "@/components/AskitoLogo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
	ChartContainer,
	AreaChart,
	Area,
	XAxis,
	YAxis,
	CartesianGrid,
	Tooltip,
} from "@/components/ui/chart";
import { signOut, useSession } from "@/lib/auth-client";
import {
	Loader2,
	Globe,
	BarChart3,
	FileText,
	TrendingUp,
	TrendingDown,
	MousePointerClick,
	Eye,
	Sparkles,
} from "lucide-react";

interface FunnelData {
	loaded: number;
	shown: number;
	clicked: number;
	converted: number;
}

interface JourneyStage {
	stage: string;
	shown: number;
	clicked: number;
	converted: number;
}

interface TopContent {
	contentId: string;
	title: string;
	url: string;
	shown: number;
	clicked: number;
	converted: number;
}

interface DailyTrend {
	date: string;
	loaded: number;
	shown: number;
	clicked: number;
	converted: number;
}

interface AnalyticsData {
	funnel: FunnelData;
	journeyStages: JourneyStage[];
	topContent: TopContent[];
	dailyTrend: DailyTrend[];
}

interface Widget {
	id: string;
	domain: string;
	name: string | null;
	status: string;
}

export default function AnalyticsPage() {
	const router = useRouter();
	const { data: session, isPending: sessionPending } = useSession();

	const [widget, setWidget] = useState<Widget | null>(null);
	const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
	const [loading, setLoading] = useState(true);
	const [days, setDays] = useState(7);

	useEffect(() => {
		async function init() {
			try {
				const [widgetRes, analyticsRes] = await Promise.all([
					fetch("/api/widgets"),
					fetch(`/api/analytics?days=${days}`),
				]);
				const widgetData = (await widgetRes.json()) as { widget: Widget | null };
				const analyticsData = (await analyticsRes.json()) as AnalyticsData;
				setWidget(widgetData.widget);
				setAnalytics(analyticsData);
			} catch {
				console.error("Failed to load analytics");
			} finally {
				setLoading(false);
			}
		}

		init();
	}, [days]);

	async function handleSignOut() {
		await signOut();
		router.push("/login");
	}

	function formatNumber(n: number): string {
		if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
		if (n >= 1000) return (n / 1000).toFixed(1) + "K";
		return n.toString();
	}

	function calculateRate(numerator: number, denominator: number): string {
		if (denominator === 0) return "0%";
		return ((numerator / denominator) * 100).toFixed(1) + "%";
	}

	function stripUrl(url: string): string {
		try {
			const u = new URL(url);
			return u.hostname + u.pathname.replace(/\/$/, "");
		} catch {
			return url;
		}
	}

	const stageLabels: Record<string, string> = {
		awareness: "Awareness",
		discovery: "Discovery",
		consideration: "Consideration",
		decision: "Decision",
	};

	if (sessionPending || loading) {
		return (
			<div className="min-h-screen flex items-center justify-center">
				<Loader2 className="w-5 h-5 animate-spin text-neutral-400" />
			</div>
		);
	}

	const hasData = analytics && analytics.funnel.loaded > 0;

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
					<Button
						variant="ghost"
						size="sm"
						className="text-neutral-600"
						onClick={() => router.push("/dashboard")}
					>
						<FileText className="w-4 h-4 mr-2" />
						Content
					</Button>
					<Button variant="secondary" size="sm">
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
				<div className="flex items-center justify-between mb-6">
					<h1 className="text-2xl font-bold text-neutral-900">Analytics</h1>
					<div className="flex items-center gap-2">
						{[7, 14, 30].map((d) => (
							<button
								key={d}
								onClick={() => setDays(d)}
								className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
									days === d
										? "bg-neutral-900 text-white"
										: "bg-white border border-neutral-200 text-neutral-600 hover:bg-neutral-50"
								}`}
							>
								{d}d
							</button>
						))}
					</div>
				</div>

				{!hasData ? (
					/* Empty state */
					<div className="bg-white rounded-lg border border-neutral-200 p-12 text-center">
						<div className="w-12 h-12 bg-neutral-100 rounded-full flex items-center justify-center mx-auto mb-4">
							<BarChart3 className="w-6 h-6 text-neutral-400" />
						</div>
						<h2 className="text-lg font-semibold text-neutral-900 mb-2">
							No analytics data yet
						</h2>
						<p className="text-neutral-600 max-w-md mx-auto">
							Analytics will appear here once visitors start interacting with
							your widget on{" "}
							<span className="font-medium">{widget?.domain}</span>.
						</p>
					</div>
				) : (
					<>
						{/* Funnel overview */}
						<div className="grid grid-cols-4 gap-4 mb-6">
							<MetricCard
								label="Page Views"
								value={formatNumber(analytics.funnel.loaded)}
								icon={<Eye className="w-4 h-4" />}
								subtitle="Widget loaded"
							/>
							<MetricCard
								label="Impressions"
								value={formatNumber(analytics.funnel.shown)}
								icon={<Sparkles className="w-4 h-4" />}
								subtitle={calculateRate(analytics.funnel.shown, analytics.funnel.loaded) + " of views"}
								trend={analytics.funnel.shown > 0}
							/>
							<MetricCard
								label="Engagements"
								value={formatNumber(analytics.funnel.clicked)}
								icon={<MousePointerClick className="w-4 h-4" />}
								subtitle={calculateRate(analytics.funnel.clicked, analytics.funnel.shown) + " CTR"}
								trend={analytics.funnel.clicked > 0}
							/>
							<MetricCard
								label="Conversions"
								value={formatNumber(analytics.funnel.converted)}
								icon={<TrendingUp className="w-4 h-4" />}
								subtitle={calculateRate(analytics.funnel.converted, analytics.funnel.clicked) + " conv. rate"}
								trend={analytics.funnel.converted > 0}
								highlight
							/>
						</div>

						{/* Funnel visualization */}
						<Card className="mb-6">
							<CardHeader className="pb-2">
								<CardTitle className="text-sm font-medium text-neutral-700">
									Conversion Funnel
								</CardTitle>
							</CardHeader>
							<CardContent>
								<FunnelChart funnel={analytics.funnel} />
							</CardContent>
						</Card>

						{/* Daily trend chart */}
						{analytics.dailyTrend.length > 1 && (
							<Card className="mb-6">
								<CardHeader className="pb-2">
									<CardTitle className="text-sm font-medium text-neutral-700">
										Daily Trend
									</CardTitle>
								</CardHeader>
								<CardContent>
									<ChartContainer className="h-[250px]">
										<AreaChart
											data={analytics.dailyTrend.map((d) => ({
												...d,
												date: new Date(d.date).toLocaleDateString("en-US", {
													month: "short",
													day: "numeric",
												}),
											}))}
											margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
										>
											<defs>
												<linearGradient id="colorLoaded" x1="0" y1="0" x2="0" y2="1">
													<stop offset="5%" stopColor="#a3a3a3" stopOpacity={0.3} />
													<stop offset="95%" stopColor="#a3a3a3" stopOpacity={0} />
												</linearGradient>
												<linearGradient id="colorShown" x1="0" y1="0" x2="0" y2="1">
													<stop offset="5%" stopColor="#60a5fa" stopOpacity={0.3} />
													<stop offset="95%" stopColor="#60a5fa" stopOpacity={0} />
												</linearGradient>
												<linearGradient id="colorClicked" x1="0" y1="0" x2="0" y2="1">
													<stop offset="5%" stopColor="#a78bfa" stopOpacity={0.3} />
													<stop offset="95%" stopColor="#a78bfa" stopOpacity={0} />
												</linearGradient>
												<linearGradient id="colorConverted" x1="0" y1="0" x2="0" y2="1">
													<stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
													<stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
												</linearGradient>
											</defs>
											<CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
											<XAxis
												dataKey="date"
												tick={{ fontSize: 12, fill: "#737373" }}
												tickLine={false}
												axisLine={false}
											/>
											<YAxis
												tick={{ fontSize: 12, fill: "#737373" }}
												tickLine={false}
												axisLine={false}
												width={40}
											/>
											<Tooltip
												contentStyle={{
													backgroundColor: "white",
													border: "1px solid #e5e5e5",
													borderRadius: "8px",
													fontSize: "12px",
												}}
											/>
											<Area
												type="monotone"
												dataKey="loaded"
												name="Page Views"
												stroke="#a3a3a3"
												fillOpacity={1}
												fill="url(#colorLoaded)"
											/>
											<Area
												type="monotone"
												dataKey="shown"
												name="Impressions"
												stroke="#60a5fa"
												fillOpacity={1}
												fill="url(#colorShown)"
											/>
											<Area
												type="monotone"
												dataKey="clicked"
												name="Engagements"
												stroke="#a78bfa"
												fillOpacity={1}
												fill="url(#colorClicked)"
											/>
											<Area
												type="monotone"
												dataKey="converted"
												name="Conversions"
												stroke="#22c55e"
												fillOpacity={1}
												fill="url(#colorConverted)"
											/>
										</AreaChart>
									</ChartContainer>
								</CardContent>
							</Card>
						)}

						{/* Journey stages */}
						{analytics.journeyStages.length > 0 && (
							<Card className="mb-6">
								<CardHeader className="pb-2">
									<CardTitle className="text-sm font-medium text-neutral-700">
										Performance by Journey Stage
									</CardTitle>
								</CardHeader>
								<CardContent>
									<div className="overflow-x-auto">
										<table className="w-full text-sm">
											<thead>
												<tr className="text-left text-neutral-500 border-b border-neutral-100">
													<th className="pb-2 font-medium">Stage</th>
													<th className="pb-2 font-medium text-right">Impressions</th>
													<th className="pb-2 font-medium text-right">Engagements</th>
													<th className="pb-2 font-medium text-right">Conversions</th>
													<th className="pb-2 font-medium text-right">Conv. Rate</th>
												</tr>
											</thead>
											<tbody>
												{analytics.journeyStages.map((stage) => (
													<tr key={stage.stage} className="border-b border-neutral-50">
														<td className="py-3 font-medium text-neutral-900">
															{stageLabels[stage.stage] || stage.stage}
														</td>
														<td className="py-3 text-right text-neutral-600">
															{formatNumber(stage.shown)}
														</td>
														<td className="py-3 text-right text-neutral-600">
															{formatNumber(stage.clicked)}
														</td>
														<td className="py-3 text-right text-neutral-600">
															{formatNumber(stage.converted)}
														</td>
														<td className="py-3 text-right">
															<span className={stage.converted > 0 ? "text-green-600 font-medium" : "text-neutral-400"}>
																{calculateRate(stage.converted, stage.clicked)}
															</span>
														</td>
													</tr>
												))}
											</tbody>
										</table>
									</div>
								</CardContent>
							</Card>
						)}

						{/* Top content */}
						{analytics.topContent.length > 0 && (
							<Card>
								<CardHeader className="pb-2">
									<CardTitle className="text-sm font-medium text-neutral-700">
										Top Performing Content
									</CardTitle>
								</CardHeader>
								<CardContent>
									<div className="space-y-3">
										{analytics.topContent.map((content) => (
											<div
												key={content.contentId}
												className="flex items-center justify-between py-2 border-b border-neutral-50 last:border-0"
											>
												<div className="min-w-0 flex-1 mr-4">
													<p className="font-medium text-neutral-900 truncate">
														{content.title}
													</p>
													<p className="text-sm text-neutral-500 truncate">
														{stripUrl(content.url)}
													</p>
												</div>
												<div className="flex items-center gap-6 text-sm shrink-0">
													<div className="text-right">
														<p className="text-neutral-400 text-xs">Impressions</p>
														<p className="text-neutral-700">{formatNumber(content.shown)}</p>
													</div>
													<div className="text-right">
														<p className="text-neutral-400 text-xs">Engagements</p>
														<p className="text-neutral-700">{formatNumber(content.clicked)}</p>
													</div>
													<div className="text-right">
														<p className="text-neutral-400 text-xs">Conversions</p>
														<p className={content.converted > 0 ? "text-green-600 font-medium" : "text-neutral-700"}>
															{formatNumber(content.converted)}
														</p>
													</div>
												</div>
											</div>
										))}
									</div>
								</CardContent>
							</Card>
						)}
					</>
				)}
			</main>
		</div>
	);
}

function MetricCard({
	label,
	value,
	icon,
	subtitle,
	trend,
	highlight,
}: {
	label: string;
	value: string;
	icon: React.ReactNode;
	subtitle: string;
	trend?: boolean;
	highlight?: boolean;
}) {
	return (
		<Card className={`py-4 ${highlight ? "bg-green-50 border-green-200" : ""}`}>
			<CardContent className="py-0">
				<div className="flex items-center gap-2 text-neutral-500 mb-2">
					{icon}
					<span className="text-sm">{label}</span>
				</div>
				<p
					className={`text-2xl font-bold ${
						highlight ? "text-green-700" : "text-neutral-900"
					}`}
				>
					{value}
				</p>
				<p className="text-sm text-neutral-500 mt-1 flex items-center gap-1">
					{trend && <TrendingUp className="w-3 h-3 text-green-500" />}
					{subtitle}
				</p>
			</CardContent>
		</Card>
	);
}

function FunnelChart({ funnel }: { funnel: FunnelData }) {
	const max = Math.max(funnel.loaded, 1);
	const stages = [
		{ label: "Page Views", value: funnel.loaded, color: "bg-neutral-300" },
		{ label: "Impressions", value: funnel.shown, color: "bg-blue-400" },
		{ label: "Engagements", value: funnel.clicked, color: "bg-purple-400" },
		{ label: "Conversions", value: funnel.converted, color: "bg-green-500" },
	];

	return (
		<div className="space-y-3">
			{stages.map((stage, i) => {
				const width = Math.max(5, (stage.value / max) * 100);
				const prevValue = i > 0 ? stages[i - 1].value : stage.value;
				const dropoff = prevValue > 0 ? ((prevValue - stage.value) / prevValue * 100).toFixed(0) : 0;

				return (
					<div key={stage.label} className="flex items-center gap-4">
						<div className="w-24 text-sm text-neutral-600 shrink-0">
							{stage.label}
						</div>
						<div className="flex-1 h-8 bg-neutral-100 rounded-md overflow-hidden">
							<div
								className={`h-full ${stage.color} rounded-md transition-all duration-500`}
								style={{ width: `${width}%` }}
							/>
						</div>
						<div className="w-16 text-right text-sm font-medium text-neutral-700 shrink-0">
							{stage.value.toLocaleString()}
						</div>
						{i > 0 && (
							<div className="w-16 text-right text-xs text-neutral-400 shrink-0">
								{dropoff !== "0" && (
									<span className="flex items-center justify-end gap-1">
										<TrendingDown className="w-3 h-3" />
										{dropoff}%
									</span>
								)}
							</div>
						)}
					</div>
				);
			})}
		</div>
	);
}
