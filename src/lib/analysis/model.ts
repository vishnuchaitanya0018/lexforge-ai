import { z } from "zod";
import { recordSchema, VERIFIED, type SourceRecord } from "@/lib/corpus/model";

export const domains = [
  "Data protection",
  "Cybersecurity",
  "Financial services",
  "Consumer protection",
  "General regulation",
] as const;
const name = z
  .string()
  .trim()
  .min(1, "This field is required")
  .max(100, "Use at most 100 characters")
  // eslint-disable-next-line no-control-regex -- rejecting control characters is intentional
  .refine((v) => !/[\u0000-\u001f\u007f]/.test(v), "Remove control characters");
export const analysisInputSchema = z
  .object({
    productName: name,
    description: z
      .string()
      .trim()
      .min(10, "Describe the product in at least 10 characters")
      .max(5000),
    sourceJurisdiction: name,
    targetJurisdictions: z.array(name).min(1, "Select at least one target jurisdiction").max(20),
    domain: z.enum(domains),
    mode: z.enum(["LIVE", "DEMO"]),
    sourceIds: z.array(z.string().min(1).max(100)).max(100),
  })
  .refine((v) => !v.targetJurisdictions.includes(v.sourceJurisdiction), {
    path: ["targetJurisdictions"],
    message: "Source and target jurisdictions must be different",
  })
  .refine((v) => new Set(v.targetJurisdictions).size === v.targetJurisdictions.length, {
    path: ["targetJurisdictions"],
    message: "Select each target only once",
  });
export type AnalysisInput = z.infer<typeof analysisInputSchema>;
const obligationSchema = z.object({
  sourceId: z.string(),
  quote: z.string().max(2_000_000),
  subject: z.string(),
  action: z.string(),
  prohibited: z.boolean(),
});
const conflictSchema = z.object({
  id: z.string(),
  left: obligationSchema,
  right: obligationSchema,
  explanation: z.string().max(2000),
});
export const analysisSchema = z
  .object({
    id: z.string().min(1).max(100),
    createdAt: z.string().datetime(),
    input: analysisInputSchema,
    sources: z.array(recordSchema).max(100),
    conflicts: z.array(conflictSchema).max(10000),
    missingJurisdictions: z.array(name).max(21),
    // Older saved analyses predate these comparisons.
    similarities: z
      .array(
        z.object({ jurisdictions: z.array(z.string()), obligations: z.array(obligationSchema) }),
      )
      .max(10000)
      .default([]),
    differences: z
      .array(z.object({ jurisdiction: z.string(), obligation: obligationSchema }))
      .max(10000)
      .default([]),
    status: z.enum(["INSUFFICIENT STATUTORY EVIDENCE", "POTENTIAL CONFLICTS", "REVIEW REQUIRED"]),
  })
  .superRefine((v, ctx) => {
    const ids = new Set(v.sources.map((s) => s.id));
    if (v.input.mode === "LIVE" && v.sources.some((s) => s.isSynthetic))
      ctx.addIssue({ code: "custom", message: "Demo evidence cannot enter live analysis" });
    if (v.input.mode === "DEMO" && v.sources.some((s) => !s.isSynthetic))
      ctx.addIssue({ code: "custom", message: "Real evidence cannot enter demo analysis" });
    const cited = [
      ...v.conflicts.flatMap((c) => [c.left, c.right]),
      ...v.similarities.flatMap((x) => x.obligations),
      ...v.differences.map((x) => x.obligation),
    ];
    {
      for (const o of cited) {
        const source = v.sources.find((s) => s.id === o.sourceId);
        if (
          !ids.has(o.sourceId) ||
          !source?.text.includes(o.quote) ||
          (v.input.mode === "LIVE" && source.status !== VERIFIED)
        )
          ctx.addIssue({
            code: "custom",
            message: "Conflict must reference exact eligible evidence",
          });
      }
    }
  });
export type Analysis = z.infer<typeof analysisSchema>;

