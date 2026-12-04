<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- App shell lives in src/components/app (AppLayout wraps <Outlet /> in __root); nav items are defined once in nav.ts — keeps sidebar and routes in sync.
- One route file per sidebar page; page head() via src/lib/meta.ts pageHead — consistent SEO with no duplication.
- Never show invented legal analysis or statutory citations; use empty states until real data exists — hackathon integrity requirement.
- Keep the source registry browser-only in IndexedDB, validating records at read/write boundaries; this provides local persistence without transmitting legal documents.
- Preserve provision text and provenance as immutable records, registering amendments separately; status updates may only change verification fields.
- Load PDF.js and its bundled worker dynamically during document upload; this keeps browser-only PDF extraction out of SSR execution.
- Keep analysis inputs, comparison rules and validated immutable evidence snapshots in src/lib/analysis, with IndexedDB history isolated from the source registry; legal documents stay browser-only and past results retain provenance.
- Detect only explicit opposing must/shall clauses with identical normalized subjects and actions, excluding conditional clauses; conservative candidate detection must never imply a complete legal assessment.
- Select analysis history by an optional validated matrix search ID, defaulting to the latest live result; demo fixtures and demo history remain explicitly separated from real evidence.
- Theme: light tokens in :root, dark in .dark (default via html class); ThemeToggle persists to localStorage and an inline head script applies it pre-paint — no flash, no theme dependency.
