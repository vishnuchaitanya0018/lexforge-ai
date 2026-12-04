import { useCallback, useEffect, useState } from "react";
import { listAnalyses } from "@/lib/analysis/storage";
import type { Analysis } from "@/lib/analysis/model";

export function useAnalysisHistory() {
  const [analyses, setAnalyses] = useState<Analysis[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const reload = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setAnalyses(await listAnalyses());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Cannot read history.");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void reload();
  }, [reload]);
  return { analyses, loading, error, reload };
}
