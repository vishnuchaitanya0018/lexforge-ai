import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  FilePlus2,
  Network,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/app/PageHeader";
import { EmptyState } from "@/components/app/EmptyState";
import { useAnalysisHistory } from "@/hooks/use-analysis-history";
import { approaches, workflowSteps } from "@/lib/analysis/resolution";
import type { Analysis } from "@/lib/analysis/model";

const selectClass =
  "h-10 w-full max-w-xl rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring";

export function ArchitectureSolutions() {
  const { analyses, loading, error, reload } = useAnalysisHistory();
  const withConflicts = analyses.filter((a) => a.conflicts.length > 0);
  const [id, setId] = useState("");
  const analysis = withConflicts.find((a) => a.id === id) ?? withConflicts[0];

  return (
    <>
      <PageHeader
        title="Architecture Solutions"
        description="Detected wording conflicts with generated compliance approaches for review."
        actions={
          <Button asChild>
            <Link to="/new-analysis">
              <FilePlus2 /> New Analysis
            </Link>
          </Button>
        }
      />
      {loading ? (
        <p role="status" className="py-12 text-sm text-muted-foreground">
          Loading saved analyses…
        </p>
      ) : error ? (
        <div role="alert" className="border-l-2 border-destructive bg-destructive/10 p-4 text-sm">
          <p>Could not read analysis history: {error}</p>
          <Button className="mt-3" variant="outline" size="sm" onClick={() => void reload()}>
            Try again
          </Button>
        </div>
      ) : !analysis ? (
        <EmptyState
          icon={Network}
          title="No detected conflicts yet"
          description="Solutions appear only for analyses with potential conflicts backed by exact evidence. Run a live analysis with verified sources, or try Demo Mode."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button asChild>
                <Link to="/new-analysis">Start analysis</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/analysis-history">Analysis History</Link>
              </Button>
            </div>
          }
        />
      ) : (
        <Solutions
          analysis={analysis}
          picker={
            <div className="mb-6 space-y-1.5">
              <label htmlFor="solution-analysis" className="text-sm font-medium">
                Analysis with conflicts
              </label>
              <select
                id="solution-analysis"
                className={selectClass}
                value={analysis.id}
                onChange={(e) => setId(e.target.value)}
              >
                {withConflicts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.input.mode === "DEMO" ? "DEMO — NOT REAL LAW · " : "LIVE · "}
                    {a.input.productName} · {new Date(a.createdAt).toLocaleString()}
                  </option>
                ))}
              </select>
            </div>
          }
        />
      )}
    </>
  );
}

