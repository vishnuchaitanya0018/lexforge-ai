import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { ConflictMatrix } from "@/components/analysis/ConflictMatrix";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/conflict-matrix")({
  validateSearch: (search): { id?: string } => {
    const parsed = z.string().min(1).max(100).safeParse(search["id"]);
    return parsed.success ? { id: parsed.data } : {};
  },
  head: () =>
    pageHead(
      "Conflict Matrix",
      "Compare exact statutory obligations, potential contradictions and evidence verification status across jurisdictions.",
    ),
  component: Page,
});

function Page() {
  const { id } = Route.useSearch();
  return <ConflictMatrix {...(id ? { id } : {})} />;
}
