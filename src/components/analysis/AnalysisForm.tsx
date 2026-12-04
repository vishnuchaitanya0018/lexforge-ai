import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { FlaskConical, LoaderCircle, Play, Plus, Library } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PageHeader } from "@/components/app/PageHeader";
import { listSources } from "@/lib/corpus/storage";
import type { SourceRecord } from "@/lib/corpus/model";
import {
  analysisInputSchema,
  domains,
  eligible,
  inDomain,
  runAnalysis,
  type AnalysisInput,
} from "@/lib/analysis/model";
import { buildDemoSources } from "@/lib/analysis/demo";
import { saveAnalysis } from "@/lib/analysis/storage";

const commonJurisdictions = [
  "India",
  "European Union",
  "United Kingdom",
  "United States",
  "Singapore",
  "Australia",
  "Canada",
];
const initial: AnalysisInput = {
  productName: "",
  description: "",
  sourceJurisdiction: "",
  targetJurisdictions: [],
  domain: "Data protection",
  mode: "LIVE",
  sourceIds: [],
};

export function AnalysisForm() {
  const navigate = useNavigate();
  const [form, setForm] = useState(initial);
  const [sources, setSources] = useState<SourceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [excluded, setExcluded] = useState<string[]>([]);
  const [custom, setCustom] = useState("");
  const [extra, setExtra] = useState<string[]>([]);
  async function reload() {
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
    void reload();
  }, []);
  const demo = form.mode === "DEMO";
  const selectedJurisdictions = [form.sourceJurisdiction, ...form.targetJurisdictions];
  const realSources = useMemo(() => sources.filter((s) => !s.isSynthetic), [sources]);
  const demoPool = useMemo(
    () => buildDemoSources(selectedJurisdictions, form.domain),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedJurisdictions.join("\u0000"), form.domain],
  );
  const pool = demo ? demoPool : realSources;
  const jurisdictions = [
    ...new Set([
      ...(demo ? [] : realSources.map((s) => s.jurisdiction)),
      ...commonJurisdictions,
      ...extra,
    ]),
  ].sort();
  const candidates = pool.filter(
    (s) => selectedJurisdictions.includes(s.jurisdiction) && inDomain(s, form.domain),
  );
  const selected = candidates.filter((s) => !excluded.includes(s.id));
  function update<K extends keyof AnalysisInput>(key: K, value: AnalysisInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors({});
    setError("");
    if (key === "domain" || key === "sourceJurisdiction" || key === "targetJurisdictions")
      setExcluded([]);
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError("");
    const parsed = analysisInputSchema.safeParse({ ...form, sourceIds: selected.map((s) => s.id) });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) next[String(issue.path[0])] ??= issue.message;
      setErrors(next);
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      // Yield so the loading state is painted before bounded browser-only comparison.
      await new Promise((resolve) => setTimeout(resolve, 30));
      const fresh = demo ? demoPool : await listSources();
      const result = runAnalysis(parsed.data, fresh);
      await saveAnalysis(result);
      await navigate({ to: "/conflict-matrix", search: { id: result.id } });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Analysis failed. Your form has been retained.");
    } finally {
      setBusy(false);
    }
  }
  function fieldError(key: string) {
    return errors[key] ? (
      <p id={`${key}-error`} role="alert" className="mt-1 text-xs text-destructive">
        {errors[key]}
      </p>
    ) : null;
  }
  return (
    <>
      <PageHeader
        title="New Analysis"
        description="Cross-jurisdictional scenario · Verified statutory evidence only."
      />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-y border-border py-4">
        <p className="text-sm text-muted-foreground">
          {demo ? "DEMO MODE — NOT REAL LAW" : "LIVE ANALYSIS · Legal Source Registry"}
        </p>
        <label className="flex items-center gap-3 text-sm font-medium" htmlFor="demo-mode">
          <FlaskConical className="size-4 text-primary" />
          Demo mode
          <Switch
            id="demo-mode"
            checked={demo}
            disabled={busy}
            onCheckedChange={(on) => {
              setForm((f) => ({
                ...f,
                mode: on ? "DEMO" : "LIVE",
              }));
              setExcluded([]);
              setErrors({});
              setError("");
            }}
          />
        </label>
      </div>
      {demo && (
        <div role="status" className="mb-6 border-l-2 border-primary bg-primary/5 p-4 text-sm">
          <strong>DEMO MODE — NOT REAL LAW</strong>
          <p className="mt-1 text-muted-foreground">
            Synthetic clauses only. No real provisions are included, and demo findings are not
            statutory evidence.
          </p>
        </div>
      )}
      {loadError && !demo && (
        <p role="alert" className="mb-4 text-sm text-destructive">
          {loadError}{" "}
          <Button variant="outline" size="sm" onClick={() => void reload()}>
            Retry sources
          </Button>
        </p>
      )}
      <form onSubmit={submit} noValidate aria-busy={busy} className="max-w-4xl">
        <fieldset disabled={busy} className="min-w-0 space-y-6">
          <div>
            <label htmlFor="productName" className="text-sm font-medium">
              Product/service name
            </label>
            <Input
              id="productName"
              className="mt-2"
              maxLength={100}
              value={form.productName}
              onChange={(e) => update("productName", e.target.value)}
              aria-invalid={!!errors["productName"]}
              aria-describedby={errors["productName"] ? "productName-error" : undefined}
            />
            {fieldError("productName")}
          </div>
          <div>
            <label htmlFor="description" className="text-sm font-medium">
              Product description
            </label>
            <Textarea
              id="description"
              className="mt-2 min-h-28"
              maxLength={5000}
              value={form.description}
              onChange={(e) => update("description", e.target.value)}
              aria-invalid={!!errors["description"]}
              aria-describedby={errors["description"] ? "description-error" : undefined}
            />
            {fieldError("description")}
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <label htmlFor="sourceJurisdiction" className="text-sm font-medium">
                Source jurisdiction
              </label>
              <Select
                key={form.mode}
                value={form.sourceJurisdiction}
                onValueChange={(value) => {
                  if (!value) return;
                  update("sourceJurisdiction", value);
                  setForm((f) => ({
                    ...f,
                    targetJurisdictions: f.targetJurisdictions.filter((j) => j !== value),
                  }));
                }}
              >
                <SelectTrigger
                  id="sourceJurisdiction"
                  className="mt-2"
                  aria-invalid={!!errors["sourceJurisdiction"]}
                >
                  <SelectValue placeholder="Select jurisdiction" />
                </SelectTrigger>
                <SelectContent>
                  {jurisdictions.map((j) => (
                    <SelectItem key={j} value={j}>
                      {j}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldError("sourceJurisdiction")}
            </div>
            <div>
              <label htmlFor="domain" className="text-sm font-medium">
                Regulatory domain
              </label>
              <Select
                value={form.domain}
                onValueChange={(value) => {
                  const d = domains.find((v) => v === value);
                  if (d) update("domain", d);
                }}
              >
                <SelectTrigger id="domain" className="mt-2">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {domains.map((d) => (
                    <SelectItem key={d} value={d}>
                      {d}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <fieldset className="min-w-0">
            <legend className="mb-3 text-sm font-medium">Target jurisdictions</legend>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {jurisdictions
                .filter((j) => j !== form.sourceJurisdiction)
                .map((j) => (
                  <label key={j} className="flex items-start gap-3 text-sm">
                    <Checkbox
                      checked={form.targetJurisdictions.includes(j)}
                      onCheckedChange={(on) =>
                        update(
                          "targetJurisdictions",
                          on === true
                            ? [...form.targetJurisdictions, j]
                            : form.targetJurisdictions.filter((v) => v !== j),
                        )
                      }
                    />
                    <span className="break-words">{j}</span>
                  </label>
                ))}
            </div>
            {fieldError("targetJurisdictions")}
            <div className="mt-4 flex gap-2">
              <Input
                aria-label="Additional jurisdiction"
                placeholder="Additional jurisdiction"
                maxLength={100}
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
              />
              <Button
                type="button"
                variant="outline"
                aria-label="Add jurisdiction"
                onClick={() => {
                  const valid = analysisInputSchema.shape.sourceJurisdiction.safeParse(custom);
                  if (!valid.success) {
                    setError(
                      "Enter a jurisdiction name without control characters (maximum 100 characters).",
                    );
                    return;
                  }
                  setExtra((v) => [...new Set([...v, valid.data])]);
                  setCustom("");
                  setError("");
                }}
              >
                <Plus />
              </Button>
            </div>
          </fieldset>
          <section className="border-y border-border py-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-semibold">Provisions in scope</h2>
              <Button asChild variant="link" size="sm">
                <Link to="/legal-corpus">
                  <Library />
                  Legal Source Registry
                </Link>
              </Button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Domain keyword matches · Product applicability must be reviewed. Select applicable
              provisions; unverified records cannot support conflicts.
            </p>
            {loading && !demo ? (
              <p role="status" className="mt-4 text-sm text-muted-foreground">
                Loading legal sources…
              </p>
            ) : candidates.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">
                No matching provisions in the selected jurisdictions and domain.
              </p>
            ) : (
              <div className="mt-4 max-h-80 space-y-4 overflow-auto">
                {candidates.map((s) => (
                  <label key={s.id} className="flex items-start gap-3 text-sm">
                    <Checkbox
                      checked={!excluded.includes(s.id)}
                      onCheckedChange={(on) =>
                        setExcluded((v) =>
                          on === true ? v.filter((id) => id !== s.id) : [...v, s.id],
                        )
                      }
                    />
                    <span className="min-w-0 break-words">
                      <span className="font-medium">
                        {s.jurisdiction} · {s.title} · {s.section}
                      </span>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {demo ? "NOT REAL LAW" : s.status}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            )}
            <p className="mt-4 text-xs text-primary">
              {selected.filter((s) => eligible(s, form.mode)).length}{" "}
              {demo ? "synthetic" : "verified"} provisions selected
            </p>
            {fieldError("sourceIds")}
          </section>
        </fieldset>
        {error && (
          <p role="alert" className="mt-4 break-words text-sm text-destructive">
            {error}
          </p>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <Button type="submit" disabled={busy || (!demo && (loading || !!loadError))}>
            {busy ? <LoaderCircle className="animate-spin motion-reduce:animate-none" /> : <Play />}
            {busy ? "Analysing and saving…" : "Analyse"}
          </Button>
          <span className="text-xs text-muted-foreground">
            Saved in this browser only · Not legal advice
          </span>
        </div>
      </form>
    </>
  );
}
