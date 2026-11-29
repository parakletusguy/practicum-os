import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight, BookOpenCheck, Building2, CalendarDays, ClipboardCheck,
  GraduationCap, HeartHandshake, MapPin, UsersRound,
} from "lucide-react";
import { PublicNavbar } from "@/components/layout/Navbar";
import { PracticumLogo } from "@/components/layout/PracticumLogo";
import { actionStyle } from "@/components/ui/action-styles";
import { isDemoMode } from "@/lib/runtime-mode";
import { siteUrl } from "@/lib/site-url";

export const metadata = { alternates: { canonical: "/" } };

const workflow = [
  { title: "Set up the practicum", body: "Create a cycle, review student registrations, and prepare the cohort.", icon: CalendarDays, color: "bg-navy-900 text-white" },
  { title: "Match students to agencies", body: "Review host agencies and coordinate suitable placements.", icon: MapPin, color: "bg-brand-700 text-white" },
  { title: "Log and review fieldwork", body: "Students record fieldwork and supervisors review entries and give feedback.", icon: BookOpenCheck, color: "bg-gold text-navy-900" },
  { title: "Assess and record outcomes", body: "Complete evaluations, record results, and issue practicum transcripts.", icon: ClipboardCheck, color: "bg-brand-200 text-navy-900" },
];

const roles = [
  { title: "Students", body: "View placements, record fieldwork, and read supervisor feedback.", icon: GraduationCap, color: "border-navy-900", photo: "student-portrait.webp" },
  { title: "Field supervisors", body: "Review fieldwork entries and assess students’ progress.", icon: UsersRound, color: "border-brand-600", photo: "students-reviewing.webp" },
  { title: "Institutions", body: "Manage placements, agencies, cohorts, and practicum outcomes.", icon: Building2, color: "border-gold", photo: null },
];

export default function HomePage() {
  const demo = isDemoMode();

  return (
    <>
      <PublicNavbar />
      <main id="main-content">
        {demo && <p className="border-b bg-gold/25 px-4 py-2 text-center text-xs font-semibold text-navy-900">Local demo workspace</p>}

        <section className="mx-auto grid max-w-7xl items-center gap-8 px-5 pb-10 pt-10 sm:px-8 sm:pt-14 lg:grid-cols-[1.05fr_.95fr] lg:gap-16 lg:px-12 lg:pb-16">
          <div>
            <p className="mb-5 flex items-center gap-3 text-sm font-semibold text-brand-700">
              <span aria-hidden="true" className="h-px w-8 bg-brand-600" />
              The digital practicum management system
            </p>
            <h1 className="font-display text-[clamp(3.4rem,8vw,7.25rem)] font-normal leading-[0.86] tracking-[-0.02em] text-navy-900">
              Connect.<br />Coordinate.<br /><em className="font-normal text-brand-700">Complete.</em>
            </h1>
            <p className="mt-6 max-w-lg text-base leading-7 text-slate-600 sm:text-lg">
              Bring students, field supervisors, and institutions together to manage placements, document fieldwork, and record outcomes.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/auth/login" className={actionStyle("primary", "min-h-12")}>
                {demo ? "Explore the demo" : "Sign in to PracticumOS"} <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
              <Link href="/rsu" className={actionStyle("secondary", "min-h-12")}>RSU staff pilot</Link>
            </div>
          </div>

          <figure className="overflow-hidden bg-navy-900 p-3 sm:p-4">
            <div className="relative aspect-[5/4] overflow-hidden rounded-bl-[23%] bg-brand-100 sm:aspect-[5/4] lg:aspect-[6/5]">
              <Image src="/brand/students-reviewing.webp" alt="Two university students look at a phone together" fill fetchPriority="high" loading="eager" sizes="(min-width: 1024px) 46vw, 92vw" className="object-cover object-[center_44%]" />
            </div>
            <figcaption className="flex items-center justify-between gap-3 px-2 pb-2 pt-4 text-sm text-paper sm:px-3">
              <span>Students, supervisors, and institutions</span>
              <a href="#how-it-works" className="inline-flex min-h-9 shrink-0 items-center gap-1.5 font-semibold text-gold hover:underline">
                Workflow <ArrowRight aria-hidden="true" className="size-4" />
              </a>
            </figcaption>
          </figure>
        </section>

        <section id="how-it-works" className="scroll-mt-24 bg-navy-900 text-paper">
          <div className="mx-auto max-w-7xl px-5 py-11 sm:px-8 sm:py-14 lg:px-12">
            <h2 className="font-display text-4xl leading-none sm:text-6xl">The Practicum <em className="font-normal text-gold">Workflow</em></h2>
            <ol className="mt-7 grid border-y border-white/25 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-white/25">
              {workflow.map(({ title, body, icon: Icon, color }, index) => (
                <li key={title} className="border-b border-white/25 px-2 py-6 last:border-b-0 sm:px-4 lg:border-b-0 lg:px-6">
                  <span aria-hidden="true" className={`inline-flex min-h-9 items-center gap-2 rounded-full px-3 text-xs font-semibold ring-1 ring-inset ring-white/20 ${color}`}>
                    <Icon className="size-4" /> {index + 1}
                  </span>
                  <h3 className="mt-3 font-display text-3xl leading-none">{title}</h3>
                  <p className="mt-2 max-w-xs text-sm leading-6 text-white/80">{body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="workspaces" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-300 pb-5">
            <h2 className="font-display text-4xl leading-none text-navy-900 sm:text-6xl">Your <em className="font-normal text-brand-700">workspace</em></h2>
            <Link href="/auth/login" className={actionStyle("secondary")}>Find your workspace <ArrowRight aria-hidden="true" className="size-4" /></Link>
          </div>
          <ul className="mt-5 grid gap-4 md:grid-cols-3">
            {roles.map(({ title, body, icon: Icon, color, photo }) => (
              <li key={title} className={`flex items-start gap-4 border-t-4 bg-white p-5 ${color}`}>
                {photo ? <Image src={`/brand/${photo}`} alt="" width={56} height={56} className="size-14 shrink-0 rounded-full object-cover object-[center_32%]" />
                  : <span className="grid size-14 shrink-0 place-items-center rounded-full bg-gold/35 text-navy-900"><Icon aria-hidden="true" className="size-6" /></span>}
                <div>
                  <h3 className="font-display text-3xl leading-none text-navy-900">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{body}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="border-y border-slate-200 bg-brand-50">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-5 py-9 sm:px-8 lg:px-12">
            <div>
              <h2 className="flex items-center gap-3 font-display text-4xl text-navy-900"><HeartHandshake aria-hidden="true" className="size-6 text-brand-700" /> Community services</h2>
              <p className="mt-1 text-sm leading-6 text-slate-600">Request support or register your organisation as a service provider.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/gateways/help" className={actionStyle()}>Get support <ArrowRight aria-hidden="true" className="size-4" /></Link>
              <Link href="/gateways/provider" className={actionStyle("secondary")}>Register as a provider</Link>
            </div>
          </div>
        </section>
      </main>
      <footer className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-6 sm:px-8 lg:px-12">
        <Link href="/" aria-label="PracticumOS home"><PracticumLogo /></Link>
        <a href={siteUrl} className="text-sm font-semibold text-brand-700 hover:underline">{new URL(siteUrl).hostname}</a>
      </footer>
    </>
  );
}
