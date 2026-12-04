import {
  LayoutDashboard,
  FilePlus2,
  Library,
  Grid3x3,
  Network,
  FlaskConical,
  History,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  title: string;
  url:
    | "/"
    | "/new-analysis"
    | "/legal-corpus"
    | "/conflict-matrix"
    | "/architecture-solutions"
    | "/amendment-simulator"
    | "/analysis-history";
  icon: LucideIcon;
};

export const navItems: NavItem[] = [
  { title: "Overview", url: "/", icon: LayoutDashboard },
  { title: "New Analysis", url: "/new-analysis", icon: FilePlus2 },
  { title: "Legal Corpus", url: "/legal-corpus", icon: Library },
  { title: "Conflict Matrix", url: "/conflict-matrix", icon: Grid3x3 },
  { title: "Architecture Solutions", url: "/architecture-solutions", icon: Network },
  { title: "Amendment Simulator", url: "/amendment-simulator", icon: FlaskConical },
  { title: "Analysis History", url: "/analysis-history", icon: History },
];
