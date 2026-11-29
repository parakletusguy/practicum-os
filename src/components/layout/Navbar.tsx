import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PracticumLogo } from "@/components/layout/PracticumLogo";
import { actionStyle } from "@/components/ui/action-styles";

export function PublicNavbar() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200 bg-paper/95 backdrop-blur">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-10 focus:bg-white focus:p-3">Skip to content</a>
      <div className="mx-auto flex min-h-[4.25rem] max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-2 sm:px-8 lg:px-12">
        <Link href="/" aria-label="PracticumOS home" className="inline-flex min-h-11 items-center">
          <PracticumLogo />
        </Link>
        <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold sm:gap-x-5">
          <Link href="/#how-it-works" className="hidden min-h-11 items-center text-slate-600 hover:text-brand-700 hover:underline md:inline-flex">Workflow</Link>
          <Link href="/rsu" className="inline-flex min-h-11 items-center text-slate-600 hover:text-brand-700 hover:underline">RSU pilot</Link>
          <Link href="/gateways/help" className="inline-flex min-h-11 items-center text-slate-600 hover:text-brand-700 hover:underline">Community services</Link>
          <Link href="/auth/login" className={actionStyle()}>
            Sign in <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </nav>
      </div>
    </header>
  );
}
