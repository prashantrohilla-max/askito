import Link from "next/link";
import { AskitoLogo } from "@/components/AskitoLogo";

export default function Home() {
	return (
		<div className="min-h-screen flex flex-col bg-white">
			{/* Main content */}
			<main className="flex-1 flex items-center justify-center px-6 bg-dots">
				<div className="w-full max-w-sm">
					{/* Logo */}
					<div className="text-center mb-12">
						<AskitoLogo className="text-3xl" />
					</div>

					{/* Welcome */}
					<div className="text-center mb-10">
						<h1 className="text-2xl font-bold tracking-tight text-neutral-900 mb-3">
							Welcome back
						</h1>
						<p className="text-neutral-600">
							Sign in to your account to continue
						</p>
					</div>

					{/* Actions */}
					<div className="space-y-3">
						<Link
							href="/login"
							className="flex items-center justify-center w-full px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white font-medium rounded-lg transition-colors"
						>
							Sign in
						</Link>
						<Link
							href="/signup"
							className="flex items-center justify-center w-full px-6 py-3 bg-white hover:bg-neutral-50 text-neutral-900 font-medium rounded-lg border border-neutral-200 transition-colors"
						>
							Create an account
						</Link>
					</div>

					{/* Divider */}
					<div className="relative my-8">
						<div className="absolute inset-0 flex items-center">
							<div className="w-full border-t border-neutral-200" />
						</div>
						<div className="relative flex justify-center text-sm">
							<span className="px-4 bg-white text-neutral-500">or</span>
						</div>
					</div>

					{/* Marketing link */}
					<div className="text-center">
						<p className="text-sm text-neutral-600">
							New to Askito?{" "}
							<a
								href="https://askito.ai"
								className="text-primary-600 hover:text-primary-700 font-medium"
							>
								Learn more
							</a>
						</p>
					</div>
				</div>
			</main>

			{/* Footer */}
			<footer className="py-6 border-t border-neutral-100">
				<div className="max-w-5xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-neutral-500">
					<div>&copy; {new Date().getFullYear()} askito</div>
					<div className="flex gap-6">
						<a
							href="https://askito.ai/privacy"
							className="hover:text-neutral-900 transition-colors"
						>
							Privacy
						</a>
						<a
							href="https://askito.ai/terms"
							className="hover:text-neutral-900 transition-colors"
						>
							Terms
						</a>
					</div>
				</div>
			</footer>
		</div>
	);
}
