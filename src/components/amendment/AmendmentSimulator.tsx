import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { FlaskConical, Library, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/app/PageHeader";
import { EmptyState } from "@/components/app/EmptyState";
import { listSources } from "@/lib/corpus/storage";
import type { SourceRecord } from "@/lib/corpus/model";
import { diffWords, simulate, type DiffPart } from "@/lib/amendment/diff";

const selectClass =
  "h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring";

export function AmendmentSimulator() {
  const [sources, setSources] = useState<SourceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [jurisdiction, setJurisdiction] = useState("");
  const [sourceId, setSourceId] = useState("");
  const [proposed, setProposed] = useState("");
  const [result, setResult] = useState<{
    diff: DiffPart[];
    sim: ReturnType<typeof simulate>;
    source: SourceRecord;
    text: string;
  } | null>(null);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setLoadError("");
    try {
      setSources(await listSources());
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Cannot load legal sources.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);

  const jurisdictions = useMemo(
    () => [...new Set(sources.map((s) => s.jurisdiction))].sort(),
    [sources],
  );
  const inJurisdiction = sources.filter((s) => s.jurisdiction === jurisdiction);
  const source = inJurisdiction.find((s) => s.id === sourceId);

  function run() {
    setError("");
    setResult(null);
    if (!source) return setError("Select a jurisdiction and provision.");
    const text = proposed.trim();
    if (!text) return setError("Enter the proposed amendment wording.");
    if (text.length > 50_000) return setError("Proposed wording is limited to 50,000 characters.");
    try {
      setResult({
        diff: diffWords(source.text, text),
        sim: simulate(source, text, sources),
        source,
        text,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Simulation failed.");
    }
  }

  return (
    <>
      <PageHeader
        title="Amendment Simulator"
        description="Compare a proposed amendment with a registered provision and preview wording-level effects."
      />
      <div role="note" className="mb-6 border-l-2 border-primary bg-primary/5 p-4 text-sm">
        <strong>SIMULATED — SUGGESTIONS ONLY.</strong> Results compare wording; they are not legal
        conclusions, and proposed text is never saved to the registry.
      </div>
      {loading ? (
        <p role="status" className="py-12 text-sm text-muted-foreground">
          Loading legal sources…
        </p>
      ) : loadError ? (
        <div role="alert" className="border-l-2 border-destructive bg-destructive/10 p-4 text-sm">
          <p>{loadError}</p>
          <Button className="mt-3" variant="outline" size="sm" onClick={() => void load()}>
            Try again
          </Button>
        </div>
      ) : sources.length === 0 ? (
        <EmptyState
          icon={FlaskConical}
          title="No provisions to amend"
          description="Register a provision with its exact statutory text in the Legal Source Registry first."
          action={
            <Button asChild>
              <Link to="/legal-corpus">
                <Library /> Open Legal Source Registry
              </Link>
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="am-jurisdiction" className="text-sm font-medium">
                Jurisdiction
              </label>
              <select
                id="am-jurisdiction"
                className={selectClass}
                value={jurisdiction}
                onChange={(e) => {
                  setJurisdiction(e.target.value);
                  setSourceId("");
                  setProposed("");
                  setResult(null);
                }}
              >
                <option value="">Select jurisdiction</option>
                {jurisdictions.map((j) => (
                  <option key={j}>{j}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="am-source" className="text-sm font-medium">
                Provision
              </label>
              <select
                id="am-source"
                className={selectClass}
                value={sourceId}
                disabled={!jurisdiction}
                onChange={(e) => {
                  setSourceId(e.target.value);
                  setProposed(inJurisdiction.find((s) => s.id === e.target.value)?.text ?? "");
                  setResult(null);
                }}
              >
                <option value="">Select provision</option>
                {inJurisdiction.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title} · {s.section} · {s.isSynthetic ? "SYNTHETIC" : s.status}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="mt-4 space-y-1.5">
            <label htmlFor="am-text" className="text-sm font-medium">
              Proposed amendment wording
            </label>
            <Textarea
              id="am-text"
              rows={6}
              maxLength={50_000}
              disabled={!source}
              value={proposed}
              onChange={(e) => setProposed(e.target.value)}
            />
          </div>
          {error && (
            <p role="alert" className="mt-3 text-sm text-destructive">
              {error}
            </p>
          )}
          <Button className="mt-4" onClick={run} disabled={!source}>
            <FlaskConical /> Simulate amendment
          </Button>
          {result && <Result {...result} />}
        </>
      )}
    </>
  );
}

const styles: Record<DiffPart["type"], string> = {
  same: "",
  added: "rounded-sm bg-chart-5/25 underline decoration-chart-5",
  removed: "rounded-sm bg-destructive/20 line-through decoration-destructive",
  modified: "rounded-sm bg-chart-3/25 underline decoration-wavy decoration-chart-3",
};

function Result({
  diff,
  sim,
  source,
  text,
}: {
  diff: DiffPart[];
  sim: ReturnType<typeof simulate>;
  source: SourceRecord;
  text: string;
}) {
  const original = diff.filter((p) => p.type !== "added");
  const proposed = diff.filter((p) => p.type !== "removed");
  const changes = diff.filter((p) => p.type !== "same").length;
  return (
    <section aria-labelledby="sim-heading" className="mt-8">
      <h2 id="sim-heading" className="text-sm font-semibold">
        Simulation result · {changes} change(s) · SUGGESTION, NOT A LEGAL CONCLUSION
      </h2>
      <div className="mt-2 flex flex-wrap gap-4 text-xs" aria-label="Legend">
        <span className={styles.added}>Added</span>
        <span className={styles.removed}>Removed</span>
        <span className={styles.modified}>Modified</span>
      </div>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="min-w-0 rounded-lg border border-border bg-card p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">
            Original wording · {source.isSynthetic ? "SYNTHETIC — NOT REAL LAW" : source.status}
          </p>
          <p className="mt-1 text-xs text-muted-foreground break-words">
            {source.jurisdiction} · {source.title} · {source.section}
          </p>
          <p className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap break-words text-sm">
            {original.map((p, i) => (
              <span key={i} className={p.type === "modified" ? styles.modified : styles[p.type]}>
                {p.type === "modified" ? p.was : p.text}
              </span>
            ))}
          </p>
        </div>
        <div className="min-w-0 rounded-lg border border-border bg-card p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">
            Proposed wording · Simulated, not law
          </p>
          <p className="mt-1 text-xs text-muted-foreground">{text.length} characters</p>
          <p className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap break-words text-sm">
            {proposed.map((p, i) => (
              <span key={i} className={styles[p.type]}>
                {p.text}
              </span>
            ))}
          </p>
        </div>
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <h3 className="flex items-center gap-1.5 text-sm font-medium">
            <Sparkles className="size-4 text-primary" aria-hidden /> Potential regulatory
            implications
          </h3>
          {sim.implications.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">
              No change to explicit must/shall obligations was detected. Other effects may exist and
              require legal review.
            </p>
          ) : (
            <ul className="mt-2 space-y-2 text-sm">
              {sim.implications.map((i, k) => (
                <li key={k} className="break-words">
                  <span className="font-medium">{i.kind}:</span>{" "}
                  <span className="text-muted-foreground">{i.detail}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-medium">Affected jurisdictions</h3>
          {sim.affected.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">
              No registered provision in another jurisdiction uses the same subject and action.
            </p>
          ) : (
            <ul className="mt-2 space-y-2 text-sm">
              {sim.affected.map((a, k) => (
                <li key={k} className="break-words">
                  <span className="font-medium">{a.jurisdiction}</span> ·{" "}
                  <span className={a.opposes ? "text-destructive" : "text-primary"}>
                    {a.opposes ? "Would oppose" : "Would align"}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {a.title} · {a.section}: “{a.quote}”
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
