import { obligations } from "@/lib/analysis/model";
import type { SourceRecord } from "@/lib/corpus/model";

export type DiffPart = {
  type: "same" | "added" | "removed" | "modified";
  text: string;
  was?: string;
};
export const MAX_DIFF_WORDS = 3000;

const tokens = (s: string) => s.match(/\S+|\s+/g) ?? [];

/** Word-level LCS diff; an adjacent removal + addition is reported as a modification. */
export function diffWords(original: string, proposed: string): DiffPart[] {
  const a = tokens(original),
    b = tokens(proposed);
  if (a.length > MAX_DIFF_WORDS * 2 || b.length > MAX_DIFF_WORDS * 2)
    throw new Error(`Comparison is limited to about ${MAX_DIFF_WORDS} words per side.`);
  const n = a.length,
    m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      dp[i]![j] = a[i] === b[j] ? dp[i + 1]![j + 1]! + 1 : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
  const raw: DiffPart[] = [];
  const push = (type: DiffPart["type"], text: string) => {
    const last = raw[raw.length - 1];
    if (last && last.type === type) last.text += text;
    else raw.push({ type, text });
  };
  let i = 0,
    j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) (push("same", a[i++]!), j++);
    else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) push("removed", a[i++]!);
    else push("added", b[j++]!);
  }
  while (i < n) push("removed", a[i++]!);
  while (j < m) push("added", b[j++]!);
  const out: DiffPart[] = [];
  for (let k = 0; k < raw.length; k++) {
    const cur = raw[k]!,
      next = raw[k + 1];
    if (cur.type === "removed" && next?.type === "added" && cur.text.trim() && next.text.trim()) {
      out.push({ type: "modified", text: next.text, was: cur.text });
      k++;
    } else out.push(cur);
  }
  return out;
}

export type Implication = { kind: string; detail: string };
export type Affected = {
  jurisdiction: string;
  title: string;
  section: string;
  quote: string;
  opposes: boolean;
};

/** Wording-level effects of an amendment; suggestions only, never legal conclusions. */
export function simulate(original: SourceRecord, proposedText: string, others: SourceRecord[]) {
  const before = obligations(original);
  const after = obligations({ ...original, text: proposedText });
  const key = (o: { subject: string; action: string }) => `${o.subject}\u0000${o.action}`;
  const implications: Implication[] = [];
  for (const o of after) {
    const prev = before.find((b) => key(b) === key(o));
    if (!prev) implications.push({ kind: "New obligation", detail: o.quote.trim() });
    else if (prev.prohibited !== o.prohibited)
      implications.push({
        kind: "Obligation reversed",
        detail: `${prev.quote.trim()} → ${o.quote.trim()}`,
      });
  }
  for (const b of before)
    if (!after.some((o) => key(o) === key(b)))
      implications.push({
        kind: "Obligation removed or no longer mandatory",
        detail: b.quote.trim(),
      });
  const affected: Affected[] = [];
  for (const s of others) {
    if (s.id === original.id || s.jurisdiction === original.jurisdiction) continue;
    if (s.isSynthetic !== original.isSynthetic) continue;
    for (const o of obligations(s)) {
      const match = after.find((x) => key(x) === key(o)) ?? before.find((x) => key(x) === key(o));
      if (!match) continue;
      affected.push({
        jurisdiction: s.jurisdiction,
        title: s.title,
        section: s.section,
        quote: o.quote.trim(),
        opposes: after.some((x) => key(x) === key(o) && x.prohibited !== o.prohibited),
      });
    }
  }
  return { implications, affected: affected.slice(0, 200) };
}
