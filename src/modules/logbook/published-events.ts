import { Prisma } from "@prisma/client";

export const publishedEvent = {
  OR: [{ aswActivity: { equals: Prisma.DbNull } }, { aswSubmittedAt: { not: null } }],
} satisfies Prisma.PracticeEventWhereInput;
