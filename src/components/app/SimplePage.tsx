import type { LucideIcon } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { PageHeader } from "./PageHeader";
import { EmptyState } from "./EmptyState";

export function SimplePage(p: {
  title: string;
  description: string;
  icon: LucideIcon;
  emptyTitle: string;
  emptyText: string;
  withCta?: boolean;
}) {
  return (
    <>
      <PageHeader title={p.title} description={p.description} />
      <EmptyState
        icon={p.icon}
        title={p.emptyTitle}
        description={p.emptyText}
        action={
          p.withCta ? (
            <Button asChild>
              <Link to="/new-analysis">Start a new analysis</Link>
            </Button>
          ) : undefined
        }
      />
    </>
  );
}
