import { createFileRoute } from "@tanstack/react-router";
import { FilePlus2 } from "lucide-react";
import { SimplePage } from "@/components/app/SimplePage";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/new-analysis")({
  head: () => pageHead("New Analysis", "Describe a regulatory scenario across jurisdictions to prepare it for conflict analysis."),
  component: Page,
});

function Page() {
  return (
    <SimplePage title="New Analysis" description="Describe a regulatory scenario across jurisdictions to prepare it for conflict analysis." icon={FilePlus2}
      emptyTitle="Analysis engine not connected yet" emptyText="The analysis workflow will let you pick jurisdictions, upload source documents and describe your compliance scenario. It is part of the next build step." />
  );
}
