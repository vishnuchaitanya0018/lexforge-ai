import { createFileRoute } from "@tanstack/react-router";
import { History } from "lucide-react";
import { SimplePage } from "@/components/app/SimplePage";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/analysis-history")({
  head: () => pageHead("Analysis History", "Every analysis you have run, with its jurisdictions and status."),
  component: Page,
});

function Page() {
  return (
    <SimplePage title="Analysis History" description="Every analysis you have run, with its jurisdictions and status." icon={History}
      emptyTitle="No analyses yet" emptyText="Your completed and in-progress analyses will be listed here." withCta />
  );
}
