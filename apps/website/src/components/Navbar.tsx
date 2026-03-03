"use client";

import Link from "next/link";
import { useState, useRef, useEffect } from "react";
import { AskitoLogo } from "@/components/AskitoLogo";

type ActiveSection = "features" | "use-cases" | "resources" | null;

interface NavbarProps {
	activeSection?: ActiveSection;
	activeFeature?: "tldr" | "smart-faqs" | "contextual-ctas" | "intent-data";
	activeUseCase?: "for-blogs" | "for-case-studies";
}

interface DropdownProps {
	label: string;
	isActive: boolean;
	children: React.ReactNode;
}

function Dropdown({ label, isActive, children }: DropdownProps) {
	const [isOpen, setIsOpen] = useState(false);
	const dropdownRef = useRef<HTMLDivElement>(null);

	// Close on click outside
	useEffect(() => {
		function handleClickOutside(event: MouseEvent) {
			if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
				setIsOpen(false);
			}
		}
		document.addEventListener("mousedown", handleClickOutside);
		return () => document.removeEventListener("mousedown", handleClickOutside);
	}, []);

	// Close on Escape
	useEffect(() => {
		function handleEscape(event: KeyboardEvent) {
			if (event.key === "Escape") setIsOpen(false);
		}
		document.addEventListener("keydown", handleEscape);
		return () => document.removeEventListener("keydown", handleEscape);
	}, []);

	return (
		<div ref={dropdownRef} className="relative">
			<button
				onClick={() => setIsOpen(!isOpen)}
				aria-expanded={isOpen}
				aria-haspopup="true"
				className={`flex items-center gap-1 text-sm py-2 transition-colors ${
					isActive ? "text-primary-600 font-medium" : "text-neutral-600 hover:text-neutral-900"
				}`}
			>
				{label}
				<svg
					className={`w-4 h-4 transition-transform ${isOpen ? "rotate-180" : ""}`}
					fill="none"
					viewBox="0 0 24 24"
					stroke="currentColor"
				>
					<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
				</svg>
			</button>
			<div
				className={`absolute top-full left-0 pt-2 transition-all duration-200 ${
					isOpen ? "opacity-100 visible" : "opacity-0 invisible"
				}`}
			>
				<div
					className="bg-white border border-neutral-200 rounded-lg shadow-lg py-2 min-w-[180px]"
					role="menu"
					onClick={() => setIsOpen(false)}
				>
					{children}
				</div>
			</div>
		</div>
	);
}

