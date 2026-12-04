import { createFileRoute } from "@tanstack/react-router";
import { ArchitectureSolutions } from "@/components/solutions/ArchitectureSolutions";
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
  return <ArchitectureSolutions />;
}
