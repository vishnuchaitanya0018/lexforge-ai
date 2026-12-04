import { describe, expect, it } from "vitest";
import {
  blankSource,
  changeStatus,
  filterSources,
  recordSchema,
  sourceSchema,
  VERIFIED,
  type SourceRecord,
} from "@/lib/corpus/model";

// Synthetic workflow fixture, not legislation or statutory evidence.
const input = {
  ...blankSource(),
  jurisdiction: "Synthetic test jurisdiction",
  title: "Synthetic workflow clause — not legislation",
  section: "TEST-1",
  version: "Test version A",
  url: "https://example.org/synthetic-test",
  publicationDate: "2026-12-04",
  retrievalDate: "2026-12-04",
  text: "  SYNTHETIC TEST ONLY.\nPreserve original wording.  ",
};
const record: SourceRecord = {
  ...input,
  id: "test-source",
  createdAt: "2026-12-04T00:00:00.000Z",
  status: "Pending Verification",
  verifiedAt: null,
};
describe("Legal evidence safety", () => {
  it("preserves exact statutory wording including whitespace", () => {
    expect(sourceSchema.parse(input).text).toBe(
      "  SYNTHETIC TEST ONLY.\nPreserve original wording.  ",
    );
  });
  it("requires checking the original source before user verification", () => {
    expect(() => changeStatus(record, VERIFIED, false)).toThrow("original official source");
    expect(changeStatus(record, VERIFIED, true).status).toBe(
      "User Verified Against Official Source",
    );
  });
  it("rejects a persisted verified source with no official source confirmation", () => {
    expect(
      recordSchema.safeParse({
        ...record,
        status: VERIFIED,
        verifiedAt: "2026-12-04T00:00:00.000Z",
      }).success,
    ).toBe(false);
  });
  it("never allows synthetic clauses to become verified evidence", () => {
    expect(() => changeStatus({ ...record, isSynthetic: true }, VERIFIED, true)).toThrow(
      "Synthetic test clauses cannot",
    );
    expect(
      recordSchema.safeParse({
        ...record,
        isSynthetic: true,
        officialSourceConfirmed: true,
        status: VERIFIED,
        verifiedAt: "2026-12-04T00:00:00.000Z",
      }).success,
    ).toBe(false);
  });
  it("does not accept blogs or AI summaries as statutory source types", () => {
    expect(sourceSchema.safeParse({ ...input, sourceType: "Law firm article" }).success).toBe(
      false,
    );
    expect(sourceSchema.safeParse({ ...input, sourceType: "AI-generated summary" }).success).toBe(
      false,
    );
  });
  it("requires extracted text review before saving uploaded documents", () => {
    expect(
      sourceSchema.safeParse({ ...input, documentName: "test.txt", extractionReviewed: false })
        .success,
    ).toBe(false);
    expect(
      sourceSchema.safeParse({ ...input, documentName: "test.txt", extractionReviewed: true })
        .success,
    ).toBe(true);
  });
  it("rejects unsafe URLs and impossible dates", () => {
    expect(sourceSchema.safeParse({ ...input, url: "javascript:alert(1)" }).success).toBe(false);
    expect(sourceSchema.safeParse({ ...input, publicationDate: "2026-02-30" }).success).toBe(false);
  });
  it("supports jurisdiction, title, section, keyword and status searches", () => {
    expect(
      filterSources(
        [record],
        "workflow TEST-1 wording",
        "Synthetic test jurisdiction",
        "Pending Verification",
      ),
    ).toHaveLength(1);
    expect(filterSources([record], "missing", "", "")).toHaveLength(0);
    expect(filterSources([record], "", "Other jurisdiction", "")).toHaveLength(0);
    expect(filterSources([record], "", "", VERIFIED)).toHaveLength(0);
  });
  it("keeps unknown effective dates unknown and retains text when superseded", () => {
    const superseded = changeStatus(record, "Superseded", false);
    expect(superseded.text).toBe(record.text);
    expect(superseded.effectiveDate).toBe("");
    expect(superseded.status).toBe("Superseded");
  });
});
