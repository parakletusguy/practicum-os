export const siteUrl = "https://pos.sweepacademy.org";
export const legacySiteUrl = "https://practicum-os.vercel.app";

export function usesProductionSiteUrl(origin: string) {
  return origin === siteUrl || origin === legacySiteUrl;
}