const keywords: Record<AnalysisInput["domain"], RegExp> = {
  "Data protection": /\b(data|privacy|personal|information|processing)\b/i,
  Cybersecurity: /\b(security|cyber|breach|encryption|incident)\b/i,
  "Financial services": /\b(financial|payment|bank|credit|transaction|money)\b/i,
  "Consumer protection": /\b(consumer|customer|refund|warranty|purchase)\b/i,
  "General regulation": /[\s\S]/,
};
export function inDomain(s: SourceRecord, domain: AnalysisInput["domain"]) {
  return keywords[domain].test(`${s.title}\n${s.text}`);
}
export function eligible(s: SourceRecord, mode: AnalysisInput["mode"]) {
  return mode === "DEMO" ? s.isSynthetic : !s.isSynthetic && s.status === VERIFIED;
}
function normalise(v: string) {
  return v
    .toLowerCase()
    .replace(/[.!?;:]$/, "")
    .replace(/\s+/g, " ")
    .trim();
}
export function obligations(source: SourceRecord) {
  const result: z.infer<typeof obligationSchema>[] = [];
  for (const quote of source.text.match(/[^.!?\n]+(?:[.!?]|$)/g) ?? []) {
    // Deliberately refuse conditional clauses; their legal applicability needs human review.
    if (/\b(if|unless|except|subject to|provided|notwithstanding)\b/i.test(quote)) continue;
    const match = quote.trim().match(/^(.+?)\s+(must not|shall not|must|shall)\s+(.+?)[.!?]?$/i);
    const subject = match?.[1],
      modal = match?.[2],
      action = match?.[3];
    if (!subject || !modal || !action) continue;
    result.push({
      sourceId: source.id,
      quote,
      subject: normalise(subject),
      action: normalise(action),
      prohibited: /not/i.test(modal),
    });
  }
  return result;
}
export function runAnalysis(value: unknown, rawSources: unknown): Analysis {
  const input = analysisInputSchema.parse(value);
  const jurisdictions = [input.sourceJurisdiction, ...input.targetJurisdictions];
  const sources = recordSchema
    .array()
    .parse(rawSources)
    .filter(
      (s) =>
        input.sourceIds.includes(s.id) &&
        jurisdictions.includes(s.jurisdiction) &&
        inDomain(s, input.domain) &&
        (input.mode === "DEMO" ? s.isSynthetic : !s.isSynthetic),
    );
  if (sources.length > 100 || sources.reduce((sum, s) => sum + s.text.length, 0) > 5_000_000)
    throw new Error("This comparison is too large. Select fewer provisions and try again.");
  const verified = sources.filter((s) => eligible(s, input.mode));
  const missingJurisdictions = jurisdictions.filter(
    (j) => !verified.some((s) => s.jurisdiction === j),
  );
  const conflicts: Analysis["conflicts"] = [];
  const groups = new Map<string, ReturnType<typeof obligations>>();
  for (const source of verified) {
    for (const o of obligations(source)) {
      const key = JSON.stringify([o.subject, o.action]);
      const group = groups.get(key) ?? [];
      for (const other of group) {
        const otherSource = sources.find((s) => s.id === other.sourceId);
        if (
          otherSource &&
          otherSource.jurisdiction !== source.jurisdiction &&
          other.prohibited !== o.prohibited
        ) {
          if (conflicts.length >= 10000)
            throw new Error("Too many candidate conflicts. Select fewer provisions.");
          conflicts.push({
            id: `conflict-${conflicts.length + 1}`,
            left: other,
            right: o,
            explanation:
              "Potential conflict: the quoted clauses use opposite mandatory wording for the same subject and action. Confirm scope, definitions, exceptions, dates and product applicability with a legal reviewer; this is not a legal conclusion.",
          });
        }
      }
      group.push(o);
      groups.set(key, group);
    }
  }
  const jurisdictionOf = (o: { sourceId: string }) =>
    sources.find((s) => s.id === o.sourceId)?.jurisdiction ?? "";
  const similarities: Analysis["similarities"] = [];
  const differences: Analysis["differences"] = [];
  for (const group of groups.values()) {
    const owners = [...new Set(group.map(jurisdictionOf))];
    if (owners.length === 1) {
      for (const o of group) differences.push({ jurisdiction: owners[0] ?? "", obligation: o });
      continue;
    }
    for (const polarity of [false, true]) {
      const same = group.filter((o) => o.prohibited === polarity);
      const js = [...new Set(same.map(jurisdictionOf))];
      if (js.length > 1) similarities.push({ jurisdictions: js, obligations: same });
    }
  }
  return analysisSchema.parse({
    similarities: similarities.slice(0, 10000),
    differences: differences.slice(0, 10000),
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    input,
    sources,
    conflicts,
    missingJurisdictions,
    status: missingJurisdictions.length
      ? "INSUFFICIENT STATUTORY EVIDENCE"
      : conflicts.length
        ? "POTENTIAL CONFLICTS"
        : "REVIEW REQUIRED",
  });
}
