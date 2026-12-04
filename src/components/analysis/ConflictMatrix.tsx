import { Link, useNavigate } from "@tanstack/react-router";
import { Grid3x3, FilePlus2, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PageHeader } from "@/components/app/PageHeader";
import { EmptyState } from "@/components/app/EmptyState";
import { useAnalysisHistory } from "@/hooks/use-analysis-history";
import { eligible, type Analysis } from "@/lib/analysis/model";

export function ConflictMatrix({ id }: { id?: string }) {
  const { analyses, loading, error, reload } = useAnalysisHistory();
  const navigate = useNavigate();
  const analysis = id
    ? analyses.find((a) => a.id === id)
    : analyses.find((a) => a.input.mode === "LIVE");
  return (
    <>
      <PageHeader
        title="Conflict Matrix"
        description="Exact statutory evidence and potential cross-jurisdictional contradictions."
        actions={
          <Button asChild>
            <Link to="/new-analysis">
              <FilePlus2 />
              New Analysis
            </Link>
          </Button>
        }
      />
      {loading ? (
        <p role="status" className="py-12 text-sm text-muted-foreground">
          Loading analysis…
        </p>
      ) : error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}{" "}
          <Button variant="outline" onClick={() => void reload()}>
            Retry history
          </Button>
        </p>
      ) : !analysis ? (
        <EmptyState
          icon={Grid3x3}
          title={id ? "Analysis not found in this browser" : "No live analyses yet"}
          description={
            id
              ? "This saved analysis is unavailable here. Open another analysis from history."
              : "Run a live analysis, or open a clearly labelled synthetic demo from history."
          }
          action={
            <Button asChild variant="outline">
              <Link to="/analysis-history">
                <History />
                Analysis History
              </Link>
            </Button>
          }
        />
      ) : (
        <>
          <div className="mb-6 max-w-xl">
            <label htmlFor="analysis-picker" className="mb-2 block text-xs text-muted-foreground">
              Saved analysis
            </label>
            <Select
              value={analysis.id}
              onValueChange={(value) =>
                void navigate({ to: "/conflict-matrix", search: { id: value } })
              }
            >
              <SelectTrigger id="analysis-picker">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {analyses.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    {a.input.mode === "DEMO" ? "DEMO — NOT REAL LAW · " : ""}
                    {a.input.productName} · {new Date(a.createdAt).toLocaleString()}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {analysis.input.mode === "DEMO" && (
            <div role="status" className="mb-5 border-l-2 border-primary bg-primary/5 p-4">
              <strong className="text-sm">DEMO MODE — NOT REAL LAW</strong>
              <p className="mt-1 text-sm text-muted-foreground">
                All clauses and findings below are synthetic test data, not legislation or legal
                evidence.
              </p>
            </div>
          )}
          <section className="mb-6 border-y border-border py-5">
            <h2 className="break-words text-xl font-semibold">{analysis.input.productName}</h2>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm text-muted-foreground">
              {analysis.input.description}
            </p>
            <p className="mt-3 break-words text-sm">
              {analysis.input.sourceJurisdiction} → {analysis.input.targetJurisdictions.join(", ")}{" "}
              · {analysis.input.domain}
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              Saved {new Date(analysis.createdAt).toLocaleString()} · Evidence status at analysis
              time; current force is not established.
            </p>
          </section>
          <div role="status" className="mb-6 border-l-2 border-primary bg-primary/5 p-4">
            <p className="text-sm font-semibold">
              {analysis.input.mode === "DEMO"
                ? `DEMO RESULT — ${analysis.conflicts.length} potential conflict(s) · NOT REAL LAW`
                : analysis.status}
            </p>
            {analysis.missingJurisdictions.length > 0 && (
              <p className="mt-2 break-words text-sm">
                INSUFFICIENT STATUTORY EVIDENCE · Missing{" "}
                {analysis.input.mode === "DEMO"
                  ? "selected synthetic fixtures"
                  : "verified domain-matching provisions"}{" "}
                for: {analysis.missingJurisdictions.join(", ")}.
              </p>
            )}
            <p className="mt-2 text-sm text-muted-foreground">
              {analysis.conflicts.length} potential conflict(s). This limited wording comparison is
              not a legal conclusion or a finding of compliance. Scope, exceptions, definitions and
              applicability require legal review.
            </p>
          </div>
          {analysis.sources.length > 0 && <ComparisonSummary analysis={analysis} />}
          {analysis.sources.length === 0 ? (
            <EmptyState
              icon={Grid3x3}
              title="INSUFFICIENT STATUTORY EVIDENCE"
              description="No applicable provisions were selected from the registry. Add and verify official sources, then run another analysis."
              action={
                <Button asChild variant="outline">
                  <Link to="/legal-corpus">Open Legal Source Registry</Link>
                </Button>
              }
            />
          ) : (
            <>
              <div
                className="overflow-x-auto border-y border-border"
                role="region"
                aria-label="Conflict evidence matrix"
                tabIndex={0}
              >
                <table className="w-full min-w-[1080px] table-fixed text-left text-sm">
                  <caption className="py-3 text-left text-xs text-muted-foreground">
                    {analysis.input.mode === "DEMO"
                      ? "Synthetic evidence matrix — NOT REAL LAW"
                      : "Evidence matrix · Exact quotations, separate from comparison notes"}
                  </caption>
                  <thead className="bg-muted/50">
                    <tr>
                      {[
                        "Jurisdiction",
                        "Legislation",
                        "Section",
                        "Obligation · exact evidence",
                        "Conflict explanation · interpretation",
                        "Evidence status",
                      ].map((h) => (
                        <th key={h} scope="col" className="p-3 align-top font-medium">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {analysis.sources.map((s) => {
                      const related = analysis.conflicts.filter(
                        (c) => c.left.sourceId === s.id || c.right.sourceId === s.id,
                      );
                      const supported = eligible(s, analysis.input.mode);
                      return (
                        <tr key={s.id}>
                          <td className="p-3 align-top break-words">{s.jurisdiction}</td>
                          <td className="p-3 align-top break-words">
                            {s.title}
                            <span className="mt-2 block text-xs text-muted-foreground">
                              {s.version}
                            </span>
                          </td>
                          <td className="p-3 align-top break-words">{s.section}</td>
                          <td className="p-3 align-top">
                            <pre className="max-h-60 overflow-auto whitespace-pre-wrap break-words font-sans text-sm">
                              {related.length
                                ? [
                                    ...new Set(
                                      related.map((c) =>
                                        c.left.sourceId === s.id ? c.left.quote : c.right.quote,
                                      ),
                                    ),
                                  ].join("\n\n")
                                : s.text}
                            </pre>
                          </td>
                          <td className="space-y-3 p-3 align-top break-words">
                            {!supported
                              ? "INSUFFICIENT STATUTORY EVIDENCE — this record is excluded from conflict detection."
                              : related.length
                                ? related.map((c) => {
                                    const other = analysis.sources.find(
                                      (v) =>
                                        v.id ===
                                        (c.left.sourceId === s.id
                                          ? c.right.sourceId
                                          : c.left.sourceId),
                                    );
                                    return (
                                      <div key={c.id}>
                                        <p className="mb-1 font-medium">
                                          {c.id} · Compared with {other?.jurisdiction} /{" "}
                                          {other?.title} / {other?.section}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                          {c.explanation}
                                        </p>
                                      </div>
                                    );
                                  })
                                : "No explicit opposing mandatory wording matched. Other conflicts may exist; manual review is required."}
                          </td>
                          <td className="p-3 align-top break-words">
                            <span className="text-xs text-primary">
                              {analysis.input.mode === "DEMO"
                                ? "NOT REAL LAW · Synthetic"
                                : s.status}
                            </span>
                            <span className="mt-2 block text-xs text-muted-foreground">
                              {s.effectiveDate
                                ? `Recorded effective date: ${s.effectiveDate}`
                                : "Effective date unknown"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <section className="mt-6">
                <h2 className="mb-3 text-sm font-semibold">Preserved evidence and provenance</h2>
                <div className="divide-y divide-border border-y border-border">
                  {analysis.sources.map((s) => (
                    <details key={s.id} className="py-4">
                      <summary className="cursor-pointer break-words text-sm text-primary">
                        {s.jurisdiction} · {s.title} · {s.section}
                      </summary>
                      <p className="mt-3 break-words text-xs text-muted-foreground">
                        {s.sourceType} · Version {s.version} · Published {s.publicationDate} ·
                        Retrieved {s.retrievalDate} ·{" "}
                        {s.pageReferences || "Page references not recorded"} · Verified{" "}
                        {s.verifiedAt || "Not verified"}
                      </p>
                      {analysis.input.mode === "LIVE" && (
                        <Button
                          asChild
                          variant="link"
                          className="my-3 h-auto whitespace-normal break-all p-0"
                        >
                          <a href={s.url} target="_blank" rel="noopener noreferrer">
                            {s.url}
                          </a>
                        </Button>
                      )}
                      <pre className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap break-words font-sans text-sm">
                        {s.text}
                      </pre>
                    </details>
                  ))}
                </div>
              </section>
            </>
          )}
          <div className="mt-6">
            <Button asChild variant="outline">
              <Link to="/analysis-history">
                <History />
                Analysis History
              </Link>
            </Button>
          </div>
        </>
      )}
    </>
  );
}

function ComparisonSummary({ analysis }: { analysis: Analysis }) {
  const demo = analysis.input.mode === "DEMO";
  const cols = [
    {
      title: `Similarities (${analysis.similarities.length})`,
      empty: "No identical obligations found across jurisdictions.",
      items: analysis.similarities.map((s) => ({
        head: s.jurisdictions.join(" · "),
        quote: s.obligations[0]?.quote ?? "",
      })),
    },
    {
      title: `Differences (${analysis.differences.length})`,
      empty: "No jurisdiction-specific obligations found.",
      items: analysis.differences.map((d) => ({
        head: `Only in ${d.jurisdiction}`,
        quote: d.obligation.quote,
      })),
    },
    {
      title: `Potential conflicts (${analysis.conflicts.length})`,
      empty: "No opposing mandatory wording found.",
      items: analysis.conflicts.map((c) => ({
        head: "Opposite must / must not",
        quote: `${c.left.quote.trim()} ↔ ${c.right.quote.trim()}`,
      })),
    },
  ];
  return (
    <section aria-labelledby="comparison-heading" className="mb-6">
      <h2 id="comparison-heading" className="mb-3 text-sm font-semibold">
        Obligation comparison{demo ? " — SYNTHETIC, NOT REAL LAW" : " · exact quoted wording"}
      </h2>
      <div className="grid gap-4 md:grid-cols-3">
        {cols.map((c) => (
          <div key={c.title} className="min-w-0 rounded-lg border border-border bg-card p-4">
            <h3 className="text-sm font-medium">{c.title}</h3>
            {c.items.length === 0 ? (
              <p className="mt-2 text-xs text-muted-foreground">{c.empty}</p>
            ) : (
              <ul className="mt-2 max-h-56 space-y-3 overflow-auto">
                {c.items.slice(0, 50).map((it, i) => (
                  <li key={i} className="text-xs">
                    <p className="font-medium text-primary">{it.head}</p>
                    <q className="mt-0.5 block break-words text-muted-foreground">
                      {it.quote.trim()}
                    </q>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        Matching uses identical normalised must/shall wording only; differently worded equivalents
        are not detected and require legal review.
      </p>
    </section>
  );
}
