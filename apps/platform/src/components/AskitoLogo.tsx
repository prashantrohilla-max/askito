interface AskitoLogoProps {
	className?: string;
}

export function AskitoLogo({ className }: AskitoLogoProps) {
	return (
		<span
			className={`logo text-primary-600 font-extrabold text-xl tracking-tight ${className || ""}`}
		>
			askito.
		</span>
	);
}
