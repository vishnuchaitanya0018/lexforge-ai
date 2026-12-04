import { describe, expect, it } from "vitest";
import {
  analysisInputSchema,
  analysisSchema,
  runAnalysis,
  type AnalysisInput,
} from "@/lib/analysis/model";
import { demoSources } from "@/lib/analysis/demo";
import { VERIFIED, type SourceRecord } from "@/lib/corpus/model";

const input: AnalysisInput = {
  productName: "Synthetic test product",
  description: "A synthetic data service for workflow testing.",
  sourceJurisdiction: "Demo Jurisdiction A",
  targetJurisdictions: ["Demo Jurisdiction B"],
  domain: "Data protection",
  mode: "DEMO",
  sourceIds: demoSources.map((s) => s.id),
};
// Validation-only fixtures; NOT REAL LAW and never seeded into the app or registry.
const boundaryFixtures: SourceRecord[] = demoSources.map((s) => ({
  ...s,
  isSynthetic: false,
  status: VERIFIED,
  officialSourceConfirmed: true,
  verifiedAt: "2026-12-04T00:00:00.000Z",
}));

describe("Analysis evidence workflow", () => {
  it("requires all scenario fields, a description and at least one distinct target", () => {
    expect(analysisInputSchema.safeParse({ ...input, productName: "" }).success).toBe(false);
    expect(analysisInputSchema.safeParse({ ...input, description: "short" }).success).toBe(false);
    expect(analysisInputSchema.safeParse({ ...input, sourceJurisdiction: "" }).success).toBe(false);
    expect(analysisInputSchema.safeParse({ ...input, targetJurisdictions: [] }).success).toBe(
      false,
    );
    expect(
      analysisInputSchema.safeParse({ ...input, targetJurisdictions: [input.sourceJurisdiction] })
        .success,
    ).toBe(false);
    expect(
      analysisInputSchema.safeParse({ ...input, targetJurisdictions: ["B", "B"] }).success,
    ).toBe(false);
    expect(analysisInputSchema.safeParse({ ...input, domain: "unknown" }).success).toBe(false);
    expect(analysisInputSchema.safeParse({ ...input, productName: "x".repeat(101) }).success).toBe(
      false,
    );
  });
  it("returns INSUFFICIENT STATUTORY EVIDENCE without verified sources", () => {
    const result = runAnalysis({ ...input, mode: "LIVE" }, []);
    expect(result.status).toBe("INSUFFICIENT STATUTORY EVIDENCE");
    expect(result.conflicts).toHaveLength(0);
    expect(result.sources).toHaveLength(0);
    expect(result.missingJurisdictions).toEqual(["Demo Jurisdiction A", "Demo Jurisdiction B"]);
  });
  it("never admits synthetic sources to live comparison, even when selected", () => {
    const result = runAnalysis({ ...input, mode: "LIVE" }, demoSources);
    expect(result.sources).toHaveLength(0);
    expect(result.conflicts).toHaveLength(0);
    expect(result.status).toBe("INSUFFICIENT STATUTORY EVIDENCE");
  });
  it("detects opposing synthetic clauses only in DEMO MODE with exact evidence", () => {
    const result = runAnalysis(input, [
      ...demoSources,
      ...boundaryFixtures.map((s) => ({ ...s, id: `real-${s.id}` })),
    ]);
    expect(result.input.mode).toBe("DEMO");
    expect(result.sources.every((s) => s.isSynthetic)).toBe(true);
    expect(result.conflicts).toHaveLength(1);
    expect(result.conflicts[0]?.left.quote).toBe("The provider must retain customer data.");
    expect(result.conflicts[0]?.right.quote).toBe("The provider must not retain customer data.");
  });
  it("compares only user-verified records and reports incomplete jurisdiction coverage", () => {
    const pending = boundaryFixtures.map((s) => ({
      ...s,
      status: "Pending Verification" as const,
    }));
    const result = runAnalysis({ ...input, mode: "LIVE" }, pending);
    expect(result.sources).toHaveLength(2);
    expect(result.conflicts).toHaveLength(0);
    expect(result.status).toBe("INSUFFICIENT STATUTORY EVIDENCE");
    const partial = runAnalysis(
      {
        ...input,
        mode: "LIVE",
        targetJurisdictions: ["Demo Jurisdiction B", "Missing jurisdiction"],
      },
      boundaryFixtures,
    );
    expect(partial.conflicts).toHaveLength(1);
    expect(partial.status).toBe("INSUFFICIENT STATUTORY EVIDENCE");
    expect(partial.missingJurisdictions).toEqual(["Missing jurisdiction"]);
  });
  it("excludes superseded and insufficient evidence records", () => {
    for (const status of ["Superseded", "Insufficient Evidence"] as const) {
      const result = runAnalysis(
        { ...input, mode: "LIVE" },
        boundaryFixtures.map((s) => ({ ...s, status })),
      );
      expect(result.conflicts).toHaveLength(0);
      expect(result.status).toBe("INSUFFICIENT STATUTORY EVIDENCE");
    }
  });
  it("does not invent conflicts for unrelated subjects, actions or conditional provisions", () => {
    for (const text of [
      "The provider must not transmit customer data.",
      "The regulator must not retain customer data.",
      "The provider must not retain customer data unless consent is given.",
    ]) {
      const sources = demoSources.map((s, index) => (index === 1 ? { ...s, text } : s));
      const result = runAnalysis(input, sources);
      expect(result.conflicts).toHaveLength(0);
      expect(result.status).toBe("REVIEW REQUIRED");
    }
  });
  it("honours provision selection, regulatory domain and jurisdiction scope", () => {
    expect(runAnalysis({ ...input, sourceIds: [] }, demoSources).sources).toHaveLength(0);
    expect(
      runAnalysis({ ...input, domain: "Financial services" }, demoSources).sources,
    ).toHaveLength(0);
    const result = runAnalysis(
      { ...input, targetJurisdictions: ["Unregistered target"] },
      demoSources,
    );
    expect(result.sources).toHaveLength(1);
    expect(result.conflicts).toHaveLength(0);
  });
  it("preserves an independent exact-text snapshot and rejects corrupted evidence", () => {
    const sources = demoSources.map((s) => ({ ...s }));
    const result = runAnalysis(input, sources);
    const first = sources[0];
    if (!first) throw new Error("Missing fixture");
    first.text = "Changed after comparison";
    expect(result.sources[0]?.text).toBe("The provider must retain customer data.");
    expect(analysisSchema.safeParse({ ...result, sources: [] }).success).toBe(false);
    expect(analysisSchema.safeParse({ ...result, input: { ...input, mode: "LIVE" } }).success).toBe(
      false,
    );
  });
});

import { buildDemoSources } from "@/lib/analysis/demo";
describe("demo fixtures for selected jurisdictions", () => {
  it("uses the actual selected jurisdictions and finds conflicts, similarities and differences", () => {
    const js = ["India", "European Union", "Singapore"];
    const sources = buildDemoSources(js, "Data protection");
    const result = runAnalysis(
      {
        productName: "Demo app",
        description: "A synthetic test product",
        sourceJurisdiction: "India",
        targetJurisdictions: ["European Union", "Singapore"],
        domain: "Data protection",
        mode: "DEMO",
        sourceIds: sources.map((s) => s.id),
      },
      sources,
    );
    expect(result.sources.map((s) => s.jurisdiction)).toEqual(js);
    expect(result.sources.every((s) => s.isSynthetic && s.title.includes("NOT REAL LAW"))).toBe(
      true,
    );
    expect(result.missingJurisdictions).toEqual([]);
    expect(result.conflicts.length).toBeGreaterThan(0);
    expect(result.similarities.some((s) => s.jurisdictions.length === 3)).toBe(true);
    expect(result.differences.some((d) => d.jurisdiction === "India")).toBe(true);
  });
});
