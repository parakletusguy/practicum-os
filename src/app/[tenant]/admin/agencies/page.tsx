import { requirePortalAccess } from "@/lib/portal-access";
import { db } from "@/lib/db";
import { Building2, MapPin, Phone, Mail } from "lucide-react";
import { AgencyModalClient } from "./agency-modal-client";
import { AgencyCapacityControls } from "./agency-capacity-controls";
import { HostDepartmentsForm } from "./host-departments-form";
import { accreditationDueDate, renewalLabel } from "@/modules/placement-matching/accreditation";
import { hostAgencyTypes } from "@/modules/placement-matching/host-agency-types";
import { ministryCapacityPath } from "@/modules/placement-matching/rsu-ministry-capacity";
import { actionStyle } from "@/components/ui/action-styles";
import { isDemoMode } from "@/lib/runtime-mode";
import Link from "next/link";

interface AgenciesPageProps {
  params: Promise<{
    tenant: string;
  }>;
}

export const dynamic = "force-dynamic";

export default async function AgenciesPage(props: AgenciesPageProps) {
  const params = await props.params;
  const tenantSlug = params.tenant;

  const { tenant } = await requirePortalAccess(tenantSlug, "admin");

  // Placement host agencies
  const partnerAgencies = await db.organisation.findMany({
    where: {
      tenantId: tenant.id,
      orgType: { in: hostAgencyTypes },
    },
    include: {
      departments: { select: { id: true, name: true }, orderBy: { name: "asc" } },
      placementOffers: {
        include: {
          cycle: true,
        },
      },
      _count: { select: { hostedAllocations: true } },
    },
    orderBy: { name: "asc" },
  });

  const activeCycles = await db.practicumCycle.findMany({
    where: { tenantId: tenant.id },
    orderBy: { createdAt: "desc" },
  });
  const capacityCycles = activeCycles.filter((cycle) => cycle.status === "CAPACITY_OPEN").map(({ id, name }) => ({ id, name }));

  const totalSlotsAcrossAgencies = partnerAgencies.reduce(
    (acc, a) => acc + a.placementOffers.reduce((sum, o) => sum + o.totalSlots, 0),
    0
  );
  const accreditedAgencyCount = partnerAgencies.filter((agency) => agency.verificationStatus === "VERIFIED").length;

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Host agencies
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Register host agencies, review their accreditation, and record how many students they can take.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tenantSlug === "rsu" && !isDemoMode() && (
            <Link href={ministryCapacityPath} className={actionStyle("secondary")}>Review ministry responses</Link>
          )}
          <AgencyModalClient tenantSlug={tenantSlug} activeCycles={activeCycles} />
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Registered hosts
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">
            {partnerAgencies.length}
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Placement slots
          </div>
          <div className="text-2xl font-extrabold text-purple-700 mt-1">
            {totalSlotsAcrossAgencies}
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Accredited hosts
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 mt-1">
            {accreditedAgencyCount}
          </div>
        </div>
      </div>

      {/* Agencies Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {partnerAgencies.map((agency) => {
          const totalAgencyCapacity = agency.placementOffers.reduce((sum, o) => sum + o.totalSlots, 0);
          const currentPlacedStudents = agency._count.hostedAllocations;
          const accreditationStatus = agency.verificationStatus === "VERIFIED"
            ? "Accredited"
            : agency.verificationStatus === "SUSPENDED" ? "Suspended" : "Accreditation pending";
          const accreditationColour = agency.verificationStatus === "VERIFIED"
            ? "bg-emerald-50 text-emerald-800 border-emerald-200"
            : "bg-amber-50 text-amber-900 border-amber-200";

          return (
            <div
              key={agency.id}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 border border-purple-100 flex items-center justify-center font-bold">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900 leading-snug">
                        {agency.name}
                      </h3>
                      <div className="text-xs text-slate-500 font-medium">
                        {agency.orgType} • {agency.city}, {agency.country}
                      </div>
                    </div>
                  </div>

                  <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${accreditationColour}`}>
                    {accreditationStatus}
                  </span>
                </div>

                {/* Contact info */}
                <div className="space-y-1.5 text-xs text-slate-600 mt-4 pt-3 border-t border-slate-100">
                  {agency.address && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span className="truncate">{agency.address}</span>
                    </div>
                  )}
                  {agency.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span>{agency.email}</span>
                    </div>
                  )}
                  {agency.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span>{agency.phone}</span>
                    </div>
                  )}
                </div>

                <div className="mt-4 border-t border-slate-100 pt-4">
                  <h4 className="text-sm font-semibold text-slate-900">Departments</h4>
                  {agency.departments.length > 0 ? (
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
                      {agency.departments.map((department) => <li key={department.id}>{department.name}</li>)}
                    </ul>
                  ) : (
                    <p className="mt-1 text-sm text-slate-600">No departments listed.</p>
                  )}
                  <HostDepartmentsForm tenantSlug={tenantSlug} agencyId={agency.id} />
                </div>

                {/* Active Placement Offers */}
                <div className="mt-4 pt-4 border-t border-slate-100">
                  <div className="text-xs font-bold text-slate-700 mb-2">
                    Active Placement Offers:
                  </div>

                  {agency.placementOffers.length === 0 ? (
                    <div className="text-xs text-slate-400 italic">
                      No active offers declared for upcoming cycles.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {agency.placementOffers.map((offer) => (
                        <div
                          key={offer.id}
                          className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                        >
                          <div className="flex items-center justify-between font-semibold text-slate-900">
                            <span>{offer.cycle.name}</span>
                            <span className="text-emerald-700 font-bold">
                              {offer.availableSlots} / {offer.totalSlots} Slots Free
                            </span>
                          </div>

                          <div className="mt-2 flex flex-wrap gap-1">
                            {offer.practiceAreas.map((area, i) => (
                              <span
                                key={i}
                                className="text-[10px] bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded font-medium"
                              >
                                {area}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Footer status */}
              <AgencyCapacityControls tenantSlug={tenantSlug} agencyId={agency.id} status={agency.verificationStatus} cycles={capacityCycles} />
              <div className="mt-3 space-y-1">
                <p className="text-sm text-slate-600">{renewalLabel(accreditationDueDate(agency.settings))}</p>
                <Link href={`/${tenantSlug}/admin/agencies/${agency.id}/accreditation`} className="text-sm font-semibold text-emerald-800 underline">Review accreditation</Link>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">
                  Currently Placed: <strong className="text-slate-900">{currentPlacedStudents} Trainees</strong>
                </span>
                <span className="text-purple-600 font-semibold">
                  Capacity: {totalAgencyCapacity} Total
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
