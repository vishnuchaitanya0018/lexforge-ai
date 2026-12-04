import { useEffect, useState } from "react";
import {
  Plus,
  Library,
  Search,
  ExternalLink,
  ShieldCheck,
  AlertTriangle,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { PageHeader } from "@/components/app/PageHeader";
import { EmptyState } from "@/components/app/EmptyState";
import { SourceForm } from "./SourceForm";
import {
  changeStatus,
  filterSources,
  statuses,
  VERIFIED,
  type SourceRecord,
  type SourceInput,
} from "@/lib/corpus/model";
import { listSources, saveSource } from "@/lib/corpus/storage";

export function Registry() {
  const [sources, setSources] = useState<SourceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [adding, setAdding] = useState(false);
  const [previous, setPrevious] = useState<SourceRecord | null>(null);
  const [selected, setSelected] = useState<SourceRecord | null>(null);
  const [search, setSearch] = useState("");
  const [jurisdiction, setJurisdiction] = useState("");
  const [status, setStatus] = useState("");
  const [nextStatus, setNextStatus] = useState<SourceRecord["status"]>(statuses[0]);
  const [confirmed, setConfirmed] = useState(false);
  const [saving, setSaving] = useState(false);
  async function reload() {
    setError("");
    setLoading(true);
    try {
      setSources(await listSources());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Cannot load registry.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void reload();
  }, []);
  async function add(input: SourceInput) {
    const record: SourceRecord = {
      ...input,
      id: crypto.randomUUID(),
      status: statuses[0],
      createdAt: new Date().toISOString(),
      verifiedAt: null,
    };
    await saveSource(record, true);
    setSources((s) => [record, ...s]);
    setAdding(false);
    setNotice("Provision saved locally as Pending Verification.");
  }
  const visible = filterSources(sources, search, jurisdiction, status);
  const verified = sources.filter((s) => s.status === VERIFIED).length;
  return (
    <>
      <PageHeader
        title="Verified Legal Source Registry"
        description="Legal Corpus · Official source text, provenance and user-reviewed evidence."
        actions={
          <Button
            disabled={loading || !!error}
            onClick={() => {
              setPrevious(null);
              setAdding(true);
            }}
          >
            <Plus /> Add Legal Source
          </Button>
        }
      />
      <div className="mb-6 flex flex-wrap gap-x-6 gap-y-2 border-y border-border py-3 text-sm">
        <span>
          <strong>{sources.length}</strong> provisions
        </span>
        <span className="flex items-center gap-2">
          <ShieldCheck className="size-4 text-primary" />
          <strong>{verified}</strong> user verified
        </span>
        <span className="text-muted-foreground">
          Local browser storage · Not synced or backed up
        </span>
      </div>
      {!loading && verified === 0 && (
        <div role="status" className="mb-6 flex gap-3 border-l-2 border-primary bg-primary/5 p-4">
          <AlertTriangle className="size-5 shrink-0 text-primary" />
          <div>
            <p className="text-sm font-semibold">INSUFFICIENT STATUTORY EVIDENCE</p>
            <p className="mt-1 text-sm text-muted-foreground">
              No user-verified official sources exist. Add official legislation, a government
              gazette or a regulator’s publication, then check each provision against its original
              source. Blogs, law-firm articles and AI summaries are not statutory evidence.
            </p>
          </div>
        </div>
      )}
      {notice && (
        <p role="status" className="mb-4 text-sm text-primary">
          {notice}
        </p>
      )}
      {error && (
        <div role="alert" className="mb-4 text-sm text-destructive">
          {error}{" "}
          <Button variant="outline" size="sm" onClick={() => void reload()}>
            Retry
          </Button>
        </div>
      )}
      <div className="mb-5 grid gap-3 md:grid-cols-[minmax(0,1fr)_180px_220px]">
        <div className="relative">
          <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
          <Input
            className="pl-9"
            aria-label="Search provisions"
            placeholder="Search title, section, jurisdiction or keywords"
            maxLength={300}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          aria-label="Filter jurisdiction"
          className="h-10 min-w-0 rounded-md border border-input bg-background px-3 text-sm"
          value={jurisdiction}
          onChange={(e) => setJurisdiction(e.target.value)}
        >
          <option value="">All jurisdictions</option>
          {[...new Set(sources.map((s) => s.jurisdiction))].sort().map((j) => (
            <option key={j}>{j}</option>
          ))}
        </select>
        <select
          aria-label="Filter verification status"
          className="h-10 min-w-0 rounded-md border border-input bg-background px-3 text-sm"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">All verification statuses</option>
          {statuses.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      {loading ? (
        <p role="status" className="py-12 text-center text-muted-foreground">
          Loading saved sources…
        </p>
      ) : sources.length === 0 ? (
        <EmptyState
          icon={Library}
          title="No legal sources registered"
          description="Register an authoritative official source and paste its exact statutory text, or upload a PDF or TXT document to review before saving."
        />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching provisions"
          description="No saved provisions match these search terms and filters."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setSearch("");
                setJurisdiction("");
                setStatus("");
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <div className="divide-y divide-border border-y border-border">
          {visible.map((s) => (
            <div
              key={s.id}
              className="flex flex-col gap-3 py-5 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground break-words">
                  {s.jurisdiction} · {s.section}
                </p>
                <h2 className="mt-1 font-semibold break-words">{s.title}</h2>
                <p className="mt-1 text-xs text-muted-foreground break-words">
                  {s.version} · Retrieved {s.retrievalDate}
                </p>
                <p className="mt-3 text-xs text-primary">
                  {s.status}
                  {s.isSynthetic ? " · SYNTHETIC TEST ONLY — NOT LEGAL EVIDENCE" : ""}
                </p>
                {(s.status === "Insufficient Evidence" || s.status === "Superseded") && (
                  <p className="mt-1 text-xs text-destructive">
                    INSUFFICIENT STATUTORY EVIDENCE · Not verified evidence
                  </p>
                )}
              </div>
              <Button
                variant="outline"
                className="shrink-0 self-start"
                onClick={() => {
                  setSelected(s);
                  setNextStatus(s.status);
                  setConfirmed(false);
                  setError("");
                }}
              >
                <FileText /> Review provision
              </Button>
            </div>
          ))}
        </div>
      )}
      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto">
          <DialogTitle>{previous ? "Register a new version" : "Add Legal Source"}</DialogTitle>
          <DialogDescription>
            Authoritative official sources only. Each saved provision retains its original text and
            version.
          </DialogDescription>
          <SourceForm previous={previous} onSave={add} />
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto">
          <DialogTitle className="pr-6 break-words">{selected?.title}</DialogTitle>
          <DialogDescription>
            Original source text and evidence traceability. Verification is performed by you, not
            automatically.
          </DialogDescription>
          {selected && (
            <>
              <p className="text-sm text-primary">
                {selected.status}
                {selected.isSynthetic ? " · SYNTHETIC TEST ONLY — NOT LEGAL EVIDENCE" : ""}
              </p>
              {selected.status !== VERIFIED && (
                <p className="text-sm font-semibold">INSUFFICIENT STATUTORY EVIDENCE</p>
              )}
              <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                {[
                  ["Jurisdiction", selected.jurisdiction],
                  ["Section", selected.section],
                  ["Version / Amendment", selected.version],
                  ["Source type", selected.sourceType],
                  ["Publication / Amendment date", selected.publicationDate],
                  [
                    "Effective date",
                    selected.effectiveDate || "Unknown — current force not established",
                  ],
                  ["Date retrieved", selected.retrievalDate],
                  ["Document name", selected.documentName || "Manually pasted statutory text"],
                  ["Page / Section references", selected.pageReferences || "Not recorded"],
                  ["User verification date", selected.verifiedAt?.slice(0, 10) || "Not verified"],
                  ["Previous version record", selected.previousVersionId || "None"],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="mt-1 break-words">{value}</dd>
                  </div>
                ))}
              </dl>
              <Button
                asChild
                variant="link"
                className="h-auto justify-start whitespace-normal break-all p-0"
              >
                <a href={selected.url} target="_blank" rel="noopener noreferrer">
                  <ExternalLink />
                  {selected.url}
                </a>
              </Button>
              <section className="border-y border-border py-4">
                <h3 className="mb-3 text-sm font-semibold">
                  Exact original statutory text · Not AI interpretation
                </h3>
                <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words font-sans text-sm leading-relaxed">
                  {selected.text}
                </pre>
              </section>
              {selected.documentPages.length > 0 && (
                <details>
                  <summary className="cursor-pointer text-sm text-primary">
                    Original document extraction · {selected.documentName}
                  </summary>
                  {selected.documentPages.map((p) => (
                    <div key={p.page} className="mt-3">
                      <p className="text-xs text-muted-foreground">Page {p.page}</p>
                      <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words font-sans text-sm">
                        {p.text}
                      </pre>
                    </div>
                  ))}
                </details>
              )}
              <div className="space-y-3">
                <label htmlFor="verification" className="text-sm font-medium">
                  Evidence status
                </label>
                <select
                  id="verification"
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={nextStatus}
                  onChange={(e) => {
                    const value = statuses.find((s) => s === e.target.value);
                    if (value) {
                      setNextStatus(value);
                      setConfirmed(false);
                    }
                  }}
                >
                  {statuses.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                {selected.isSynthetic && (
                  <p className="text-sm text-destructive">
                    Synthetic test clauses cannot be verified or used as statutory evidence.
                  </p>
                )}
                {nextStatus === VERIFIED && !selected.isSynthetic && (
                  <label className="flex items-start gap-2 text-sm">
                    <input
                      className="mt-1 accent-primary"
                      type="checkbox"
                      checked={confirmed}
                      onChange={(e) => setConfirmed(e.target.checked)}
                    />
                    I checked this exact text, section and version against the original official
                    source. This is my verification, not automatic government verification.
                  </label>
                )}
                <p className="text-xs text-muted-foreground">
                  Verification does not establish current force. New amendments must be registered
                  separately; old wording is never replaced.
                </p>
                {error && (
                  <p role="alert" className="text-sm text-destructive">
                    {error}
                  </p>
                )}
                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setPrevious(selected);
                      setSelected(null);
                      setAdding(true);
                    }}
                  >
                    <Plus /> Register new version
                  </Button>
                  <Button
                    disabled={saving || (nextStatus === VERIFIED && !confirmed)}
                    onClick={async () => {
                      setSaving(true);
                      setError("");
                      try {
                        const updated = changeStatus(selected, nextStatus, confirmed);
                        await saveSource(updated);
                        setSelected(updated);
                        setSources((s) => s.map((v) => (v.id === updated.id ? updated : v)));
                        setNotice("Evidence status saved locally.");
                      } catch (e) {
                        setError(e instanceof Error ? e.message : "Status update failed.");
                      } finally {
                        setSaving(false);
                      }
                    }}
                  >
                    <ShieldCheck />
                    {saving ? "Saving…" : "Save evidence status"}
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
