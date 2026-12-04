import { createFileRoute } from "@tanstack/react-router";
import { AnalysisHistory } from "@/components/analysis/AnalysisHistory";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/analysis-history")({
  head: () =>
    pageHead(
      "Analysis History",
      "Reopen locally saved legal evidence comparisons, with live analyses separated from synthetic demos.",
    ),
  component: AnalysisHistory,
});
