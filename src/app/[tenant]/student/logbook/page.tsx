import { requirePortalAccess } from "@/lib/portal-access";
import Link from "next/link";
import { db } from "@/lib/db";
import { formatDate, formatMinutesToHours } from "@/lib/utils";
import { 
  BookOpenCheck, 
  Plus, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  ShieldCheck, 
  Filter, 
  FileText,
  Lock,
  Layers
} from "lucide-react";
import { LogbookModalClient } from "./logbook-modal-client";
import { OfflineLogbook } from "@/components/offline-logbook";
import { aswParticipationLabels, aswWeekStart, countsTowardsRequiredHours, eligibleVerifiedMinutes, isAswCycle, type AswActivity } from "@/modules/practicum-core/asw";
import { AswWeekSubmit } from "./asw-week-submit";

interface StudentLogbookPageProps {
  params: Promise<{
    tenant: string;
  }>;
}

export const dynamic = "force-dynamic";

export default async function StudentLogbookPage(props: StudentLogbookPageProps) {
  const params = await props.params;
  const tenantSlug = params.tenant;

  const { actor, tenant } = await requirePortalAccess(tenantSlug, "student");
  const student = await db.person.findUnique({
    where: { id: actor.id },
    include: {
      cohortEnrollments: {
        where: { cycle: { tenantId: tenant.id } },
        orderBy: { cycle: { createdAt: "desc" } },
        take: 1,
        include: {
          cycle: true,
          allocation: {
            include: {
              hostOrg: true,
              fieldSupervisor: true,
              practiceEvents: {
                orderBy: { eventDate: "desc" },
              },
            },
          },
        },
      },
    },
  });

  const enrollment = student?.cohortEnrollments[0];
  const allocation = enrollment?.allocation;
  const canSubmit = allocation?.status === "ACTIVE" && enrollment?.cycle.status === "ACTIVE";
  const queueScope = allocation ? `${tenant.id}/${actor.id}/${allocation.id}` : "";
  const events = allocation?.practiceEvents || [];
  const config = enrollment?.cycle.eGuideConfig;
  const asw = isAswCycle(config);
  const savedWeeks = new Map<string, string[]>();
  for (const event of events) {
    if (!event.aswActivity || event.aswSubmittedAt || event.verificationStatus !== "PENDING") continue;
    const week = aswWeekStart(event.eventDate);
    savedWeeks.set(week, [...(savedWeeks.get(week) ?? []), event.id]);
  }
  const simulationMinutes = events.filter(e => e.verificationStatus === "VERIFIED" && (e.aswActivity as AswActivity | null)?.practiceType === "SIMULATION")
    .reduce((sum, e) => sum + e.verifiedMinutes, 0);

  const verifiedMinutes = eligibleVerifiedMinutes(events, config);

  const pendingMinutes = events
    .filter((e) => e.verificationStatus === "PENDING" && (!e.aswActivity || e.aswSubmittedAt))
    .reduce((sum, e) => sum + e.verifiedMinutes, 0);

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 border border-slate-200 border-l-8 border-l-navy-900 bg-white p-5 sm:flex-row sm:items-center sm:p-7">
        <div>
          <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-brand-700">
            <BookOpenCheck aria-hidden="true" className="size-4" /> Student workspace
          </p>
          <h1>
            Fieldwork <em className="font-normal text-brand-700">logbook</em>
          </h1>
          <p className="mt-2 text-sm text-slate-600">Record practice hours, submit reflections and evidence, and check your supervisor’s feedback.</p>
        </div>

        {allocation && (
          <LogbookModalClient
            tenantSlug={tenantSlug}
            allocationId={allocation.id}
            queueScope={queueScope}
            canSubmit={canSubmit}
            asw={asw}
          />
        )}
      </header>

      {allocation && !asw && <OfflineLogbook key={queueScope} tenantSlug={tenantSlug} allocationId={allocation.id} scope={queueScope} canSubmit={canSubmit} />}
      {asw && allocation && <section className="space-y-3 rounded-xl border bg-white p-5">
        <h2 className="text-lg font-bold">Weekly submissions</h2>
        <p className="text-sm text-slate-600">Use the printable logbook during outages. When you reconnect, enter each paper activity once using its original reference, then submit the week.</p>
        <Link className="text-sm font-semibold text-emerald-800 underline" href={`/${tenantSlug}/student/guide`}>Handbook and printable logbook</Link>
        {Array.from(savedWeeks).map(([week, ids]) => <div key={week} className="flex flex-wrap items-start justify-between gap-3 border-t pt-3">
          <p>Week of {week}</p>
          {canSubmit && <AswWeekSubmit tenant={tenantSlug} allocationId={allocation.id} week={week} eventIds={ids} />}
        </div>)}
      </section>}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Verified Practice Hours
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 mt-1">
            {formatMinutesToHours(verifiedMinutes)}
          </div>
          <div className="text-xs text-emerald-600 font-semibold mt-1 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Approved by Field Supervisor
          </div>
          {asw && <p className="mt-1 text-xs text-slate-600">{formatMinutesToHours(simulationMinutes)} verified simulation · {countsTowardsRequiredHours(config, "SIMULATION") ? "counts toward required hours" : "excluded from required hours"}</p>}
        </div>

        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Pending Hours Review
          </div>
          <div className="text-2xl font-extrabold text-amber-600 mt-1">
            {formatMinutesToHours(pendingMinutes)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Awaiting field supervisor sign-off
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Logged Practice Events
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">
            {events.length} Entries
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Tamper-evident checksums committed
          </div>
        </div>
      </div>

      {/* Events Register List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
          <div className="flex items-center gap-2">
            <BookOpenCheck className="w-4 h-4 text-emerald-600" />
            <h3 className="text-sm font-bold text-slate-800">
              Practice Activity Records ({events.length})
            </h3>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Lock className="w-3.5 h-3.5 text-emerald-600" />
            <span>Cryptographic SHA-256 Protected</span>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {events.length === 0 ? (
            <div className="py-8 text-center text-slate-500 text-xs">
              No practice events recorded yet. Click &quot;Log Practice Event&quot; above to submit your first entry.
            </div>
          ) : (
            events.map((event) => {
              const isVerified = event.verificationStatus === "VERIFIED";
              const details = event.aswActivity as AswActivity | null;

              return (
                <div key={event.id} className="py-5 first:pt-0 last:pb-0 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-slate-900">
                          {event.activityTitle}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {event.category.replace("_", " ")}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="font-mono text-xs text-slate-500 font-semibold">
                          {details ? `${details.reference} · ${details.practiceType === "SIMULATION" ? "Simulation" : "Fieldwork"} · ${aswParticipationLabels[details.participation]}` : event.clientRef}
                        </span>
                      </div>

                      <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">
                        {event.activityDescription}
                      </p>
                    </div>

                    <div className="text-left sm:text-right flex-shrink-0">
                      <div className="inline-block text-xs font-bold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {formatMinutesToHours(event.verifiedMinutes)}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1">
                        {formatDate(event.eventDate)} ({event.startTime} – {event.endTime})
                      </div>
                    </div>
                  </div>

                  {/* Critical Reflection block */}
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-600 italic">
                    <strong className="text-slate-700 font-sans not-italic block text-[10px] uppercase tracking-wider mb-1">
                      Critical Reflection & Ethical Insight:
                    </strong>
                    &quot;{event.criticalReflection}&quot;
                    {details && <p className="mt-2"><strong>Next action</strong> {details.nextAction}</p>}
                  </div>

                  {/* Competency badges & Verification footer */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1">
                        DNA Competencies:
                      </span>
                      {event.competenciesTagged.map((tag, i) => (
                        <span
                          key={i}
                          className="text-[10px] font-medium bg-emerald-50 border border-emerald-100 text-emerald-800 px-2 py-0.5 rounded"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-[10px] text-slate-400 font-mono">
                        Scope: {event.scopeLevel}
                      </span>

                      {isVerified ? (
                        <span className="text-emerald-700 font-semibold text-xs flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Verified
                        </span>
                      ) : (
                        <span className="text-amber-600 font-semibold text-xs">
                          {event.verificationStatus === "QUERIED" ? "Returned for correction" : event.verificationStatus === "REJECTED" ? "Rejected" : details && !event.aswSubmittedAt ? "Saved for weekly submission" : "Awaiting review"}
                        </span>
                      )}
                    </div>
                  </div>

                  {event.supervisorNotes && (
                    <div className="mt-2 text-xs p-2 rounded-lg bg-emerald-50/50 border border-emerald-100 text-emerald-900">
                      <strong>Supervisor Feedback:</strong> {event.supervisorNotes}
                    </div>
                  )}
                  {details && event.verificationStatus === "QUERIED" && <LogbookModalClient tenantSlug={tenantSlug} allocationId={event.allocationId} queueScope={queueScope} canSubmit={canSubmit} asw correction={{
                    id: event.id, eventDate: event.eventDate.toISOString().slice(0, 10), startTime: event.startTime, endTime: event.endTime,
                    category: event.category, activityTitle: event.activityTitle, activityDescription: event.activityDescription,
                    criticalReflection: event.criticalReflection, competenciesTagged: event.competenciesTagged, scopeLevel: event.scopeLevel, asw: details,
                  }} />}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
