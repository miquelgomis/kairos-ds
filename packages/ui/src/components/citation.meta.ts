import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Citation",
  slug: "citation",
  kind: "agent",
  group: "Conversation",
  summary: "An inline numbered source with a preview of the supporting passage.",
  use: ["Grounding generated claims in sources"],
  avoid: ["Decorative source lists with no link to the claim"],
  parts: [
    { name: "Citation", slot: "citation", description: "The inline link." },
    { name: "CitationPreview", slot: "citation-preview", description: "Hover/focus card with source, title and quote." },
  ],
  variants: [],
  props: [
    { name: "labels", type: "Partial<CitationLabels>", description: "Every string, for translation: link(index, title, host), the link's accessible name. Defaults in defaultCitationLabels." },
    { name: "index", type: "number", description: "Footnote number." },
    { name: "href", type: "string", description: "Source URL." },
    { name: "title", type: "string", description: "Source title." },
    { name: "source", type: "string", description: "Publisher; defaults to the host." },
    { name: "quote", type: "string", description: "Supporting passage." },
  ],
  states: ["data-state=open|closed (preview)"],
  tokens: ["ai", "ai-muted", "ai-border", "ai-foreground", "popover", "muted-foreground", "font-display", "z-popover"],
  motion: ["hover", "release", "enter-popover", "exit-popover"],
  accessibility: {
    role: "link",
    keyboard: [{ keys: "Enter", action: "Opens the source" }, { keys: "Focus", action: "Shows the preview" }],
    notes: [
      "The preview is supplementary: the link's accessible name already includes the title and host.",
      "href goes through sanitizeUrl: a javascript:, data: or vbscript: URL renders the marker without a link.",
    ],
  },
  registryDependencies: ["utils", "surface"],
  dependencies: ["radix-ui"],
  example: `<p>
  Sessions expire after 24 hours<Citation index={1} href="https://example.com/rfc" title="Session lifetime" quote="Tokens are valid for 24 hours." />.
</p>`,
});