export function Navbar({ activeSection, activeFeature, activeUseCase }: NavbarProps) {
	const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
	const isFeatureActive = activeSection === "features";
	const isUseCaseActive = activeSection === "use-cases";
	const isResourcesActive = activeSection === "resources";

	// Prevent body scroll when mobile menu is open
	useEffect(() => {
		if (mobileMenuOpen) {
			document.body.style.overflow = "hidden";
		} else {
			document.body.style.overflow = "";
		}
		return () => {
			document.body.style.overflow = "";
		};
	}, [mobileMenuOpen]);

	return (
		<header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-neutral-100">
			<div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
				<Link href="/">
					<AskitoLogo className="text-lg" />
				</Link>

				{/* Desktop Navigation */}
				<div className="hidden md:flex items-center gap-6">
					<Dropdown label="Features" isActive={isFeatureActive}>
						<Link
							href="/features/tldr"
							role="menuitem"
							className={`block px-4 py-2 text-sm transition-colors ${
								activeFeature === "tldr"
									? "font-medium text-primary-600 bg-primary-50"
									: "text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50"
							}`}
						>
							TL;DR
						</Link>
						<Link
							href="/features/smart-faqs"
							role="menuitem"
							className={`block px-4 py-2 text-sm transition-colors ${
								activeFeature === "smart-faqs"
									? "font-medium text-primary-600 bg-primary-50"
									: "text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50"
							}`}
						>
							Smart FAQs
						</Link>
						<Link
							href="/features/contextual-ctas"
							role="menuitem"
							className={`block px-4 py-2 text-sm transition-colors ${
								activeFeature === "contextual-ctas"
									? "font-medium text-primary-600 bg-primary-50"
									: "text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50"
							}`}
						>
							Contextual CTAs
						</Link>
						<Link
							href="/features/intent-data"
							role="menuitem"
							className={`block px-4 py-2 text-sm transition-colors ${
								activeFeature === "intent-data"
									? "font-medium text-primary-600 bg-primary-50"
									: "text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50"
							}`}
						>
							Intent Data
						</Link>
					</Dropdown>

					<Dropdown label="Use Cases" isActive={isUseCaseActive}>
						<Link
							href="/for-blogs"
							role="menuitem"
							className={`block px-4 py-2 text-sm transition-colors ${
								activeUseCase === "for-blogs"
									? "font-medium text-primary-600 bg-primary-50"
									: "text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50"
							}`}
						>
							For Blogs
						</Link>
						<Link
							href="/for-case-studies"
							role="menuitem"
							className={`block px-4 py-2 text-sm transition-colors ${
								activeUseCase === "for-case-studies"
									? "font-medium text-primary-600 bg-primary-50"
									: "text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50"
							}`}
						>
							For Case Studies
						</Link>
					</Dropdown>

					<Dropdown label="Resources" isActive={isResourcesActive}>
						<Link
							href="/blog"
							role="menuitem"
							className="block px-4 py-2 text-sm text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50 transition-colors"
						>
							Blog
						</Link>
					</Dropdown>

					<a
						href="https://calendly.com/prashant-rohilla-askito/30min"
						target="_blank"
						rel="noopener noreferrer"
						className="text-sm font-medium text-neutral-600 hover:text-neutral-900 transition-colors"
					>
						Book a demo
					</a>
				</div>

				{/* Mobile Menu Button */}
				<button
					onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
					aria-expanded={mobileMenuOpen}
					aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
					className="md:hidden p-2 -mr-2 text-neutral-600 hover:text-neutral-900"
				>
					{mobileMenuOpen ? (
						<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
						</svg>
					) : (
						<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
						</svg>
					)}
				</button>
			</div>

			{/* Mobile Menu */}
			<div
				className={`md:hidden fixed inset-x-0 top-16 bottom-0 bg-white z-40 transition-all duration-300 ${
					mobileMenuOpen ? "opacity-100 visible" : "opacity-0 invisible pointer-events-none"
				}`}
			>
				<nav className="px-6 py-4 space-y-6 overflow-y-auto max-h-full">
					{/* Features */}
					<div>
						<div className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-2">Features</div>
						<div className="space-y-1">
							<Link
								href="/features/tldr"
								onClick={() => setMobileMenuOpen(false)}
								className={`block py-2 text-base transition-colors ${
									activeFeature === "tldr" ? "text-primary-600 font-medium" : "text-neutral-700"
								}`}
							>
								TL;DR
							</Link>
							<Link
								href="/features/smart-faqs"
								onClick={() => setMobileMenuOpen(false)}
								className={`block py-2 text-base transition-colors ${
									activeFeature === "smart-faqs" ? "text-primary-600 font-medium" : "text-neutral-700"
								}`}
							>
								Smart FAQs
							</Link>
							<Link
								href="/features/contextual-ctas"
								onClick={() => setMobileMenuOpen(false)}
								className={`block py-2 text-base transition-colors ${
									activeFeature === "contextual-ctas" ? "text-primary-600 font-medium" : "text-neutral-700"
								}`}
							>
								Contextual CTAs
							</Link>
							<Link
								href="/features/intent-data"
								onClick={() => setMobileMenuOpen(false)}
								className={`block py-2 text-base transition-colors ${
									activeFeature === "intent-data" ? "text-primary-600 font-medium" : "text-neutral-700"
								}`}
							>
								Intent Data
							</Link>
						</div>
					</div>

					{/* Use Cases */}
					<div>
						<div className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-2">Use Cases</div>
						<div className="space-y-1">
							<Link
								href="/for-blogs"
								onClick={() => setMobileMenuOpen(false)}
								className={`block py-2 text-base transition-colors ${
									activeUseCase === "for-blogs" ? "text-primary-600 font-medium" : "text-neutral-700"
								}`}
							>
								For Blogs
							</Link>
							<Link
								href="/for-case-studies"
								onClick={() => setMobileMenuOpen(false)}
								className={`block py-2 text-base transition-colors ${
									activeUseCase === "for-case-studies" ? "text-primary-600 font-medium" : "text-neutral-700"
								}`}
							>
								For Case Studies
							</Link>
						</div>
					</div>

					{/* Resources */}
					<div>
						<div className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-2">Resources</div>
						<div className="space-y-1">
							<Link
								href="/blog"
								onClick={() => setMobileMenuOpen(false)}
								className="block py-2 text-base text-neutral-700 transition-colors"
							>
								Blog
							</Link>
						</div>
					</div>

					{/* CTA */}
					<div className="pt-4 border-t border-neutral-100">
						<a
							href="https://calendly.com/prashant-rohilla-askito/30min"
							target="_blank"
							rel="noopener noreferrer"
							onClick={() => setMobileMenuOpen(false)}
							className="block w-full py-3 bg-neutral-900 hover:bg-neutral-800 text-white text-center font-medium rounded-lg transition-colors"
						>
							Book a demo
						</a>
					</div>
				</nav>
			</div>
		</header>
	);
}
