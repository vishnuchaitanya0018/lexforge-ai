import { createFileRoute, Link } from "@tanstack/react-router";
import {
  BarChart3,
  AlertTriangle,
  ShieldCheck,
  FileSearch,
  Scale,
  FilePlus2,
  Library,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/app/StatCard";
import { PageHeader } from "@/components/app/PageHeader";
import { EmptyState } from "@/components/app/EmptyState";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Overview",
      "Detect and resolve regulatory conflicts across jurisdictions with LexForge AI.",
    ),
  component: Overview,
});

const stats = [
  { label: "Total Analyses", value: 0, hint: "Analyses run in this workspace", icon: BarChart3 },
  {
    label: "Detected Conflicts",
    value: 0,
    hint: "Cross-jurisdiction clashes found",
    icon: AlertTriangle,
  },
  {
    label: "Verified Legal Provisions",
    value: 0,
    hint: "Provisions confirmed from sources",
    icon: ShieldCheck,
  },
  { label: "Pending Evidence", value: 0, hint: "Claims awaiting a source", icon: FileSearch },
];

function Overview() {
  return (
    <>
      <section className="mb-8 rounded-lg border border-border bg-card p-6 sm:p-8">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary">
          <Scale className="size-4" /> Welcome to LexForge AI
        </div>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
          Cross-Jurisdictional Regulatory Conflict Resolver
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Organisations operating in several countries face rules that overlap or contradict each
          other. LexForge AI helps you compare obligations across jurisdictions, flag where they
          conflict, and explore compliance designs and amendments that resolve them — grounded only
          in legal sources you have verified.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild>
            <Link to="/new-analysis">
              <FilePlus2 /> New Analysis
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/legal-corpus">
              <Library /> Legal Corpus
            </Link>
          </Button>
        </div>
      </section>

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <StatCard key={s.label} {...s} />
        ))}
      </div>

      <PageHeader title="Recent analyses" description="Your latest work will appear here." />
      <EmptyState
        icon={BarChart3}
        title="No analyses yet"
        description="Start by adding legal sources to your corpus, then run your first cross-jurisdiction analysis."
        action={
          <Button asChild>
            <Link to="/new-analysis">Start a new analysis</Link>
          </Button>
        }
      />
    </>
  );
}
