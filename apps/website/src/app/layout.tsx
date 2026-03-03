import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Inter, Fira_Code } from "next/font/google";
import Script from "next/script";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
	variable: "--font-plus-jakarta-sans",
	subsets: ["latin"],
	weight: ["400", "500", "600", "700", "800"],
});

const inter = Inter({
	variable: "--font-inter",
	subsets: ["latin"],
	weight: ["400", "500", "600"],
});

const firaCode = Fira_Code({
	variable: "--font-fira-code",
	subsets: ["latin"],
	weight: ["400", "500"],
});

export const metadata: Metadata = {
	metadataBase: new URL("https://askito.ai"),
	title: {
		default: "askito - Turn Blog Traffic into Sales-Ready Pipeline",
		template: "%s | askito",
	},
	description:
		"Stop reporting pageviews. Engage readers, capture buying intent, and convert your warmest leads automatically. No code changes, no content rewrites, no SEO risk.",
	keywords: [
		"B2B content marketing",
		"content conversion",
		"blog optimization",
		"lead generation",
		"demand generation",
		"content engagement",
		"sales pipeline",
		"marketing automation",
		"CRM integration",
		"HubSpot",
		"Salesforce",
	],
	authors: [{ name: "askito" }],
	creator: "askito",
	publisher: "askito",
	robots: {
		index: true,
		follow: true,
		googleBot: {
			index: true,
			follow: true,
			"max-video-preview": -1,
			"max-image-preview": "large",
			"max-snippet": -1,
		},
	},
	alternates: {
		canonical: "/",
	},
	openGraph: {
		type: "website",
		locale: "en_US",
		url: "https://askito.ai",
		siteName: "askito",
		title: "askito - Turn Blog Traffic into Sales-Ready Pipeline",
		description:
			"Stop reporting pageviews. Engage readers, capture buying intent, and convert your warmest leads automatically. Setup in 5 minutes.",
		images: [
			{
				url: "/og-image.png",
				width: 1200,
				height: 630,
				alt: "askito - Turn your blog traffic into sales-ready pipeline",
			},
		],
	},
	twitter: {
		card: "summary_large_image",
		title: "askito - Turn Blog Traffic into Sales-Ready Pipeline",
		description:
			"Stop reporting pageviews. Engage readers, capture buying intent, and convert your warmest leads automatically.",
		images: ["/og-image.png"],
		creator: "@askito",
	},
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="en">
			<head>
				<Script id="gtm" strategy="afterInteractive">
					{`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-W6MNSQHD');`}
				</Script>
				<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
				<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
				<meta name="theme-color" content="#4f46e5" />
			</head>
			<body
				className={`${plusJakartaSans.variable} ${inter.variable} ${firaCode.variable} antialiased`}
			>
				<noscript>
					<iframe
						src="https://www.googletagmanager.com/ns.html?id=GTM-W6MNSQHD"
						height="0"
						width="0"
						style={{ display: "none", visibility: "hidden" }}
					/>
				</noscript>
				{children}
			</body>
		</html>
	);
}
