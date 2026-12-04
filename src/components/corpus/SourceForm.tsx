import { useState, type FormEvent } from "react";
import { Upload, Save, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  blankSource,
  sourceSchema,
  sourceTypes,
  type SourceInput,
  type SourceRecord,
} from "@/lib/corpus/model";
import { extractDocument } from "@/lib/corpus/extract";

export function SourceForm({
  previous,
  onSave,
}: {
  previous: SourceRecord | null;
  onSave: (source: SourceInput) => Promise<void>;
}) {
  const [draft, setDraft] = useState<SourceInput>(() =>
    previous
      ? {
          ...blankSource(),
          jurisdiction: previous.jurisdiction,
          title: previous.title,
          section: previous.section,
          url: previous.url,
          sourceType: previous.sourceType,
          isSynthetic: previous.isSynthetic,
          previousVersionId: previous.id,
        }
      : blankSource(),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const update = <K extends keyof SourceInput>(key: K, value: SourceInput[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));
  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const parsed = sourceSchema.safeParse(draft);
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      await onSave(parsed.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save source.");
    } finally {
      setBusy(false);
    }
  }
  function field(
    key:
      | "jurisdiction"
      | "title"
      | "section"
      | "url"
      | "publicationDate"
      | "effectiveDate"
      | "retrievalDate"
      | "version"
      | "pageReferences",
    label: string,
    type = "text",
    required = true,
  ) {
    return (
      <div className="space-y-1.5">
        <label htmlFor={key} className="text-sm font-medium">
          {label}
          {required ? " *" : ""}
        </label>
        <Input
          id={key}
          type={type}
          value={draft[key]}
          maxLength={key === "url" ? 2048 : 300}
          onChange={(e) => update(key, e.target.value)}
          aria-invalid={!!errors[key]}
          aria-describedby={errors[key] ? `${key}-error` : undefined}
        />
        {errors[key] && (
          <p id={`${key}-error`} className="text-xs text-destructive">
            {errors[key]}
          </p>
        )}
      </div>
    );
  }
  const url = sourceSchema.shape.url.safeParse(draft.url);
  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      {previous && (
        <p className="text-sm text-muted-foreground">
          New version of {previous.title}, {previous.section}. The previous record remains
          unchanged.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {field("jurisdiction", "Jurisdiction / Country")}
        {field("title", "Legislation title")}
        {field("section", "Statutory provision / Section")}
        {field("version", "Version / Amendment information")}
        <div className="sm:col-span-2">
          {field("url", "Official source URL", "url")}
          {url.success && (
            <Button asChild variant="link" size="sm">
              <a href={url.data} target="_blank" rel="noopener noreferrer">
                Open original official source <ExternalLink />
              </a>
            </Button>
          )}
        </div>
        {field("publicationDate", "Publication / Amendment date", "date")}
        {field("effectiveDate", "Effective date (if known)", "date", false)}
        {field("retrievalDate", "Date retrieved", "date")}
        {field("pageReferences", "Page numbers / Section references", "text", false)}
        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="sourceType" className="text-sm font-medium">
            Source type *
          </label>
          <select
            id="sourceType"
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            value={draft.sourceType}
            onChange={(e) => {
              const v = sourceSchema.shape.sourceType.safeParse(e.target.value);
              if (v.success) update("sourceType", v.data);
            }}
          >
            {sourceTypes.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="border-y border-border py-4 space-y-3">
        <label htmlFor="document" className="flex items-center gap-2 text-sm font-medium">
          <Upload className="size-4 text-primary" /> Upload PDF or TXT (optional)
        </label>
        <Input
          id="document"
          type="file"
          accept=".pdf,.txt"
          disabled={busy || extracting}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setExtracting(true);
            setError("");
            try {
              const result = await extractDocument(file);
              setDraft((d) => ({
                ...d,
                documentName: file.name,
                extractedText: result.text,
                documentPages: result.pages,
                text: d.text || result.text,
                extractionReviewed: false,
              }));
            } catch (e) {
              setError(e instanceof Error ? e.message : "Document extraction failed.");
            } finally {
              setExtracting(false);
            }
          }}
        />
        {extracting && (
          <p role="status" className="text-sm text-muted-foreground">
            Extracting document text…
          </p>
        )}
        {draft.documentName && (
          <>
            <p className="text-sm break-all">
              {draft.documentName} · {draft.documentPages.length} page(s)
            </p>
            <details>
              <summary className="cursor-pointer text-sm text-primary">
                Review original extracted text by page
              </summary>
              {draft.documentPages.map((p) => (
                <div key={p.page} className="mt-3">
                  <p className="text-xs text-muted-foreground">Page {p.page}</p>
                  <pre className="mt-1 max-h-64 overflow-auto whitespace-pre-wrap break-words text-sm font-sans">
                    {p.text}
                  </pre>
                </div>
              ))}
            </details>
            <label className="flex items-start gap-2 text-sm">
              <input
                className="mt-1 accent-primary"
                type="checkbox"
                checked={draft.extractionReviewed}
                onChange={(e) => update("extractionReviewed", e.target.checked)}
              />
              I reviewed the extracted text and checked the saved provision’s wording against the
              document.
            </label>
            {errors["extractionReviewed"] && (
              <p className="text-xs text-destructive">{errors["extractionReviewed"]}</p>
            )}
          </>
        )}
      </div>
      <div className="space-y-2">
        <label htmlFor="text" className="text-sm font-medium">
          Exact statutory text *
        </label>
        <Textarea
          id="text"
          rows={8}
          maxLength={2_000_000}
          value={draft.text}
          onChange={(e) => update("text", e.target.value)}
          aria-invalid={!!errors["text"]}
        />
        <p className="text-xs text-muted-foreground">
          Original source text only. Preserve statutory wording and mandatory rights. PDF layout
          extraction may need correction against the original. No AI interpretation.
        </p>
        {errors["text"] && <p className="text-xs text-destructive">{errors["text"]}</p>}
      </div>
      <label className="flex items-start gap-2 text-sm">
        <input
          className="mt-1 accent-primary"
          type="checkbox"
          checked={draft.isSynthetic}
          onChange={(e) => update("isSynthetic", e.target.checked)}
        />
        Synthetic test clause — not real legislation and never eligible for verification.
      </label>
      <p className="text-xs text-muted-foreground">
        Saved as Pending Verification. An official-looking URL does not verify authenticity or
        establish that a law is currently in force.
      </p>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex justify-end">
        <Button disabled={busy || extracting} type="submit">
          <Save />
          {busy ? "Saving…" : "Save provision"}
        </Button>
      </div>
    </form>
  );
}
