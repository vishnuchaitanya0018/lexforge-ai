import { createFileRoute } from "@tanstack/react-router";
import { Library } from "lucide-react";
import { SimplePage } from "@/components/app/SimplePage";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/legal-corpus")({
  head: () => pageHead("Legal Corpus", "Statutes, regulations and guidance documents you add as verified sources."),
  component: Page,
});

function Page() {
  return (
    <SimplePage title="Legal Corpus" description="Statutes, regulations and guidance documents you add as verified sources." icon={Library}
      emptyTitle="No legal sources added" emptyText="Add official statutory texts and regulations here. LexForge only cites provisions that exist in this corpus." />
  );
}
