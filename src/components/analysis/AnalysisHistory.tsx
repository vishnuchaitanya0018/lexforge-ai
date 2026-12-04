import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { History, FilePlus2, ArrowRight } from "lucide-react";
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

export function AnalysisHistory() {
  const { analyses, loading, error, reload } = useAnalysisHistory();
  const [mode, setMode] = useState("LIVE");
  const visible = analyses.filter((a) => a.input.mode === mode);
  return (
    <>
      <PageHeader
        title="Analysis History"
        description="Saved scenario comparisons and their preserved evidence, in this browser only."
        actions={
          <Button asChild>
            <Link to="/new-analysis">
              <FilePlus2 />
              New Analysis
            </Link>
          </Button>
        }
      />
      <div className="mb-6 max-w-xs">
        <label htmlFor="history-mode" className="mb-2 block text-xs text-muted-foreground">
          Analysis mode
        </label>
        <Select value={mode} onValueChange={setMode}>
          <SelectTrigger id="history-mode">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="LIVE">Live analyses</SelectItem>
            <SelectItem value="DEMO">DEMO MODE — NOT REAL LAW</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {mode === "DEMO" && (
        <p
          role="status"
          className="mb-6 border-l-2 border-primary bg-primary/5 p-4 text-sm font-semibold"
        >
          DEMO MODE — NOT REAL LAW · Synthetic findings only
        </p>
      )}
      {loading ? (
        <p role="status" className="py-12 text-sm text-muted-foreground">
          Loading saved analyses…
        </p>
      ) : error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}{" "}
          <Button variant="outline" onClick={() => void reload()}>
            Retry history
          </Button>
        </p>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={History}
          title={mode === "DEMO" ? "No demo analyses yet" : "No live analyses yet"}
          description="Completed comparisons will appear here after an analysis is saved."
          action={
            <Button asChild variant="outline">
              <Link to="/new-analysis">New Analysis</Link>
            </Button>
          }
        />
      ) : (
        <div className="divide-y divide-border border-y border-border">
          {visible.map((a) => (
            <article
              key={a.id}
              className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">
                  {new Date(a.createdAt).toLocaleString()} · {a.input.domain}
                </p>
                <h2 className="mt-2 break-words font-semibold">{a.input.productName}</h2>
                <p className="mt-2 break-words text-sm text-muted-foreground">
                  {a.input.sourceJurisdiction} → {a.input.targetJurisdictions.join(", ")}
                </p>
                <p className="mt-2 text-xs text-primary">
                  {mode === "DEMO" ? "NOT REAL LAW · " : ""}
                  {a.status} · {a.conflicts.length} potential conflict(s)
                </p>
              </div>
              <Button asChild variant="outline" className="shrink-0 self-start">
                <Link to="/conflict-matrix" search={{ id: a.id }}>
                  Open matrix
                  <ArrowRight />
                </Link>
              </Button>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
