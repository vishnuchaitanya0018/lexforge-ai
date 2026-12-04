import { createFileRoute } from "@tanstack/react-router";
import { Network } from "lucide-react";
import { SimplePage } from "@/components/app/SimplePage";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/architecture-solutions")({
  head: () =>
    pageHead(
      "Architecture Solutions",
      "Compliance architecture patterns that can satisfy several jurisdictions at once.",
    ),
  component: Page,
});

function Page() {
  return (
    <SimplePage
      title="Architecture Solutions"
      description="Compliance architecture patterns that can satisfy several jurisdictions at once."
      icon={Network}
      emptyTitle="No solutions proposed yet"
      emptyText="Solutions are generated from detected conflicts. Run an analysis first."
      withCta
    />
  );
}
