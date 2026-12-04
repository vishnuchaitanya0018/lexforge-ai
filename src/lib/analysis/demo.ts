import { blankSource, type SourceRecord } from "@/lib/corpus/model";
import type { AnalysisInput } from "./model";

// Synthetic clauses per domain: [shared obligation, contested obligation, jurisdiction-specific obligation].
const clauses: Record<AnalysisInput["domain"], [string, string, string]> = {
  "Data protection": [
    "the provider must notify users about personal data processing",
    "the provider must retain customer data for seven years",
    "the provider must appoint a data protection contact",
  ],
  Cybersecurity: [
    "the operator must report a security incident to the regulator",
    "the operator must store encryption keys within the jurisdiction",
    "the operator must run an annual cyber security audit",
  ],
  "Financial services": [
    "the firm must verify customer identity before a payment",
    "the firm must share transaction records with the bank regulator",
    "the firm must hold minimum financial capital",
  ],
  "Consumer protection": [
    "the seller must disclose the total purchase price to the consumer",
    "the seller must charge a restocking fee on every refund",
    "the seller must offer a written warranty",
  ],
  "General regulation": [
    "the business must register with the national authority",
    "the business must publish its annual report in print",
    "the business must keep a public complaints register",
  ],
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 60);

/**
 * Builds clearly labelled synthetic fixtures for the user's actual selected jurisdictions.
 * Even-indexed targets prohibit the contested obligation (a synthetic conflict); others share it.
 * These never enter the Legal Source Registry and can never be verified.
 */
export function buildDemoSources(
  jurisdictions: string[],
  domain: AnalysisInput["domain"],
): SourceRecord[] {
  const [shared, contested, unique] = clauses[domain];
  return [...new Set(jurisdictions.filter(Boolean))].map((jurisdiction, index) => {
    const opposed = index > 0 && index % 2 === 1;
    const lines = [
      `${cap(shared)}.`,
      `${cap(opposed ? contested.replace(" must ", " must not ") : contested)}.`,
      ...(index === 0 ? [`${cap(unique)}.`] : []),
    ];
    return {
      ...blankSource(),
      id: `demo-${index}-${slug(jurisdiction)}`,
      jurisdiction,
      title: `SYNTHETIC ${domain} test rules for ${jurisdiction} — NOT REAL LAW`,
      section: `DEMO-${index + 1}`,
      text: lines.join(" "),
      url: "https://example.org/not-real-law",
      version: "Synthetic fixture 2",
      publicationDate: "2026-12-04",
      retrievalDate: "2026-12-04",
      status: "Pending Verification",
      isSynthetic: true,
      createdAt: "2026-12-04T00:00:00.000Z",
      verifiedAt: null,
    };
  });
}

// Minimal fixed fixture set used by unit tests.
export const demoSources: SourceRecord[] = buildDemoSources(
  ["Demo Jurisdiction A", "Demo Jurisdiction B"],
  "Data protection",
).map((s, index) => ({
  ...s,
  text:
    index === 0
      ? "The provider must retain customer data."
      : "The provider must not retain customer data.",
}));
