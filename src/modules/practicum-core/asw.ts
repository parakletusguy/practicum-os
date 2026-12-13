export const ASW_EDITION = "ASW_RIVERS_STATE_2026_12";

export const aswCompetencies = [
  { code: "C1", title: "Professional conduct" },
  { code: "C2", title: "Communication and inclusion" },
  { code: "C3", title: "Safeguarding" },
  { code: "C4", title: "Referral support" },
  { code: "C5", title: "Documentation" },
  { code: "C6", title: "Community engagement" },
  { code: "C7", title: "Reflective practice" },
];

export const aswDocuments = {
  handbook: { filename: "ASW_Practicum_Handbook_Crayon_Cover.pdf", label: "Practicum handbook" },
  logbook: { filename: "ASW_Fieldwork_Practicum_Logbook_Rivers_State.pdf", label: "Printable logbook" },
  "logbook-crayon": { filename: "ASW_Fieldwork_Practicum_Logbook_Crayon_Cover.pdf", label: "Printable logbook with illustrated cover" },
};

export function isAswCycle(config: unknown): boolean {
  return !!config && typeof config === "object" && "programmeEdition" in config && config.programmeEdition === ASW_EDITION;
}

export function countsTowardsRequiredHours(config: unknown, practiceType: string | null | undefined): boolean {
  if (practiceType !== "SIMULATION" || !isAswCycle(config)) return true;
  return (config as { countSimulationHours?: boolean }).countSimulationHours === true;
}

export function eligibleVerifiedMinutes(events: { verificationStatus: string; aswActivity?: unknown; verifiedMinutes: number }[], config: unknown): number {
  return events.reduce((total, event) => {
    const details = event.aswActivity as Partial<AswActivity> | null | undefined;
    return total + (event.verificationStatus === "VERIFIED" && countsTowardsRequiredHours(config, details?.practiceType) ? event.verifiedMinutes : 0);
  }, 0);
}

export function aswWeekStart(date: Date): string {
  const week = new Date(date);
  week.setUTCDate(week.getUTCDate() - (week.getUTCDay() + 6) % 7);
  return week.toISOString().slice(0, 10);
}

export const aswParticipationLabels = { O: "Observed", A: "Assisted", P: "Performed" };

export type AswActivity = {
  practiceType: "FIELDWORK" | "SIMULATION";
  participation: keyof typeof aswParticipationLabels;
  breakMinutes: number;
  reference: string;
  nextAction: string;
};

export const aswRatingLabels = {
  "1": "Requires substantial coaching", "2": "Developing", "3": "Meets expectations", "4": "Consistently meets expectations", NO: "Not observed",
};

export type AswRating = keyof typeof aswRatingLabels;

export function readAswRubric(value: unknown) {
  if (!value || typeof value !== "object" || !("kind" in value) || value.kind !== "ASW_RUBRIC" || !("ratings" in value) || !value.ratings || typeof value.ratings !== "object") return null;
  const ratings = value.ratings as Record<string, { rating?: unknown; note?: unknown }>;
  if (Object.keys(ratings).length !== aswCompetencies.length) return null;
  let points = 0;
  let observed = 0;
  for (const { code } of aswCompetencies) {
    const item = ratings[code];
    if (!item || typeof item.rating !== "string" || !Object.hasOwn(aswRatingLabels, item.rating) || typeof item.note !== "string" || !item.note.trim() || item.note.length > 1000) return null;
    if (item.rating !== "NO") { points += Number(item.rating); observed++; }
  }
  return { complete: observed === aswCompetencies.length, score: observed ? Math.round(points / (observed * 4) * 1000) / 10 : 0 };
}
