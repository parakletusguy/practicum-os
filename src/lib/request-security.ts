import { usesProductionSiteUrl } from "@/lib/site-url";

/**
 * Route Handlers do not receive Server Actions' built-in Origin/Host check.
 * Cookie-authenticated browser writes therefore require a configured canonical
 * origin in production.
 */
export function hasTrustedBrowserOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const appOrigin = process.env.NEXT_PUBLIC_APP_URL;

  if (!origin || !appOrigin) return false;

  try {
    const source = new URL(origin);
    const configured = new URL(appOrigin);
    if (!usesProductionSiteUrl(configured.origin)) return source.origin === configured.origin;

    const requestHost = request.headers.get("host") ?? new URL(request.url).host;
    return usesProductionSiteUrl(source.origin) && source.host === requestHost;
  } catch {
    return false;
  }
}
