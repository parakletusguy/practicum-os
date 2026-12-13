import { requirePortalAccess } from "@/lib/portal-access";
import { prisma } from "@/lib/db";
import { RubricFormClient } from "@/app/[tenant]/field/evaluations/rubric-form-client";
import { Award, GraduationCap } from "lucide-react";
import { isAswCycle, readAswRubric } from "@/modules/practicum-core/asw";

export default async function FacultyEvaluationsPage(
  props: {
    params: Promise<{ tenant: string }>;
  }
) {
  const params = await props.params;
  const { actor, tenant } = await requirePortalAccess(params.tenant, "faculty");

  const faculty = await prisma.person.findUnique({
    where: { id: actor.id },
    include: {
      academicSupervisedAllocations: {
        where: { cycle: { tenantId: tenant.id } },
        include: {
          cohortStudent: {
            include: { person: true },
          },
          hostOrg: true,
          cycle: { select: { eGuideConfig: true } },
          assessments: {
            where: { evaluatorType: "ACADEMIC_SUPERVISOR" },
            orderBy: { submittedAt: "desc" },
          },
        },
      },
    },
  });

  const allocations = faculty?.academicSupervisedAllocations || [];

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
        <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1">
          <GraduationCap className="w-4 h-4 text-blue-600" />
          Academic Performance Assessment Desk
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          University Faculty Assessment Rubric
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Evaluate theory-to-practice integration, reflective logbook analysis, case formulation depth, and overall academic rigor.
        </p>
      </div>

      <RubricFormClient
        trainees={traineeOptions}
        evaluatorPersonId={faculty?.id || ""}
        evaluatorType="ACADEMIC_SUPERVISOR"
        tenantSlug={params.tenant}
      />
    </div>
  );
}
