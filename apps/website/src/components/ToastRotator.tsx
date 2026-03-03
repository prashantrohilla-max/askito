"use client";

import { useState, useEffect, useRef, ReactNode } from "react";

interface Toast {
	label: string;
	content: string;
	bg: string;
	border: string;
	iconBg: string;
	textColor: string;
	icon: ReactNode;
	hasButton?: boolean;
}

interface ToastRotatorProps {
	toasts: Toast[];
	variant?: "compact" | "full";
	className?: string;
}

export function ToastRotator({ toasts, variant = "compact", className = "" }: ToastRotatorProps) {
	const [activeToast, setActiveToast] = useState(0);
	const [isPaused, setIsPaused] = useState(false);
	const [isVisible, setIsVisible] = useState(true);
	const containerRef = useRef<HTMLDivElement>(null);

	// Intersection Observer to pause when off-screen
	useEffect(() => {
		const observer = new IntersectionObserver(
			([entry]) => {
				setIsVisible(entry.isIntersecting);
			},
			{ threshold: 0.1 }
		);

		if (containerRef.current) {
			observer.observe(containerRef.current);
		}

		return () => observer.disconnect();
	}, []);

	// Auto-rotate toasts
	useEffect(() => {
		if (isPaused || !isVisible) return;

		const interval = setInterval(() => {
			setActiveToast((prev) => (prev + 1) % toasts.length);
		}, 4000);

		return () => clearInterval(interval);
	}, [toasts.length, isPaused, isVisible]);

	if (variant === "compact") {
		return (
			<div
				ref={containerRef}
				className={`relative h-24 ${className}`}
				onMouseEnter={() => setIsPaused(true)}
				onMouseLeave={() => setIsPaused(false)}
			>
				{toasts.map((toast, index) => (
					<div
						key={index}
						className={`${toast.bg} ${toast.border} border rounded-xl p-3 shadow-sm transition-all duration-500 absolute inset-x-0 ${
							activeToast === index
								? "opacity-100 translate-y-0"
								: "opacity-0 translate-y-4 pointer-events-none"
						}`}
					>
						<div className="flex items-center gap-2 mb-1">
							<div className={`w-5 h-5 ${toast.iconBg} rounded flex items-center justify-center`}>
								{toast.icon}
							</div>
							<span className={`text-xs font-semibold ${toast.textColor}`}>{toast.label}</span>
						</div>
						<p className="text-xs text-neutral-600 line-clamp-2">{toast.content}</p>
						{toast.hasButton && (
							<button className="mt-2 px-3 py-1.5 bg-primary-600 hover:bg-primary-700 text-white text-xs font-medium rounded-lg transition-colors">
								Get a Demo
							</button>
						)}
					</div>
				))}

				{/* Progress Indicators */}
				<div className="absolute -bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5">
					{toasts.map((_, index) => (
						<button
							key={index}
							onClick={() => setActiveToast(index)}
							className={`h-1.5 rounded-full transition-all duration-300 ${
								activeToast === index
									? "w-6 bg-primary-500"
									: "w-1.5 bg-neutral-300 hover:bg-neutral-400"
							}`}
							aria-label={`Go to slide ${index + 1}`}
						/>
					))}
				</div>
			</div>
		);
	}

	return (
		<div
			ref={containerRef}
			className={`absolute bottom-4 left-4 right-4 ${className}`}
			onMouseEnter={() => setIsPaused(true)}
			onMouseLeave={() => setIsPaused(false)}
		>
			{toasts.map((toast, index) => (
				<div
					key={index}
					className={`${toast.bg} ${toast.border} border rounded-xl p-4 shadow-md transition-all duration-500 ${
						activeToast === index
							? "opacity-100 translate-y-0"
							: "opacity-0 translate-y-4 pointer-events-none absolute inset-x-4 bottom-0"
					}`}
				>
					<div className="flex items-center gap-2.5 mb-2">
						<div className={`w-6 h-6 ${toast.iconBg} rounded-md flex items-center justify-center`}>
							{toast.icon}
						</div>
						<span className={`text-sm font-semibold ${toast.textColor}`}>{toast.label}</span>
					</div>
					<p className="text-sm text-neutral-600">{toast.content}</p>
					{toast.hasButton && (
						<button className="mt-3 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium rounded-lg transition-colors">
							Get a Demo
						</button>
					)}
				</div>
			))}

			{/* Progress Indicators */}
			<div className="flex justify-center gap-1.5 mt-3">
				{toasts.map((_, index) => (
					<button
						key={index}
						onClick={() => setActiveToast(index)}
						className={`h-1.5 rounded-full transition-all duration-300 ${
							activeToast === index
								? "w-6 bg-primary-500"
								: "w-1.5 bg-neutral-300 hover:bg-neutral-400"
						}`}
						aria-label={`Go to slide ${index + 1}`}
					/>
				))}
			</div>
		</div>
	);
}

// Pre-defined toast data for reuse
export const defaultToasts: Toast[] = [
	{
		label: "TL;DR",
		content: "This article covers 3 key strategies for improving content ROI. Focused on B2B content...",
		bg: "bg-primary-50",
		border: "border-primary-200",
		iconBg: "bg-primary-600",
		textColor: "text-primary-600",
		icon: (
			<svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
				<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
			</svg>
		),
	},
	{
		label: "FAQ",
		content: "How long does implementation take? Most teams are live in under 5 minutes.",
		bg: "bg-primary-50",
		border: "border-primary-200",
		iconBg: "bg-primary-600",
		textColor: "text-primary-600",
		icon: (
			<svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
				<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01" />
			</svg>
		),
	},
	{
		label: "Ready to see it in action?",
		content: "Find out if it's the right solution for you.",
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
