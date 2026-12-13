import type { Prisma } from "@prisma/client";
import type { GradeScores } from "./formula";
import { currentPracticeReports, reportPayload } from "./practice-report";
import { eligibleVerifiedMinutes, isAswCycle, readAswRubric } from "@/modules/practicum-core/asw";

type GradingAssessment = {
  id: string;
  stage: string;
  evaluatorType: string;
  evaluatorPersonId: string;
  rubricPayload: Prisma.JsonValue;
  totalScore: number;
  maxScore: number;
};

export function getAssessmentScores(allocation: {
  fieldSupervisorId: string | null;
  academicSupervisorId: string | null;
  practiceEvents: { verificationStatus: string; verifiedMinutes: number; aswActivity?: Prisma.JsonValue }[];
  assessments: GradingAssessment[];
} | null, requiredHours: number, config?: unknown): GradeScores {
  if (!allocation) return { fieldEval: null, academicEval: null, logbookHours: null, reports: null };
  const assessmentScore = (type: string, evaluatorId: string | null) => {
    const result = allocation.assessments.find((item) =>
      item.stage === "FINAL" && item.evaluatorType === type &&
      item.evaluatorPersonId === evaluatorId && reportPayload(item.rubricPayload).kind !== "PRACTICE_REPORT_REVIEW",
    );
    if (isAswCycle(config) && !readAswRubric(result?.rubricPayload)?.complete) return null;
    return result && result.maxScore > 0 ? result.totalScore / result.maxScore * 100 : null;
  };
  const verifiedMinutes = eligibleVerifiedMinutes(allocation.practiceEvents, config);
  const reports = currentPracticeReports(allocation.assessments);
  const reviewed = reports.every(({ review }) => review && review.evaluatorPersonId === allocation.academicSupervisorId && review.maxScore > 0);
  return {
    fieldEval: assessmentScore("FIELD_SUPERVISOR", allocation.fieldSupervisorId),
    academicEval: assessmentScore("ACADEMIC_SUPERVISOR", allocation.academicSupervisorId),
    logbookHours: Math.min(100, verifiedMinutes / (requiredHours * 60) * 100),
    reports: reviewed ? reports.reduce((sum, { review }) => sum + review!.totalScore / review!.maxScore * 100, 0) / reports.length : null,
  };
}
