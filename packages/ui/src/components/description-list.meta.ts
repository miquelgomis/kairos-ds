import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "DescriptionList",
  slug: "description-list",
  kind: "core",
  group: "Data display",
  summary: "Key/value pairs: run metadata, order details, model settings.",
  use: ["Metadata panels and detail pages", "Summaries before a confirmation"],
  avoid: ["Rows with several columns: use Table", "Editable settings: use Field"],
  parts: [
    { name: "DescriptionList", slot: "description-list", description: "dl." },
    { name: "DescriptionItem", slot: "description-item", description: "A div wrapping one dt/dd pair." },
    { name: "DescriptionTerm", slot: "description-term", description: "dt, the key, in caption; accepts a leading icon from any source." },
    { name: "DescriptionDetails", slot: "description-details", description: "dd, the value." },
  ],
  variants: [{ name: "layout", values: ["inline", "stacked"], default: "inline", description: "inline: key and value side by side divided by 1px borders. stacked: key above value, in columns." }],
  props: [],
  states: ["data-layout"],
  tokens: ["border", "foreground", "muted-foreground", "text-caption"],
  motion: [],
  accessibility: {
    keyboard: [],
    notes: ["Native dl/dt/dd semantics: screen readers announce term and definition pairs."],
  },
  registryDependencies: ["utils"],
  dependencies: [],
  example: `<DescriptionList>\n  <DescriptionItem><DescriptionTerm>Model</DescriptionTerm><DescriptionDetails>claude-opus-5-5</DescriptionDetails></DescriptionItem>\n  <DescriptionItem><DescriptionTerm>Duration</DescriptionTerm><DescriptionDetails>1 min 04 s</DescriptionDetails></DescriptionItem>\n</DescriptionList>`,
});
