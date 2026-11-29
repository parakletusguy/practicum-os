import { requirePortalAccess } from "@/lib/portal-access";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { AlertTriageClient } from "@/app/[tenant]/faculty/alerts/alert-triage-client";
import { ShieldAlert } from "lucide-react";

export default async function AdminAlertsPage(
  props: {
    params: Promise<{ tenant: string }>;
  }
) {
  const params = await props.params;
  const { tenant } = await requirePortalAccess(params.tenant, "admin");

  const cycle = await prisma.practicumCycle.findFirst({
    where: { tenantId: tenant.id },
    orderBy: { createdAt: "desc" },
    include: {
      allocations: {
        include: {
          hostOrg: true,
          fieldSupervisor: true,
          cohortStudent: {
            include: { person: true },
          },
          earlyWarningAlerts: {
            orderBy: { createdAt: "desc" },
          },
        },
      },
    },
  });

  if (!cycle) {
    notFound();
  }

  const allAlerts = cycle.allocations.flatMap((alloc) =>
    alloc.earlyWarningAlerts.map((alert) => ({
      id: alert.id,
      alertType: alert.alertType,
      severity: alert.severity,
      title: alert.title,
      description: alert.description,
      isResolved: alert.isResolved,
      resolvedAt: alert.resolvedAt,
      resolutionNotes: alert.resolutionNotes,
      createdAt: alert.createdAt,
      studentName: `${alloc.cohortStudent.person.firstName} ${alloc.cohortStudent.person.lastName}`,
      matricNumber: alloc.cohortStudent.matricNumber,
      agencyName: alloc.hostOrg.name,
      fieldSupervisorName: alloc.fieldSupervisor
        ? `${alloc.fieldSupervisor.firstName} ${alloc.fieldSupervisor.lastName}`
        : undefined,
      allocationId: alloc.id,
    }))
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Student alerts
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Follow up on missed supervision, gaps in logbook entries, and placement concerns.
        </p>
      </div>

      <AlertTriageClient
        initialAlerts={allAlerts}
        cycleId={cycle.id}
        tenantSlug={params.tenant}
      />
    </div>
  );
}
