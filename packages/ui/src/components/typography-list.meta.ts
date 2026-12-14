import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Typography list",
  slug: "typography-list",
  kind: "core",
  group: "Typography",
  summary: "Content lists (bulleted, numbered, dashed or with icons) and description lists (stacked, inline or with a timetable leader) for specifications, glossaries and summaries.",
  use: ["Feature and benefit lists (variant=\"icon\" with checks)", "Steps in help content (decimal)", "Spec sheets and order summaries (description list, layout=\"leader\")"],
  avoid: ["Interactive, selectable lists: use List / Command", "Tabular data: use Table"],
  parts: [
    { name: "TypographyList", slot: "typography-list", description: "<ul> or <ol>. Exposes data-variant." },
    { name: "TypographyListItem", slot: "typography-list-item", description: "<li>, with an optional icon in the marker gutter." },
    { name: "TypographyDescriptionList", slot: "typography-description-list", description: "<dl>. Exposes data-layout." },
    { name: "TypographyDescriptionItem", slot: "typography-description-item", description: "<div> grouping one term with its details (needed for inline and leader)." },
    { name: "TypographyDescriptionTerm", slot: "typography-description-term", description: "<dt>." },
    { name: "TypographyDescriptionDetails", slot: "typography-description-details", description: "<dd>; tabular and right-aligned under leader." },
  ],
  variants: [
    { name: "variant", values: ["disc", "decimal", "dash", "icon", "none"], default: "disc" },
    { name: "spacing", values: ["sm", "md", "lg"], default: "md" },
    { name: "size", values: ["sm", "md", "lg"], default: "md" },
    { name: "layout (description list)", values: ["stacked", "inline", "leader"], default: "stacked" },
  ],
  props: [
    { name: "as", type: '"ul" | "ol"', description: "Override the list element." },
    { name: "TypographyListItem icon", type: "ReactNode", description: "A decorative glyph in the marker gutter." },
  ],
  states: ["data-variant", "data-layout"],
  tokens: ["foreground", "muted-foreground", "rule", "text-body", "text-body-sm", "text-body-lg"],
  motion: [],
  accessibility: {
    keyboard: [],
    notes: ["Icons in items are aria-hidden: the meaning must be in the text.", "list-style: none can drop list semantics in Safari; the icon variant keeps the <ul>, and you can add role=\"list\" if that matters to you."],
  },
  registryDependencies: ["utils"],
  dependencies: [],
  example: `<TypographyList variant="icon">\n  <TypographyListItem icon={<CheckIcon />}>Free returns for 30 days</TypographyListItem>\n  <TypographyListItem icon={<CheckIcon />}>Ships in 2 days</TypographyListItem>\n</TypographyList>\n\n<TypographyDescriptionList layout="leader">\n  <TypographyDescriptionItem>\n    <TypographyDescriptionTerm>Subtotal</TypographyDescriptionTerm>\n    <TypographyDescriptionDetails>€128.00</TypographyDescriptionDetails>\n  </TypographyDescriptionItem>\n</TypographyDescriptionList>`,
});
