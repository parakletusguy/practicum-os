import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ClipboardList } from "lucide-react";
import { actionStyle } from "@/components/ui/action-styles";
import { db } from "@/lib/db";
import { requirePortalAccess } from "@/lib/portal-access";
import { isDemoMode } from "@/lib/runtime-mode";
import { ministryCapacityPath, ministryDepartmentResponses } from "@/modules/placement-matching/rsu-ministry-capacity";
import { MinistryConnectionControls, MinistryReviewControls } from "./review-controls";

export const metadata = { title: "Review ministry placement responses · PracticumOS" };
export const dynamic = "force-dynamic";

const views = { PENDING: "Awaiting review", REVIEWED: "Reviewed", DISMISSED: "Dismissed" } as const;
const pageSize = 20;
const dateFormat = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" });

export default async function MinistryCapacityPage({ params, searchParams }: {
  params: Promise<{ tenant: string }>;
  searchParams: Promise<{ view?: string; page?: string }>;
}) {
  const [{ tenant: slug }, query] = await Promise.all([params, searchParams]);
  if (slug !== "rsu" || isDemoMode()) notFound();
  const { tenant } = await requirePortalAccess(slug, "admin");
  const status = query.view === "REVIEWED" || query.view === "DISMISSED" ? query.view : "PENDING";
  const requestedPage = Number(query.page);
  const where = { tenantId: tenant.id, status } as const;
  const total = await db.hostCapacityResponse.count({ where });
  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  const page = Number.isSafeInteger(requestedPage) ? Math.min(lastPage, Math.max(1, requestedPage)) : 1;
  const responses = total ? await db.hostCapacityResponse.findMany({
    where, orderBy: [{ submittedAt: "desc" }, { id: "desc" }], skip: (page - 1) * pageSize, take: pageSize,
  }) : [];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-navy-900 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Ministry placement responses</h1>
          <p className="mt-2 text-sm text-slate-600">Check the Ministry of Social Welfare’s placement limits and field supervisor details.</p>
        </div>
        <Link className={actionStyle("secondary")} href="/rsu/admin/agencies"><ArrowLeft aria-hidden="true" className="size-4" /> Host agencies</Link>
      </header>

      <nav aria-label="Response status" className="flex flex-wrap gap-2">
        {Object.entries(views).map(([value, label]) => (
          <Link key={value} href={`${ministryCapacityPath}?view=${value}`} aria-current={status === value ? "page" : undefined}
            className={actionStyle(status === value ? "primary" : "secondary")}>{label}</Link>
        ))}
      </nav>

      <section aria-labelledby="ministry-review-heading" className="space-y-3">
        <h2 id="ministry-review-heading" className="flex items-center gap-2 font-display text-3xl text-navy-900">
          <ClipboardList aria-hidden="true" className="size-6 text-brand-700" /> {views[status]} ({total})
        </h2>
        {responses.length ? responses.map((response) => {
          const departments = ministryDepartmentResponses.safeParse(response.departments);
          const slots = departments.success ? departments.data.reduce((sum, row) => sum + row.slots, 0) : null;
          return (
            <article key={response.id} className="space-y-4 rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
              <div>
                <h3 className="font-semibold">{response.period}</h3>
                <p className="break-words text-sm text-slate-700">{response.contactName} · {response.contactEmail}</p>
                <p className="text-sm text-slate-600"><time dateTime={response.submittedAt.toISOString()}>{dateFormat.format(response.submittedAt)}</time>{slots === null ? "" : ` · ${slots} places offered`}</p>
              </div>
              {departments.success ? (
                <ul className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
                  {departments.data.map(({ name, slots, supervisor }) => (
                    <li key={name} className="min-w-0 border-t border-slate-200 py-2 text-sm">
                      <p className="flex flex-wrap items-baseline justify-between gap-x-2 font-semibold"><span>{name}</span><span>{slots} {slots === 1 ? "place" : "places"}</span></p>
                      {supervisor && (
                        <div className="mt-1 break-words text-slate-700">
                          <p>{supervisor.name} · {supervisor.title}</p>
                          <p>{supervisor.email}</p>
                          <p>{supervisor.phone}</p>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              ) : <p role="alert" className="text-sm text-red-800">Department details could not be read. Check the original Google Form response.</p>}
              {status === "PENDING" && <MinistryReviewControls responseId={response.id} />}
              {response.reviewedAt && <p className="text-sm text-slate-600">{views[status]} {dateFormat.format(response.reviewedAt)}</p>}
            </article>
          );
        }) : <p className="rounded-lg border border-slate-200 bg-white p-5 text-sm text-slate-600">No ministry responses in this view.</p>}
        {lastPage > 1 && (
          <nav aria-label="Response pages" className="flex flex-wrap items-center gap-4 text-sm">
            {page > 1 && <Link className={actionStyle("secondary")} href={`${ministryCapacityPath}?view=${status}&page=${page - 1}`}>Previous</Link>}
            <span>Page {page} of {lastPage}</span>
            {page < lastPage && <Link className={actionStyle("secondary")} href={`${ministryCapacityPath}?view=${status}&page=${page + 1}`}>Next</Link>}
          </nav>
        )}
      </section>

      <p className="text-sm text-slate-600">Reviewing a response records your decision. Accreditation and placement offers are managed from Host agencies.</p>
      <MinistryConnectionControls />
    </div>
  );
}
