import { afterEach, describe, expect, it, vi } from "vitest";
import { hasTrustedBrowserOrigin } from "@/lib/request-security";
import { legacySiteUrl, siteUrl } from "@/lib/site-url";

function upload(url: string, origin: string) {
  return new Request(new URL("/api/storage/upload", url), {
    method: "POST",
    headers: { Origin: origin, Host: new URL(url).host },
  });
}

afterEach(() => vi.unstubAllEnvs());

describe("evidence uploads during the domain transition", () => {
  it.each([legacySiteUrl, siteUrl])("allows same-host writes on both domains with %s configured", (configured) => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", configured);
    expect(hasTrustedBrowserOrigin(upload(siteUrl, siteUrl))).toBe(true);
    expect(hasTrustedBrowserOrigin(upload(legacySiteUrl, legacySiteUrl))).toBe(true);
    expect(hasTrustedBrowserOrigin(upload(siteUrl, legacySiteUrl))).toBe(false);
    expect(hasTrustedBrowserOrigin(upload(legacySiteUrl, siteUrl))).toBe(false);
    expect(hasTrustedBrowserOrigin(upload(siteUrl, "https://sweepacademy.org"))).toBe(false);
  });

  it("retains a configured local origin", () => {
    const local = "http://localhost:4173";
    vi.stubEnv("NEXT_PUBLIC_APP_URL", local);
    expect(hasTrustedBrowserOrigin(upload(local, local))).toBe(true);
    expect(hasTrustedBrowserOrigin(upload(local, siteUrl))).toBe(false);
  });
});
