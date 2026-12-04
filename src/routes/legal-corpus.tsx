import { createFileRoute } from "@tanstack/react-router";
import { Registry } from "@/components/corpus/Registry";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/legal-corpus")({
  head: () =>
    pageHead(
      "Verified Legal Source Registry",
      "Register official legislation, preserve exact statutory text and review evidence with local browser storage.",
    ),
  component: Registry,
});
