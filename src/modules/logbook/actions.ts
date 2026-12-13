"use server";

import { publishedEvent } from "@/modules/logbook/published-events";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { Prisma, PracticeScopeLevel, VerificationStatus, AlertType, AlertSeverity } from "@prisma/client";
import { evaluateScopeGuard } from "@/modules/scope-guard/policy";
import { generateEventChecksum, validateClientDeidentification } from "@/modules/evidence-vault/sanitizer";
import { isEvidencePathForAllocation } from "@/modules/evidence-vault/evidence-path";
import { AuthenticationError, AuthorizationError, requireTenantRole } from "@/lib/authz";
import { fieldSupervisorScope } from "@/lib/record-access";
import { isDemoMode } from "@/lib/runtime-mode";
import { queueInitialAlertNotification } from "@/modules/notifications/email-delivery";
import { aswCompetencies, aswWeekStart, isAswCycle } from "@/modules/practicum-core/asw";
import { sanitizeTextForPII } from "@/modules/needs-matching/types";
import { z } from "zod";

const aswDetailsSchema = z.object({
  practiceType: z.enum(["FIELDWORK", "SIMULATION"]),
  participation: z.enum(["O", "A", "P"]),
  breakMinutes: z.number().int().min(0),
  reference: z.string().trim().toUpperCase().regex(/^W(?!0+-)\d{2,3}-E[1-9]\d{0,3}$/)
    .transform(reference => reference.replace(/^W0(\d{2}-)/, "W$1")),
  nextAction: z.string().trim().min(1).max(1000),
});



