"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireTenantRole } from "@/lib/authz";
import { db } from "@/lib/db";
import { isDemoMode } from "@/lib/runtime-mode";
import { ministryCapacityPath } from "./rsu-ministry-capacity";
import { ministryConnectionKey } from "./rsu-ministry-connection";

const reviewSchema = z.object({
  responseId: z.string().uuid(),
  status: z.enum(["REVIEWED", "DISMISSED"]),
});

export async function reviewMinistryResponseAction(_state: string, form: FormData): Promise<string> {
  const input = reviewSchema.safeParse(Object.fromEntries(form));
  if (isDemoMode() || !input.success) return "Choose a response and a review decision.";

  try {
    const { actor, tenant } = await requireTenantRole("rsu", ["COORDINATOR", "INSTITUTION_ADMIN"]);
    const { responseId, status } = input.data;
    const saved = await db.$transaction(async (tx) => {
      const updated = await tx.hostCapacityResponse.updateMany({
        where: { id: responseId, tenantId: tenant.id, status: "PENDING" },
        data: { status, reviewedAt: new Date() },
      });
      if (!updated.count) return false;
      await tx.auditLog.create({ data: {
        tenantId: tenant.id,
        actorPersonId: actor.id,
        actionType: status === "REVIEWED" ? "HOST_CAPACITY_REVIEWED" : "HOST_CAPACITY_DISMISSED",
        resourceType: "HostCapacityResponse",
        resourceId: responseId,
        afterState: { status },
      } });
      return true;
    });
    revalidatePath(ministryCapacityPath);
    return saved ? "" : "This response has already been reviewed or is unavailable.";
  } catch {
    return "Could not save the review. Refresh and try again.";
  }
}

export async function getMinistrySetupKeyAction() {
  if (!isDemoMode()) {
    try {
      await requireTenantRole("rsu", ["INSTITUTION_ADMIN"]);
      return ministryConnectionKey();
    } catch {
      return null;
    }
  }
  return null;
}
