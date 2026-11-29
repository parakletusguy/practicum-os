import { db } from "@/lib/db";
import { isDemoMode } from "@/lib/runtime-mode";
import { ministryCapacityBatch } from "@/modules/placement-matching/rsu-ministry-capacity";
import { isMinistryBearer, ministryConnectionKey } from "@/modules/placement-matching/rsu-ministry-connection";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const key = ministryConnectionKey();
  if (isDemoMode() || !key) return Response.json({ error: "Capacity intake is unavailable." }, { status: 503 });
  if (!isMinistryBearer(request.headers.get("authorization"), key)) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const body = await request.text();
  if (Buffer.byteLength(body) > 65_536) return Response.json({ error: "Batch too large." }, { status: 413 });
  let input: unknown;
  try {
    input = JSON.parse(body);
  } catch {
    return Response.json({ error: "Invalid form data." }, { status: 400 });
  }
  const batch = ministryCapacityBatch.safeParse(input);
  if (!batch.success) return Response.json({ error: "Invalid form or response data." }, { status: 400 });

  try {
    const tenant = await db.organisation.findFirst({
      where: { slug: "rsu", verificationStatus: "VERIFIED" },
      select: { id: true },
    });
    if (!tenant) return Response.json({ error: "RSU workspace unavailable." }, { status: 503 });

    const { responses } = batch.data;
    if (!responses.length) {
      await db.hostCapacityResponse.findFirst({ where: { tenantId: tenant.id }, select: { id: true } });
      return Response.json({ queued: 0 });
    }
    const { count } = await db.hostCapacityResponse.createMany({
      data: responses.map(({ id, submittedAt, ...response }) => ({
        ...response, tenantId: tenant.id, sourceId: id, submittedAt: new Date(submittedAt),
      })),
      skipDuplicates: true,
    });
    return Response.json({ queued: count });
  } catch {
    return Response.json({ error: "Could not save capacity responses. Retry shortly." }, { status: 503 });
  }
}