export async function createPracticeEventAction(data: {
  tenantSlug: string;
  allocationId: string;
  eventDate: string;
  startTime: string; // "09:00"
  endTime: string;   // "17:00"
  category: string;
  clientRef: string;
  activityTitle: string;
  activityDescription: string;
  criticalReflection: string;
  competenciesTagged: string[];
  scopeLevel: PracticeScopeLevel;
  evidenceUrl?: string;
  submissionId?: string;
  correctionId?: string;
  asw?: z.input<typeof aswDetailsSchema>;
}) {
  try {
    if (data.submissionId && !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(data.submissionId)) {
      return { success: false, error: "Invalid logbook submission reference." };
    }
    const allocation = await db.placementAllocation.findFirst({
      where: {
        id: data.allocationId,
        status: "ACTIVE",
        cycle: { tenant: { slug: data.tenantSlug }, status: "ACTIVE" },
      },
      select: { id: true, studentPersonId: true, cycle: { select: { eGuideConfig: true, startDate: true, endDate: true, tenantId: true } } },
    });
    if (!allocation) {
      return { success: false, error: "Placement allocation not found for this institution." };
    }

    if (!isDemoMode()) {
      const { actor } = await requireTenantRole(data.tenantSlug, ["STUDENT"]);
      if (actor.id !== allocation.studentPersonId) {
        throw new AuthorizationError("You may only create practice events for your own placement.");
      }
    }

    const asw = isAswCycle(allocation.cycle.eGuideConfig);
    if (asw && isDemoMode()) return { success: false, error: "Sign in to the RSU workspace to save ASW entries." };
    const details = aswDetailsSchema.safeParse(data.asw);
    const eventDate = new Date(data.eventDate);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data.eventDate) || !Number.isFinite(eventDate.getTime()) || eventDate.toISOString().slice(0, 10) !== data.eventDate) {
      return { success: false, error: "Enter a valid activity date." };
    }
    if (asw && (!details.success || data.evidenceUrl || !data.activityTitle.trim() || !data.activityDescription.trim() || !data.criticalReflection.trim() ||
      !data.competenciesTagged.length || data.competenciesTagged.some(code => !aswCompetencies.some(item => item.code === code)))) {
      return { success: false, error: "Enter the ASW activity details, at least one competency, and a logbook reference such as W03-E2. Use text only." };
    }
    if (!asw && (data.asw || data.correctionId)) return { success: false, error: "This placement uses the standard logbook." };
    const aswActivity = asw && details.success ? details.data : null;
    if (aswActivity && (data.eventDate < allocation.cycle.startDate.toISOString().slice(0, 10) || data.eventDate > allocation.cycle.endDate.toISOString().slice(0, 10))) {
      return { success: false, error: "Use an activity date within your practicum cycle." };
    }
    if (aswActivity && sanitizeTextForPII([data.activityTitle, data.activityDescription, data.criticalReflection, aswActivity.nextAction].join(" ")).redactedCount) {
      return { success: false, error: "Remove personal contact and identification details from the ASW learning record." };
    }

    const evidencePath = data.evidenceUrl?.trim();
    if (evidencePath && !isEvidencePathForAllocation(evidencePath, allocation.id)) {
      return { success: false, error: "Evidence attachment is not valid for this placement." };
    }

    // 1. Calculate duration in minutes
    const [startH, startM] = data.startTime.split(":").map(Number);
    const [endH, endM] = data.endTime.split(":").map(Number);
    const totalMinutes = (endH * 60 + endM) - (startH * 60 + startM);
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(data.startTime) ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(data.endTime) || totalMinutes <= 0) {
      return { success: false, error: "Enter a valid end time later than the start time on the same day." };
    }

    const netMinutes = totalMinutes - (aswActivity?.breakMinutes ?? 0);
    if (netMinutes <= 0) return { success: false, error: "Breaks must leave some approved activity time." };

    const deidentResult = aswActivity ? { valid: true, sanitizedRef: null, warning: undefined } : validateClientDeidentification(data.clientRef);
    if (!deidentResult.valid) {
      return { success: false, error: deidentResult.warning };
    }

    // 3. Evaluate ScopeGuard clinical safety policy
    const scopeCheck = evaluateScopeGuard(data.activityTitle, data.category, data.scopeLevel);

    if (!scopeCheck.allowed) {
      const alertFields = {
          allocationId: allocation.id,
          alertType: AlertType.SCOPE_GUARD_FLAG,
          severity: scopeCheck.violationSeverity === "HIGH" ? AlertSeverity.HIGH : AlertSeverity.MEDIUM,
          title: `ScopeGuard blocked: ${data.activityTitle}`,
          description: `A trainee attempted an activity requiring ${scopeCheck.rule?.allowedScope} as ${data.scopeLevel}. ${scopeCheck.rule?.rationale}`,
      };
      const alert = data.submissionId
        ? await db.earlyWarningAlert.upsert({
          where: { id: data.submissionId, allocationId: allocation.id },
          create: { id: data.submissionId, ...alertFields },
          update: {},
        })
        : await db.earlyWarningAlert.create({ data: alertFields });
      if (!isDemoMode()) await queueInitialAlertNotification(alert.id);

      return {
        success: false,
        error: `This activity requires ${scopeCheck.rule?.allowedScope?.replace("_", " ").toLowerCase()}. Your supervisor has been notified.`,
      };
    }

    // 4. Generate SHA-256 tamper checksum
    const tamperChecksum = generateEventChecksum({
      allocationId: data.allocationId,
      eventDate: data.eventDate,
      startTime: data.startTime,
      endTime: data.endTime,
      verifiedMinutes: netMinutes,
      activityTitle: data.activityTitle,
      activityDescription: data.activityDescription,
      criticalReflection: data.criticalReflection,
      ...(aswActivity ? { activityDetails: [aswActivity, data.category, data.scopeLevel, data.competenciesTagged] } : {}),
    });

    // 5. Create PracticeEvent record
    const eventData = {
        allocationId: allocation.id,
        eventDate,
        startTime: data.startTime,
        endTime: data.endTime,
        verifiedMinutes: netMinutes,
        category: data.category,
        clientRef: deidentResult.sanitizedRef,
        activityTitle: data.activityTitle,
        activityDescription: data.activityDescription,
        criticalReflection: data.criticalReflection,
        competenciesTagged: data.competenciesTagged,
        scopeLevel: data.scopeLevel,
        evidenceUrl: evidencePath || null,
        evidenceSanitized: true,
        verificationStatus: VerificationStatus.PENDING,
        tamperChecksum,
        ...(aswActivity ? { aswActivity } : {}),
    };
    let event;
    try {
      if (data.correctionId) {
        const correctedId = data.correctionId;
        event = await db.$transaction(async (tx) => {
          const original = await tx.practiceEvent.findFirst({ where: { id: correctedId, allocationId: allocation.id } });
          if (!original?.aswActivity || (original.aswActivity as { reference?: string }).reference !== aswActivity?.reference) {
            throw new Error("Keep the original logbook reference when correcting an entry.");
          }
          if (original.verificationStatus === "PENDING" && original.tamperChecksum === tamperChecksum) return original;
          const updated = await tx.practiceEvent.updateMany({
            where: { id: correctedId, allocationId: allocation.id, verificationStatus: "QUERIED", updatedAt: original.updatedAt },
            data: { ...eventData, aswSubmittedAt: null, verifiedAt: null },
          });
          if (!updated.count) throw new Error("Only entries returned for correction can be edited.");
          await tx.auditLog.create({ data: { tenantId: allocation.cycle.tenantId, actorPersonId: allocation.studentPersonId,
            actionType: "ASW_ENTRY_CORRECTED", resourceType: "PracticeEvent", resourceId: correctedId,
            beforeState: { checksum: original.tamperChecksum }, afterState: { checksum: tamperChecksum },
          } });
          return tx.practiceEvent.findUniqueOrThrow({ where: { id: correctedId } });
        });
      } else {
        event = await db.practiceEvent.create({ data: { ...eventData, id: data.submissionId } });
      }
    } catch (error) {
      if (!data.submissionId || !(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
      event = await db.practiceEvent.findUnique({
        where: {
          id: data.submissionId,
          allocationId: allocation.id,
          tamperChecksum,
          category: data.category,
          clientRef: deidentResult.sanitizedRef,
          evidenceUrl: evidencePath || null,
          scopeLevel: data.scopeLevel,
          competenciesTagged: { equals: data.competenciesTagged },
        },
      });
      if (!event) return { success: false, error: aswActivity ? "This logbook reference already exists for your placement. Check the recorded activity before entering it again." : "This submission reference was already used. Open the logbook to check its status." };
    }

    revalidatePath(`/${data.tenantSlug}/student/logbook`);
    revalidatePath(`/${data.tenantSlug}/student`);
    revalidatePath(`/${data.tenantSlug}/admin/logbook`);
    revalidatePath(`/${data.tenantSlug}/admin`);

    return {
      success: true,
      event,
      scopeWarning: null,
      message: aswActivity ? "Activity saved. Submit the week when its entries are ready." : `Practice Event logged (${(netMinutes / 60).toFixed(1)} hrs). Submitted for Field Supervisor verification.`,
    };
  } catch (error: any) {
    if (error instanceof AuthenticationError || error instanceof AuthorizationError) {
      return { success: false, error: error.message };
    }
    console.error("Failed to create practice event:", error);
    return { success: false, error: error.message };
  }
}

