import { aswWeekStart, eligibleVerifiedMinutes, isAswCycle, type AswActivity } from "@/modules/practicum-core/asw";
import { formatMinutesToHours } from "@/lib/utils";
import { PrintButton } from "@/components/ui/print-button";
import Link from "next/link";
import { publishedEvent } from "@/modules/logbook/published-events";
import { requirePortalAccess } from "@/lib/portal-access";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { VerificationTableClient } from "@/app/[tenant]/field/verifications/verification-table-client";
import { ShieldCheck } from "lucide-react";

export default async function AdminLogbookPage(
  props: {
    params: Promise<{ tenant: string }>;
    searchParams: Promise<{ cycle?: string }>;
  }
) {
  const params = await props.params;
  const { cycle: cycleId } = await props.searchParams;
  const { tenant } = await requirePortalAccess(params.tenant, "admin");

  const cycle = await prisma.practicumCycle.findFirst({
    where: { tenantId: tenant.id, id: cycleId },
    orderBy: { createdAt: "desc" },
    include: {
      allocations: {
        include: {
          cohortStudent: {
            include: { person: true },
          },
          practiceEvents: {
            where: publishedEvent,
            orderBy: { eventDate: "desc" },
          },
        },
      },
    },
  });

  if (!cycle) {
    notFound();
  }

  const allEvents = cycle.allocations.flatMap((alloc) =>
    alloc.practiceEvents.map((event) => ({
      id: event.id,
      allocationId: alloc.id,
      aswActivity: event.aswActivity as AswActivity | null,
      eventDate: event.eventDate,
      startTime: event.startTime,
      endTime: event.endTime,
      verifiedMinutes: event.verifiedMinutes,
      category: event.category,
      clientRef: event.clientRef,
      activityTitle: event.activityTitle,
      activityDescription: event.activityDescription,
      criticalReflection: event.criticalReflection,
      competenciesTagged: event.competenciesTagged,
      scopeLevel: event.scopeLevel,
      evidenceUrl: event.evidenceUrl,
      verificationStatus: event.verificationStatus as "PENDING" | "VERIFIED" | "QUERIED" | "REJECTED",
      supervisorNotes: event.supervisorNotes,
      tamperChecksum: event.tamperChecksum,
      student: {
        firstName: alloc.cohortStudent.person.firstName,
        lastName: alloc.cohortStudent.person.lastName,
        matricNumber: alloc.cohortStudent.matricNumber,
      },
    }))
  );
  const asw = isAswCycle(cycle.eGuideConfig);
  const verifiedWeeks = cycle.allocations.flatMap(allocation => {
    const weeks = new Map<string, { fieldwork: number; simulation: number; eligible: number }>();
    for (const event of allocation.practiceEvents) {
      if (event.verificationStatus !== "VERIFIED") continue;
      const week = aswWeekStart(event.eventDate);
      const totals = weeks.get(week) ?? { fieldwork: 0, simulation: 0, eligible: 0 };
      if ((event.aswActivity as AswActivity | null)?.practiceType === "SIMULATION") totals.simulation += event.verifiedMinutes;
      else totals.fieldwork += event.verifiedMinutes;
      totals.eligible += eligibleVerifiedMinutes([event], cycle.eGuideConfig);
      weeks.set(week, totals);
    }
    const totals = eligibleVerifiedMinutes(allocation.practiceEvents, cycle.eGuideConfig);
    return { allocation, weeks, totals };
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Review fieldwork
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Read students’ fieldwork entries and see which hours supervisors have verified.
        </p>
      </div>

      {asw && <section className="space-y-4 rounded border bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h2 className="text-lg font-bold">ASW weekly hours reconciliation</h2><p className="text-sm text-slate-600">{cycle.name} · {cycle.requiredHours} required hours · December 2026 partner-review edition</p></div>
          <div className="flex gap-3 print:hidden"><Link className="text-sm text-emerald-800 underline" href={`/${params.tenant}/admin/cycles`}>Practicum cycles</Link><PrintButton /></div>
        </div>
        {verifiedWeeks.map(({ allocation, weeks, totals }) => <div key={allocation.id} className="space-y-2 border-t pt-3">
          <h3 className="font-semibold">{allocation.cohortStudent.person.firstName} {allocation.cohortStudent.person.lastName} · {allocation.cohortStudent.matricNumber}</h3>
          <p className="text-sm">{formatMinutesToHours(totals)} eligible verified hours · {formatMinutesToHours(Math.max(0, cycle.requiredHours * 60 - totals))} remaining</p>
          {weeks.size > 0 && <table className="w-full text-left text-sm">
            <thead><tr><th>Week of</th><th>Fieldwork</th><th>Simulation</th><th>Eligible hours</th></tr></thead>
            <tbody>{Array.from(weeks).sort(([a], [b]) => a.localeCompare(b)).map(([week, minutes]) => <tr key={week}><td>{week}</td><td>{formatMinutesToHours(minutes.fieldwork)}</td><td>{formatMinutesToHours(minutes.simulation)}</td><td>{formatMinutesToHours(minutes.eligible)}</td></tr>)}</tbody>
          </table>}
        </div>)}
      </section>}
      <div className={asw ? "print:hidden" : undefined}><VerificationTableClient initialEvents={allEvents} tenantSlug={params.tenant} canReview={false} /></div>
    </div>
  );
}
