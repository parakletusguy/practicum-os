import { fieldSupervisorScope } from "@/lib/record-access";
import { requirePortalAccess } from "@/lib/portal-access";
import { prisma } from "@/lib/db";
import { RubricFormClient } from "./rubric-form-client";
import { isAswCycle, readAswRubric } from "@/modules/practicum-core/asw";
import { Award, ShieldCheck } from "lucide-react";

export default async function FieldEvaluationsPage(
  props: {
    params: Promise<{ tenant: string }>;
  }
) {
  const params = await props.params;
  const { actor, tenant } = await requirePortalAccess(params.tenant, "field");

  const fieldSupervisor = await prisma.person.findUnique({
    where: { id: actor.id },
    include: {
      fieldSupervisedAllocations: {
        where: fieldSupervisorScope(actor.id, tenant.id),
        include: {
          cohortStudent: {
            include: { person: true },
          },
          hostOrg: true,
          cycle: { select: { eGuideConfig: true } },
          assessments: {
            where: { evaluatorType: "FIELD_SUPERVISOR" },
            orderBy: { submittedAt: "desc" },
          },
        },
      },
    },
  });

  const allocations = fieldSupervisor?.fieldSupervisedAllocations || [];

  const traineeOptions = allocations.map((a) => ({
    allocationId: a.id,
    cycleId: a.cycleId,
    asw: isAswCycle(a.cycle.eGuideConfig),
    studentName: `${a.cohortStudent.person.firstName} ${a.cohortStudent.person.lastName}`,
    matricNumber: a.cohortStudent.matricNumber,
    agencyName: a.hostOrg.name,
    existingAssessments: a.assessments.map((sub) => ({
      stage: sub.stage,
      totalScore: sub.totalScore,
      incomplete: readAswRubric(sub.rubricPayload)?.complete === false,
      submittedAt: sub.submittedAt,
    })),
  }));

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 uppercase tracking-wider mb-1">
          <Award className="w-4 h-4 text-emerald-600" />
          Field Practice Assessment Desk
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Clinical Competency Evaluation & Grading Rubric
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Complete the assigned programme rubric at midpoint and final practicum milestones.
        </p>
      </div>

      <RubricFormClient
        trainees={traineeOptions}
        evaluatorPersonId={fieldSupervisor?.id || ""}
        evaluatorType="FIELD_SUPERVISOR"
        tenantSlug={params.tenant}
      />
    </div>
  );
}
