import Link from "next/link";
import { ArrowRight, BookOpenCheck, Building2, ClipboardCheck, KeyRound, Users } from "lucide-react";
import { PublicNavbar } from "@/components/layout/Navbar";
import { actionStyle } from "@/components/ui/action-styles";

export const metadata = {
  title: "Rivers State University Social Work · PracticumOS",
  alternates: { canonical: "/rsu" },
};

export default function RsuPilotPage() {
  return (
    <>
      <PublicNavbar />
      <main id="main-content" className="mx-auto w-full max-w-7xl px-5 py-10 sm:px-8 sm:py-14 lg:px-12">
        <section className="grid overflow-hidden border border-slate-200 bg-white lg:grid-cols-[1.2fr_1fr]">
          <div className="flex flex-col items-start justify-center p-6 sm:p-10 lg:p-14">
            <p className="flex items-center gap-2 text-sm font-semibold text-brand-700">
              <Building2 aria-hidden="true" className="size-5 shrink-0" /> Rivers State University
            </p>
            <h1 className="mt-5 font-display text-6xl font-normal leading-[0.88] text-navy-900 sm:text-7xl">
              Social Work<br /><em className="font-normal text-brand-700">staff pilot</em>
            </h1>
            <p className="mt-5 max-w-md text-base leading-7 text-slate-600">Use the email address registered with the practicum office. PracticumOS will send you a one-time sign-in code.</p>
            <Link href="/auth/login?institution=rsu" className={actionStyle("primary", "mt-6 min-h-12")}>
              Sign in to the RSU pilot <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>

          <aside className="flex flex-col justify-center border-t-4 border-gold bg-navy-900 p-6 text-paper sm:p-10 lg:border-l-4 lg:border-t-0 lg:p-12">
            <BookOpenCheck aria-hidden="true" className="mb-5 size-8 text-gold" />
            <h2 className="font-display text-4xl leading-none sm:text-5xl">What staff can do</h2>
            <ul className="mt-5 divide-y divide-white/20 text-sm leading-6 text-paper">
              <li className="flex items-start gap-3 py-3.5"><KeyRound aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-emerald-300" /> Verify sign-in and open the RSU workspace</li>
              <li className="flex items-start gap-3 py-3.5"><Users aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-emerald-300" /> Check staff access and assigned roles</li>
              <li className="flex items-start gap-3 py-3.5"><ClipboardCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-emerald-300" /> Review submitted student registrations</li>
            </ul>
          </aside>
        </section>
      </main>
    </>
  );
}