export async function submitAswWeekAction(tenantSlug: string, allocationId: string, week: string, eventIds: string[]) {
  try {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(week) || !eventIds.length || new Set(eventIds).size !== eventIds.length) throw new Error("Select a week with saved ASW entries.");
    const start = new Date(week);
    if (!Number.isFinite(start.getTime()) || aswWeekStart(start) !== week) throw new Error("Invalid week start.");
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 7);
    const authorization = await requireTenantRole(tenantSlug, ["STUDENT"]);
    await db.$transaction(async tx => {
      const allocation = await tx.placementAllocation.findFirst({
        where: { id: allocationId, status: "ACTIVE", studentPersonId: authorization.actor.id,
          cycle: { status: "ACTIVE", tenant: { slug: tenantSlug } } },
        select: { studentPersonId: true, fieldSupervisorId: true, cycle: { select: { tenantId: true, eGuideConfig: true } } },
      });
      if (!allocation?.fieldSupervisorId || !isAswCycle(allocation.cycle.eGuideConfig)) throw new Error("An active ASW placement with an assigned supervisor is required.");
      const where = { allocationId, id: { in: eventIds }, eventDate: { gte: start, lt: end }, aswActivity: { not: Prisma.DbNull } } satisfies Prisma.PracticeEventWhereInput;
      const count = await tx.practiceEvent.count({ where });
      if (count !== eventIds.length) throw new Error("Refresh the logbook before submitting this week.");
      const updated = await tx.practiceEvent.updateMany({ where: { ...where, aswSubmittedAt: null, verificationStatus: "PENDING" }, data: { aswSubmittedAt: new Date() } });
      if (updated.count) await tx.auditLog.create({ data: { tenantId: allocation.cycle.tenantId, actorPersonId: allocation.studentPersonId,
        actionType: "ASW_WEEK_SUBMITTED", resourceType: "PlacementAllocation", resourceId: allocationId, afterState: { week, entryCount: updated.count },
      } });
    });
    revalidatePath(`/${tenantSlug}/student/logbook`);
    revalidatePath(`/${tenantSlug}/field/verifications`);
    revalidatePath(`/${tenantSlug}/field`);
    revalidatePath(`/${tenantSlug}/admin/logbook`);
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Unable to submit the week." };
  }
}

