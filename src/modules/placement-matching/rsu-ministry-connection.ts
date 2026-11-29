import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { ministryFormId } from "./rsu-ministry-capacity";

export function ministryConnectionKey() {
  const secret = process.env.RSU_INTAKE_SECRET;
  if (!secret) return null;
  return createHmac("sha256", secret).update(`rsu-ministry-capacity:v1:${ministryFormId}`).digest("hex");
}

export function isMinistryBearer(header: string | null, key: string) {
  if (!header || !/^Bearer [a-f0-9]{64}$/.test(header)) return false;
  return timingSafeEqual(Buffer.from(header.slice(7), "hex"), Buffer.from(key, "hex"));
}
