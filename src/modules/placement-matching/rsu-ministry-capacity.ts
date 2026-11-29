import { z } from "zod";

export const ministryFormId = "1JFV8WM6VIsmRoZbtYP42T9Z5FgKLgqRWoXU23M4ZkFw";
export const ministryCapacityPath = "/rsu/admin/agencies/ministry-capacity";
export const ministryDepartments = [
  "Child Welfare", "Social Welfare", "Rehabilitation", "PRS", "Family Welfare",
  "Quality Assurance", "Admin", "Finance & Accounts",
] as const;

const workEmail = z.string().trim().max(254).email().toLowerCase();
const departmentResponse = z.object({
  name: z.enum(ministryDepartments),
  slots: z.number().int().min(0).max(1_000),
  supervisor: z.object({
    name: z.string().trim().min(1).max(120),
    title: z.string().trim().min(1).max(120),
    email: workEmail,
    phone: z.string().trim().regex(/^[+0-9() .-]{7,40}$/).refine((phone) => phone.replace(/\D/g, "").length >= 7),
  }).optional(),
}).refine(({ slots, supervisor }) => (slots > 0) === Boolean(supervisor), {
  message: "Include a field supervisor for each department offering places.",
});

export const ministryDepartmentResponses = z.array(departmentResponse)
  .length(ministryDepartments.length)
  .refine((departments) => new Set(departments.map(({ name }) => name)).size === ministryDepartments.length,
    "Include one response for each ministry department.");

export const ministryCapacityBatch = z.object({
  formId: z.literal(ministryFormId),
  responses: z.array(z.object({
    id: z.string().min(1).max(240),
    submittedAt: z.string().datetime(),
    period: z.string().trim().min(1).max(160),
    contactName: z.string().trim().min(1).max(120),
    contactEmail: workEmail,
    departments: ministryDepartmentResponses,
  })).max(5),
});
