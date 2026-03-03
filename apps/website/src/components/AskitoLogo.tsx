import Image from "next/image";

interface AskitoLogoProps {
	className?: string;
}

export const AskitoLogo: React.FC<AskitoLogoProps> = ({ className }) => {
	return (
		<span
			className={`flex items-center gap-2 ${className || ""}`}
		>
			<Image
				src="/askito-logo.svg"
				alt=""
				width={28}
				height={28}
				className="rounded-md"
			/>
			<span className="text-primary-600 font-extrabold text-xl tracking-tight">
				askito
</span>
		</span>
	);
};
