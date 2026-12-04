import { createFileRoute } from "@tanstack/react-router";
import { FlaskConical } from "lucide-react";
import { SimplePage } from "@/components/app/SimplePage";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/amendment-simulator")({
  head: () =>
    pageHead(
      "Amendment Simulator",
      "Model how a proposed legal amendment would change existing conflicts.",
    ),
  component: Page,
});

function Page() {
  return (
    <SimplePage
      title="Amendment Simulator"
      description="Model how a proposed legal amendment would change existing conflicts."
      icon={FlaskConical}
      emptyTitle="Nothing to simulate yet"
      emptyText="Simulations need at least one completed analysis with verified provisions."
      withCta
    />
  );
}
