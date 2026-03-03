interface AskitoLogoProps {
	className?: string;
}

export const AskitoLogo: React.FC<AskitoLogoProps> = ({ className }) => {
	return (
		<span
			className={`logo text-primary-600 font-extrabold text-xl tracking-tight ${className || ""}`}
		>
			askito.
		</span>
	);
};
