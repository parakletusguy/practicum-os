import { describe, expect, it } from "vitest";
import { ASW_EDITION, aswCompetencies, aswWeekStart, eligibleVerifiedMinutes, isAswCycle, readAswRubric } from "@/modules/practicum-core/asw";
import { generateEventChecksum } from "@/modules/evidence-vault/sanitizer";

describe("Rivers State ASW edition", () => {
  it("uses a stable Monday week even across a year boundary", () => {
    expect(aswWeekStart(new Date("2027-01-03"))).toBe("2026-12-28");
    expect(aswWeekStart(new Date("2027-01-04"))).toBe("2027-01-04");
  });

  it("counts verified simulation only under the ASW cohort policy and retains legacy credit", () => {
    const fieldwork = { verificationStatus: "VERIFIED", aswActivity: { practiceType: "FIELDWORK" }, verifiedMinutes: 90 };
    const simulation = { verificationStatus: "VERIFIED", aswActivity: { practiceType: "SIMULATION" }, verifiedMinutes: 60 };
    const pending = { ...fieldwork, verificationStatus: "PENDING" };
    const legacy = { verificationStatus: "VERIFIED", verifiedMinutes: 30 };
    const config = { programmeEdition: ASW_EDITION };
    expect(isAswCycle(null)).toBe(false);
    expect(eligibleVerifiedMinutes([legacy], null)).toBe(30);
    expect(eligibleVerifiedMinutes([fieldwork, simulation, pending], config)).toBe(90);
    expect(eligibleVerifiedMinutes([fieldwork, simulation, pending], { ...config, countSimulationHours: true })).toBe(150);
  });

  it("records Not Observed without counting it as a failing rating", () => {
    const ratings = Object.fromEntries(aswCompetencies.map(({ code }) => [code, { rating: "3", note: "Observed on W03-E2" }]));
    const rubric = { kind: "ASW_RUBRIC", ratings };
    expect(readAswRubric(rubric)).toEqual({ complete: true, score: 75 });
    ratings.C1 = { rating: "NO", note: "Arrange a supervised simulation" };
    expect(readAswRubric(rubric)).toEqual({ complete: false, score: 75 });
    ratings.C1 = { rating: "NO", note: " " };
    expect(readAswRubric(rubric)).toBeNull();
  });

  it("includes corrected ASW details in the event checksum", () => {
    const event = { allocationId: "placement", eventDate: "2027-01-04", startTime: "09:00", endTime: "10:00", verifiedMinutes: 60, activityTitle: "Service mapping", activityDescription: "Observed directory review", criticalReflection: "Check accessibility details" };
    const before = generateEventChecksum({ ...event, activityDetails: [{ nextAction: "Check opening times" }] });
    const after = generateEventChecksum({ ...event, activityDetails: [{ nextAction: "Check accessible entrance" }] });
    expect(before).not.toBe(after);
  });
});