function Solutions({ analysis, picker }: { analysis: Analysis; picker: React.ReactNode }) {
  const demo = analysis.input.mode === "DEMO";
  const source = (id: string) => analysis.sources.find((s) => s.id === id);
  return (
    <>
      {picker}
      {demo && (
        <div role="note" className="mb-5 border-l-2 border-primary bg-primary/5 p-4 text-sm">
          <strong>DEMO MODE — NOT REAL LAW.</strong> Evidence below is synthetic test data.
        </div>
      )}
      <div className="mb-6 grid gap-3 sm:grid-cols-2">
        <Legend icon={ShieldCheck} title={demo ? "Synthetic evidence" : "Statutory evidence"}>
          Exact quoted wording saved with the analysis
          {demo ? " — NOT REAL LAW." : ", user-verified against the official source."}
        </Legend>
        <Legend icon={Sparkles} title="Generated suggestion">
          Rule-based engineering options. Not legal advice, not verified, not a legal conclusion.
        </Legend>
      </div>

      <section aria-labelledby="workflow-heading" className="mb-8">
        <h2 id="workflow-heading" className="mb-3 text-sm font-semibold">
          Compliance workflow
        </h2>
        <ol className="grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {workflowSteps.map((step, i) => {
            const done = i === 0;
            return (
              <li
                key={step}
                className={`flex items-center gap-2 rounded-md border p-3 text-sm ${done ? "border-primary bg-primary/10" : "border-border bg-card"}`}
              >
                <span
                  className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}
                >
                  {done ? <Check className="size-3.5" aria-label="Done" /> : i + 1}
                </span>
                <span className="min-w-0">{step}</span>
                {i < workflowSteps.length - 1 && (
                  <ArrowRight
                    className="ml-auto hidden size-3.5 shrink-0 text-muted-foreground lg:block"
                    aria-hidden
                  />
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-labelledby="conflicts-heading" className="mb-8 space-y-4">
        <h2 id="conflicts-heading" className="text-sm font-semibold">
          Detected conflicts ({analysis.conflicts.length})
        </h2>
        {analysis.conflicts.slice(0, 50).map((c) => {
          const sides = [c.left, c.right].map((o) => ({ o, s: source(o.sourceId) }));
          return (
            <article key={c.id} className="rounded-lg border border-border bg-card p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-2">
                <AlertTriangle className="size-4 shrink-0 text-destructive" aria-hidden />
                <h3 className="min-w-0 font-medium">
                  {sides.map((x) => x.s?.jurisdiction ?? "Unknown").join(" vs ")}
                </h3>
                <span className="text-xs text-muted-foreground">{c.id}</span>
              </div>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {sides.map(({ o, s }) => (
                  <div
                    key={o.sourceId + o.quote}
                    className="min-w-0 border-l-2 border-primary pl-3"
                  >
                    <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                      {demo
                        ? "Synthetic evidence · NOT REAL LAW"
                        : `Statutory evidence · ${s?.status ?? ""}`}
                    </p>
                    <p className="mt-1 text-sm font-medium break-words">
                      {s?.jurisdiction} · {s?.title} · {s?.section}
                    </p>
                    <blockquote className="mt-1 text-sm break-words text-muted-foreground">
                      “{o.quote.trim()}”
                    </blockquote>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Requirement: {o.prohibited ? "prohibits" : "requires"} — {o.action}
                    </p>
                  </div>
                ))}
              </div>
              <div className="mt-4 rounded-md bg-muted/60 p-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold">
                  <Sparkles className="size-3.5 text-primary" aria-hidden /> Generated suggestions —
                  not legal advice
                </p>
                <ul className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
                  {approaches.map((a) => (
                    <li key={a.id} className="min-w-0">
                      <span className="font-medium">{a.name}:</span>{" "}
                      <span className="text-muted-foreground">{a.how}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          );
        })}
      </section>

      <section aria-labelledby="compare-heading">
        <h2 id="compare-heading" className="mb-3 text-sm font-semibold">
          Approach comparison · Generated suggestions
        </h2>
        <div
          className="overflow-x-auto border-y border-border"
          role="region"
          aria-label="Approach comparison"
          tabIndex={0}
        >
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-muted/50">
              <tr>
                {["Approach", "How it works", "Trade-off", "Effort", "Legal confirmation"].map(
                  (h) => (
                    <th key={h} scope="col" className="p-3 font-medium">
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {approaches.map((a) => (
                <tr key={a.id} className="border-t border-border align-top">
                  <th scope="row" className="p-3 font-medium">
                    {a.name}
                  </th>
                  <td className="p-3 text-muted-foreground">{a.how}</td>
                  <td className="p-3 text-muted-foreground">{a.tradeOff}</td>
                  <td className="p-3">{a.effort}</td>
                  <td className="p-3">Required</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Opposite mandatory wording may not be solvable through architecture alone. No approach is
          confirmed to satisfy any law.
        </p>
      </section>
    </>
  );
}

function Legend({
  icon: Icon,
  title,
  children,
}: {
  icon: typeof Sparkles;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-3 rounded-lg border border-border bg-card p-4">
      <Icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
      <div className="min-w-0">
        <p className="text-sm font-semibold">{title}</p>
        <p className="text-xs text-muted-foreground">{children}</p>
      </div>
    </div>
  );
}
