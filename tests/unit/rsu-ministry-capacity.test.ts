import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { ministryCapacityBatch, ministryDepartments, ministryFormId } from "@/modules/placement-matching/rsu-ministry-capacity";

const script = readFileSync("scripts/rsu-ministry-capacity.gs", "utf8");
const context = runInNewContext(`${script}\n({ mapMinistryResponse, FORM_ID, OFFER, ZERO, question, DEPARTMENTS })`);

function sampleResponse() {
  const department = ministryDepartments[0];
  const answers = new Map<string, string>([
    ["Practicum period agreed with RSU", "Example term"],
    ["Your full name", "Sample Ministry Contact"],
    ["Your official work email", "CONTACT@EXAMPLE.COM"],
    ...ministryDepartments.map((name): [string, string] => [context.question(name, "Can this department host students?"), context.ZERO]),
  ]);
  answers.set(context.question(department, "Can this department host students?"), context.OFFER);
  answers.set(context.question(department, "Maximum number of students"), "3");
  answers.set(context.question(department, "Field supervisor full name"), "Sample Supervisor");
  answers.set(context.question(department, "Field supervisor job title"), "Field Supervisor");
  answers.set(context.question(department, "Field supervisor official work email"), "supervisor@example.com");
  answers.set(context.question(department, "Field supervisor work phone"), "+12025550123");

  return context.mapMinistryResponse({
    getId: () => "sample-response",
    getTimestamp: () => new Date("2026-11-29T09:00:00.000Z"),
    getItemResponses: () => Array.from(answers, ([title, value]) => ({
      getItem: () => ({ getTitle: () => title }), getResponse: () => value,
    })),
  });
}

describe("RSU ministry form intake", () => {
  it("maps all eight departments and preserves the supervisor and explicit zero counts", () => {
    expect(context.FORM_ID).toBe(ministryFormId);
    expect(context.DEPARTMENTS).toEqual(ministryDepartments);
    const result = ministryCapacityBatch.parse({ formId: context.FORM_ID, responses: [sampleResponse()] });
    const [response] = result.responses;
    expect(response.contactEmail).toBe("contact@example.com");
    expect(response.departments[0]).toMatchObject({ name: "Child Welfare", slots: 3, supervisor: { phone: "+12025550123" } });
    expect(response.departments.slice(1)).toEqual(ministryDepartments.slice(1).map((name) => ({ name, slots: 0 })));
  });

  it("rejects duplicate or missing department details and unknown form IDs", () => {
    const response = sampleResponse();
    expect(ministryCapacityBatch.safeParse({ formId: "different-form", responses: [response] }).success).toBe(false);
    delete response.departments[0].supervisor;
    expect(ministryCapacityBatch.safeParse({ formId: ministryFormId, responses: [response] }).success).toBe(false);
    const duplicate = sampleResponse();
    duplicate.departments[0] = duplicate.departments[1];
    expect(ministryCapacityBatch.safeParse({ formId: ministryFormId, responses: [duplicate] }).success).toBe(false);
  });
});
