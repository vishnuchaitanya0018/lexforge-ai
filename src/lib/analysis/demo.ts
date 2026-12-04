import { blankSource, type SourceRecord } from "@/lib/corpus/model";

// These fixtures never enter the Legal Source Registry or become verified law.
export const demoSources: SourceRecord[] = [
  {
    jurisdiction: "Demo Jurisdiction A",
    text: "The provider must retain customer data.",
    section: "DEMO-A",
  },
  {
    jurisdiction: "Demo Jurisdiction B",
    text: "The provider must not retain customer data.",
    section: "DEMO-B",
  },
].map((s, index) => ({
  ...blankSource(),
  ...s,
  id: `demo-${index + 1}`,
  title: "Synthetic test rules — NOT REAL LAW",
  url: "https://example.org/not-real-law",
  version: "Synthetic fixture 1",
  publicationDate: "2026-12-04",
  retrievalDate: "2026-12-04",
  status: "Pending Verification",
  isSynthetic: true,
  createdAt: "2026-12-04T00:00:00.000Z",
  verifiedAt: null,
}));