export async function verifyPracticeEventAction(data: {
  tenantSlug: string;
  eventId: string;
  status: VerificationStatus;
  supervisorNotes?: string;
}) {
  try {
    if (data.status === VerificationStatus.PENDING || !Object.values(VerificationStatus).includes(data.status)) {
      return { success: false, error: "Invalid verification status." };
    }
    const authorization = isDemoMode() ? null : await requireTenantRole(data.tenantSlug, ["FIELD_SUPERVISOR"]);
    const where = {
      id: data.eventId,
      verificationStatus: VerificationStatus.PENDING,
      ...publishedEvent,
      allocation: { AND: [
        { cycle: { tenant: { slug: data.tenantSlug }, status: { in: ["ACTIVE", "ASSESSMENT"] } } },
        authorization ? fieldSupervisorScope(authorization.actor.id, authorization.tenant.id) : {},
      ] },
    } satisfies Prisma.PracticeEventWhereInput;
    const existingEvent = await db.practiceEvent.findFirst({
      where,
      select: {
        id: true,
        verificationStatus: true,
        supervisorNotes: true,
        aswActivity: true,
        allocation: { select: { fieldSupervisorId: true, cycle: { select: { tenantId: true } } } },
      },
    });
    if (!existingEvent) {
      return { success: false, error: "Practice event not found for this institution." };
    }
    if (existingEvent.aswActivity && !authorization) return { success: false, error: "Sign in to the RSU workspace to verify ASW entries." };
    if (existingEvent.aswActivity && !data.supervisorNotes?.trim()) return { success: false, error: "Record what you observed, reviewed or discussed, and any correction needed." };
    if (existingEvent.aswActivity && sanitizeTextForPII(data.supervisorNotes ?? "").redactedCount) return { success: false, error: "Remove personal contact and identification details from the feedback." };
    const actorPersonId = authorization?.actor.id ?? existingEvent.allocation.fieldSupervisorId;
    const event = await db.$transaction(async (tx) => {
      const updated = await tx.practiceEvent.updateMany({
        where,
        data: {
          verificationStatus: data.status,
          supervisorNotes: data.supervisorNotes || null,
          verifiedAt: data.status === VerificationStatus.VERIFIED ? new Date() : null,
        },
      });
      if (updated.count !== 1) throw new Error("This event changed. Refresh before verifying.");
      await tx.auditLog.create({
        data: {
          tenantId: existingEvent.allocation.cycle.tenantId,
          actorPersonId,
          actionType: `PRACTICE_EVENT_${data.status}`,
          resourceType: "PracticeEvent",
          resourceId: existingEvent.id,
          beforeState: { status: existingEvent.verificationStatus, supervisorNotes: existingEvent.supervisorNotes },
          afterState: { status: data.status, supervisorNotes: data.supervisorNotes || null },
        },
      });
      return tx.practiceEvent.findUniqueOrThrow({ where: { id: existingEvent.id } });
    });

    revalidatePath(`/${data.tenantSlug}/student/logbook`);
    revalidatePath(`/${data.tenantSlug}/student`);
    revalidatePath(`/${data.tenantSlug}/student/dna`);
    revalidatePath(`/${data.tenantSlug}/field`);
    revalidatePath(`/${data.tenantSlug}/field/verifications`);
    revalidatePath(`/${data.tenantSlug}/admin/logbook`);
    revalidatePath(`/${data.tenantSlug}/admin`);

    return { success: true, event, message: `Practice event updated to ${data.status}.` };
  } catch (error: any) {
    if (error instanceof AuthenticationError || error instanceof AuthorizationError) {
      return { success: false, error: error.message };
    }
    console.error("Failed to verify practice event:", error);
    return { success: false, error: error.message };
  }
}
