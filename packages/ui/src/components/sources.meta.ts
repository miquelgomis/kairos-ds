import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Sources",
  slug: "sources",
  kind: "agent",
  group: "Conversation",
  summary: "The sources an answer used, collapsed under one line, numbered to match inline citations.",
  use: ["Below a researched answer, paired with Citation markers in the text"],
  avoid: ["A single inline reference: use Citation alone"],
  parts: [
    { name: "Sources", slot: "sources", description: "Collapsible root." },
    { name: "Sources (trigger)", slot: "sources-trigger", description: "\"Used 5 sources\" with up to three site marks." },
    { name: "Sources (content)", slot: "sources-content", description: "Numbered list." },
    { name: "Source", slot: "source", description: "One source: number, title link, domain, snippet." },
    { name: "SourceMark", slot: "source-mark", description: "The site's initial: a favicon without a remote request." },
  ],
  variants: [],
  props: [
    { name: "labels", type: "Partial<SourcesLabels>", description: "Every string, for translation: trigger(n, fmt) (the label prop still wins) and link(index, title, host), each source link's name. Passed to every Source; Source also takes labels. Defaults in defaultSourcesLabels." },
    { name: "sources", type: "{ href, title, source?, snippet? }[]", description: "In citation order." },
    { name: "label", type: "string", default: "\"Used N sources\"", description: "Trigger text." },
    { name: "idPrefix", type: "string", default: "\"source\"", description: "Items get ids like source-2 for in-page links." },
    { name: "open / defaultOpen / onOpenChange", type: "boolean", description: "Collapsible state." },
    { name: "sources[].icon", type: "ReactNode", description: "A favicon or logo you host (<img>), an SVG or a data-icon span. Without it the mark shows the site initial." },
  ],
  states: ["data-state=open|closed"],
  tokens: ["card", "border", "foreground", "muted-foreground", "primary", "ai", "ai-muted", "ai-border", "background", "ring", "font-mono", "text-caption"],
  motion: ["enter-content", "release", "hover"],
  accessibility: {
    role: "button + list",
    keyboard: [
      { keys: "Enter / Space", action: "Expands or collapses the list" },
      { keys: "Tab", action: "Moves through source links" },
    ],
    notes: [
      "Each link reads \"2. Title, domain (opens in a new tab)\".",
      "Initial marks are decorative; the domain is always written out.",
      "Each href goes through sanitizeUrl: a javascript:, data: or vbscript: URL shows the title without a link.",
    ],
  },
  registryDependencies: ["utils", "icons"],
  dependencies: ["radix-ui"],
  example: `<Sources sources={[{ href: "https://developer.mozilla.org/docs/Web/HTTP/Cookies", title: "Using HTTP cookies" }]} />`,
});
