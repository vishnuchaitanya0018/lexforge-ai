import { createFileRoute } from "@tanstack/react-router";
import { AmendmentSimulator } from "@/components/amendment/AmendmentSimulator";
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
  return <AmendmentSimulator />;
}
