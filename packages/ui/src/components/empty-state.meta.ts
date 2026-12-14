import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "EmptyState",
  slug: "empty-state",
  kind: "core",
  group: "Feedback",
  summary: "What a person sees where content will be: why it is empty and the one next step, with a display-face title.",
  use: ["First run (\"No runs yet\")", "No results after a search or filter", "Cleared inboxes"],
  avoid: ["Errors: use Alert with what went wrong", "Loading: use Skeleton or Progress", "Mascots and illustrations of robots"],
  parts: [
    { name: "EmptyState", slot: "empty-state", description: "Root." },
    { name: "EmptyStateMedia", slot: "empty-state-media", description: "A quiet icon tile; decorative." },
    { name: "EmptyStateHeader", slot: "empty-state-header", description: "Groups title and description." },
    { name: "EmptyStateTitle", slot: "empty-state-title", description: "Serif statement; h3 by default, asChild for another level." },
    { name: "EmptyStateDescription", slot: "empty-state-description", description: "Why it is empty." },
    { name: "EmptyStateActions", slot: "empty-state-actions", description: "One primary next step, optionally a secondary." },
  ],
  variants: [{ name: "variant", values: ["framed", "plain"], default: "framed", description: "framed draws a 2px dashed border; plain sits in an existing surface." }],
  props: [{ name: "asChild", type: "boolean", default: "false", description: "EmptyStateTitle: render your own heading element." }],
  states: ["data-variant"],
  tokens: ["border", "raised", "muted-foreground", "foreground", "font-display", "text-heading-3"],
  motion: ["snap-in (media)"],
  accessibility: {
    keyboard: [{ keys: "Tab", action: "Moves to the actions" }],
    notes: ["Pick the heading level that fits the page outline (asChild).", "The media is aria-hidden; the title carries the meaning."],
  },
  registryDependencies: ["utils", "slot"],
  dependencies: [],
  example: `<EmptyState>\n  <EmptyStateHeader>\n    <EmptyStateTitle>No runs yet.</EmptyStateTitle>\n    <EmptyStateDescription>Runs appear here once an agent starts working on this repository.</EmptyStateDescription>\n  </EmptyStateHeader>\n  <EmptyStateActions><Button>Start a run</Button></EmptyStateActions>\n</EmptyState>`,
});
