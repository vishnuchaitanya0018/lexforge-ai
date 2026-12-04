import { z } from "zod";

export const sourceTypes = [
  "Official government legislation",
  "Official government gazettes",
  "Official regulatory authority publications",
] as const;
export const statuses = [
  "Pending Verification",
  "User Verified Against Official Source",
  "Superseded",
  "Insufficient Evidence",
] as const;
export const VERIFIED = statuses[1];
const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date")
  .refine((v) => {
    const d = new Date(`${v}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
  }, "Use a real calendar date");
const short = z.string().trim().min(1, "This field is required").max(300);
export const sourceSchema = z
  .object({
    jurisdiction: short,
    title: short,
    section: short,
    url: z
      .string()
      .trim()
      .max(2048)
      .url("Enter a complete official source URL")
      .refine((v) => {
        try {
          return new URL(v).protocol === "https:";
        } catch {
          return false;
        }
      }, "Use an HTTPS official source URL"),
    publicationDate: date,
    effectiveDate: z.union([date, z.literal("")]),
    retrievalDate: date,
    text: z
      .string()
      .min(1, "Exact statutory text is required")
      .max(2_000_000)
      .refine((v) => v.trim().length > 0, "Exact statutory text is required"),
    sourceType: z.enum(sourceTypes),
    version: short,
    pageReferences: z.string().trim().max(300),
    documentName: z.string().max(255),
    extractedText: z.string().max(2_000_000),
    documentPages: z
      .array(z.object({ page: z.number().int().positive(), text: z.string().max(2_000_000) }))
      .max(500),
    extractionReviewed: z.boolean(),
    officialSourceConfirmed: z.boolean(),
    isSynthetic: z.boolean().default(false),
    previousVersionId: z.string().max(100),
  })
  .refine((v) => !v.documentName || v.extractionReviewed, {
    message: "Review extracted document text before saving",
    path: ["extractionReviewed"],
  });
export type SourceInput = z.infer<typeof sourceSchema>;
export const recordSchema = sourceSchema
  .safeExtend({
    id: z.string().min(1).max(100),
    status: z.enum(statuses),
    createdAt: z.string().datetime(),
    verifiedAt: z.string().datetime().nullable(),
  })
  .refine(
    (v) => v.status !== VERIFIED || (!v.isSynthetic && v.officialSourceConfirmed && !!v.verifiedAt),
    "Verification requires real official evidence and confirmation against the original source",
  );
export type SourceRecord = z.infer<typeof recordSchema>;
export function changeStatus(
  source: SourceRecord,
  status: SourceRecord["status"],
  confirmed: boolean,
): SourceRecord {
  if (status === VERIFIED && source.isSynthetic)
    throw new Error("Synthetic test clauses cannot be verified legal evidence.");
  if (status === VERIFIED && !confirmed)
    throw new Error(
      "Check the provision against its original official source before verification.",
    );
  return recordSchema.parse({
    ...source,
    status,
    officialSourceConfirmed: status === VERIFIED ? confirmed : source.officialSourceConfirmed,
    verifiedAt: status === VERIFIED ? new Date().toISOString() : source.verifiedAt,
  });
}
export function filterSources(
  sources: SourceRecord[],
  search: string,
  jurisdiction: string,
  status: string,
) {
  const terms = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return sources.filter(
    (s) =>
      (!jurisdiction || s.jurisdiction === jurisdiction) &&
      (!status || s.status === status) &&
      terms.every((t) =>
        [s.title, s.section, s.text, s.jurisdiction].join(" ").toLowerCase().includes(t),
      ),
  );
}
export function blankSource(): SourceInput {
  return {
    jurisdiction: "",
    title: "",
    section: "",
    url: "",
    publicationDate: "",
    effectiveDate: "",
    retrievalDate: new Date().toISOString().slice(0, 10),
    text: "",
    sourceType: sourceTypes[0],
    version: "",
    pageReferences: "",
    documentName: "",
    extractedText: "",
    documentPages: [],
    extractionReviewed: false,
    officialSourceConfirmed: false,
    isSynthetic: false,
    previousVersionId: "",
  };
}
