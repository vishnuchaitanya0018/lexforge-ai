import { createFileRoute } from "@tanstack/react-router";
import { Grid3x3 } from "lucide-react";
import { SimplePage } from "@/components/app/SimplePage";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/conflict-matrix")({
  head: () => pageHead("Conflict Matrix", "Side-by-side view of obligations that clash between jurisdictions."),
  component: Page,
});

function Page() {
  return (
    <SimplePage title="Conflict Matrix" description="Side-by-side view of obligations that clash between jurisdictions." icon={Grid3x3}
      emptyTitle="No conflicts to display" emptyText="Conflicts appear here once an analysis compares provisions from your legal corpus." withCta />
  );
}
