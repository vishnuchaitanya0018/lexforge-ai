import { createFileRoute } from "@tanstack/react-router";
import { AnalysisForm } from "@/components/analysis/AnalysisForm";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/new-analysis")({
  head: () =>
    pageHead(
      "New Analysis",
      "Compare verified source provisions for your cross-jurisdictional product scenario, with isolated synthetic demos.",
    ),
  component: AnalysisForm,
});
