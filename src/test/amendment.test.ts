import { describe, expect, it } from "vitest";
import { diffWords, simulate } from "@/lib/amendment/diff";
import { demoSources } from "@/lib/analysis/demo";

describe("amendment diff", () => {
  it("marks added, removed and modified words", () => {
    const parts = diffWords("The provider must retain data.", "The provider must delete data.");
    expect(
      parts.some((p) => p.type === "modified" && p.was === "retain" && p.text === "delete"),
    ).toBe(true);
    expect(diffWords("a c", "a b c").some((p) => p.type === "added" && p.text.includes("b"))).toBe(
      true,
    );
    expect(
      diffWords("a b c", "a c").some((p) => p.type === "removed" && p.text.includes("b")),
    ).toBe(true);
  });
});

describe("amendment simulation", () => {
  it("detects a reversed obligation and the jurisdiction it newly aligns with", () => {
    const [a, b] = demoSources;
    if (!a || !b) throw new Error("fixtures");
    const r = simulate(a, "The provider must not retain customer data.", demoSources);
    expect(r.implications.map((i) => i.kind)).toContain("Obligation reversed");
    expect(r.affected).toHaveLength(1);
    expect(r.affected[0]?.jurisdiction).toBe(b.jurisdiction);
    expect(r.affected[0]?.opposes).toBe(false);
    expect(simulate(a, a.text, demoSources).affected[0]?.opposes).toBe(true);
  });
  it("reports a removed obligation", () => {
    const [a] = demoSources;
    if (!a) throw new Error("fixtures");
    expect(simulate(a, "The provider may retain customer data.", []).implications[0]?.kind).toBe(
      "Obligation removed or no longer mandatory",
    );
  });
});
