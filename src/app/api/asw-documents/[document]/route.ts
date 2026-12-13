import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { AuthenticationError, AuthorizationError, requireTenantRole } from "@/lib/authz";
import { db } from "@/lib/db";
import { getSupabasePublicConfig } from "@/lib/runtime-mode";
import { ASW_EDITION, aswDocuments } from "@/modules/practicum-core/asw";

export async function GET(_request: Request, { params }: { params: Promise<{ document: string }> }) {
  const { document } = await params;
  const headers = { "Cache-Control": "private, no-store" };
  if (!Object.hasOwn(aswDocuments, document)) return new NextResponse(null, { status: 404, headers });
  try {
    const { actor, tenant } = await requireTenantRole("rsu", ["STUDENT", "FIELD_SUPERVISOR", "ACADEMIC_SUPERVISOR", "COORDINATOR", "INSTITUTION_ADMIN"]);
    const membership = await db.orgMembership.findFirst({ where: { personId: actor.id, organisationId: tenant.id, status: "ACTIVE", role: { in: ["COORDINATOR", "INSTITUTION_ADMIN"] } }, select: { id: true } });
    const cycle = { tenantId: tenant.id, eGuideConfig: { path: ["programmeEdition"], equals: ASW_EDITION } };
    const assigned = membership || await db.cohortStudent.findFirst({ where: { personId: actor.id, cycle }, select: { id: true } }) ||
      await db.placementAllocation.findFirst({ where: { cycle, OR: [{ fieldSupervisorId: actor.id }, { academicSupervisorId: actor.id }] }, select: { id: true } });
    if (!assigned) return new NextResponse(null, { status: 404, headers });

    const config = getSupabasePublicConfig();
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!config || !serviceKey) return NextResponse.json({ error: "Download storage is unavailable." }, { status: 503, headers });
    const { filename } = aswDocuments[document as keyof typeof aswDocuments];
    const supabase = createClient(config.url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await supabase.storage.from("asw-programme-documents").createSignedUrl(`${ASW_EDITION}/${filename}`, 60, { download: filename });
    if (error || !data?.signedUrl) return NextResponse.json({ error: "This partner-review PDF is unavailable." }, { status: 503, headers });
    return NextResponse.redirect(data.signedUrl, { headers });
  } catch (error) {
    if (error instanceof AuthenticationError) return new NextResponse(null, { status: 401, headers });
    if (error instanceof AuthorizationError) return new NextResponse(null, { status: 404, headers });
    console.error("ASW document download failed:", error);
    return new NextResponse(null, { status: 500, headers });
  }
}
