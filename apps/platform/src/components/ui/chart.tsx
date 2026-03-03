"use client";

import * as React from "react";
import {
	BarChart,
	Bar,
	XAxis,
	YAxis,
	CartesianGrid,
	Tooltip,
	ResponsiveContainer,
	AreaChart,
	Area,
} from "recharts";

import { cn } from "@/lib/utils";

// Chart container
interface ChartContainerProps extends React.HTMLAttributes<HTMLDivElement> {
	children: React.ReactNode;
}

function ChartContainer({ className, children, ...props }: ChartContainerProps) {
	return (
		<div className={cn("w-full h-[300px]", className)} {...props}>
			<ResponsiveContainer width="100%" height="100%">
				{children as React.ReactElement}
			</ResponsiveContainer>
		</div>
	);
}

// Custom tooltip
interface ChartTooltipProps {
	active?: boolean;
	payload?: Array<{ name: string; value: number; color: string }>;
	label?: string;
	labelFormatter?: (label: string) => string;
	valueFormatter?: (value: number) => string;
}

function ChartTooltip({
	active,
	payload,
	label,
	labelFormatter,
	valueFormatter,
}: ChartTooltipProps) {
	if (!active || !payload?.length) return null;

	return (
		<div className="rounded-lg border bg-white p-3 shadow-md">
			<p className="text-sm font-medium text-neutral-900 mb-2">
				{labelFormatter ? labelFormatter(label || "") : label}
			</p>
			<div className="space-y-1">
				{payload.map((entry, index) => (
					<div key={index} className="flex items-center gap-2 text-sm">
						<div
							className="w-2 h-2 rounded-full"
							style={{ backgroundColor: entry.color }}
						/>
						<span className="text-neutral-600">{entry.name}:</span>
						<span className="font-medium text-neutral-900">
							{valueFormatter ? valueFormatter(entry.value) : entry.value}
						</span>
					</div>
				))}
			</div>
		</div>
	);
}

export {
	ChartContainer,
	ChartTooltip,
	BarChart,
	Bar,
	XAxis,
	YAxis,
	CartesianGrid,
	Tooltip,
	AreaChart,
	Area,
};
