import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./button";
import { cn } from "@/lib/utils";

interface PaginationProps {
	currentPage: number;
	totalPages: number;
	onPageChange: (page: number) => void;
	hasNext?: boolean;
	hasPrev?: boolean;
	className?: string;
}

function generatePageNumbers(currentPage: number, totalPages: number): (number | "ellipsis")[] {
	if (totalPages <= 7) {
		return Array.from({ length: totalPages }, (_, i) => i + 1);
	}

	const pages: (number | "ellipsis")[] = [];

	// Always show first page
	pages.push(1);

	if (currentPage <= 3) {
		// Near the start: [1] [2] [3] [4] [5] ... [10]
		pages.push(2, 3, 4, 5);
		pages.push("ellipsis");
		pages.push(totalPages);
	} else if (currentPage >= totalPages - 2) {
		// Near the end: [1] ... [6] [7] [8] [9] [10]
		pages.push("ellipsis");
		pages.push(totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
	} else {
		// In the middle: [1] ... [4] [5] [6] ... [10]
		pages.push("ellipsis");
		pages.push(currentPage - 1, currentPage, currentPage + 1);
		pages.push("ellipsis");
		pages.push(totalPages);
	}

	return pages;
}

export function Pagination({
	currentPage,
	totalPages,
	onPageChange,
	hasNext,
	hasPrev,
	className,
}: PaginationProps) {
	const pages = generatePageNumbers(currentPage, totalPages);

	// Use hasNext/hasPrev if provided, otherwise calculate
	const canGoPrev = hasPrev !== undefined ? hasPrev : currentPage > 1;
	const canGoNext = hasNext !== undefined ? hasNext : currentPage < totalPages;

	return (
		<nav
			role="navigation"
			aria-label="Pagination"
			className={cn("inline-flex items-center gap-1", className)}
		>
			<Button
				variant="ghost"
				size="sm"
				onClick={() => onPageChange(currentPage - 1)}
				disabled={!canGoPrev}
				aria-label="Go to previous page"
			>
				<ChevronLeft className="w-4 h-4" />
				Previous
			</Button>

			<div className="flex items-center gap-1">
				{pages.map((page, index) => {
					if (page === "ellipsis") {
						return (
							<span
								key={`ellipsis-${index}`}
								className="px-2 text-neutral-400"
								aria-hidden="true"
							>
								...
							</span>
						);
					}

					const isActive = page === currentPage;

					return (
						<Button
							key={page}
							variant={isActive ? "default" : "outline"}
							size="sm"
							onClick={() => onPageChange(page)}
							disabled={isActive}
							aria-label={`Go to page ${page}`}
							aria-current={isActive ? "page" : undefined}
							className={cn(
								"min-w-[2rem]",
								isActive && "pointer-events-none"
							)}
						>
							{page}
						</Button>
					);
				})}
			</div>

			<Button
				variant="ghost"
				size="sm"
				onClick={() => onPageChange(currentPage + 1)}
				disabled={!canGoNext}
				aria-label="Go to next page"
			>
				Next
				<ChevronRight className="w-4 h-4" />
			</Button>
		</nav>
	);
}
