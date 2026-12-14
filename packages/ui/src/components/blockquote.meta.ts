import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Blockquote",
  slug: "blockquote",
  kind: "core",
  group: "Typography",
  summary: "A quotation in the human voice (serif): ruled in running text or as a large pull quote, with an optional attribution in a figure.",
  use: ["Quotes in articles", "Customer testimonials (variant=\"pull\")", "Quoting what a person wrote to an agent"],
  avoid: ["Callouts and notes: use Alert", "Indenting text for layout"],
  parts: [
    { name: "Blockquote", slot: "blockquote", description: "The <blockquote>. Exposes data-variant." },
    { name: "(figure)", slot: "blockquote-figure", description: "Wraps quote and attribution when attribution is set." },
    { name: "(attribution)", slot: "blockquote-attribution", description: "The <figcaption>." },
  ],
  variants: [{ name: "variant", values: ["default", "pull"], default: "default" }],
  props: [
    { name: "attribution", type: "ReactNode", description: "Who and where; put work titles in <cite>." },
    { name: "cite", type: "string", description: "Source URL (native attribute)." },
  ],
  states: ["data-variant"],
  tokens: ["foreground", "muted-foreground", "rule", "font-serif", "text-statement", "text-body-lg"],
  motion: [],
  accessibility: { keyboard: [], notes: ["Attribution is outside the <blockquote>, in a <figcaption>, as the HTML spec recommends."] },
  registryDependencies: ["utils"],
  dependencies: [],
  example: `<Blockquote variant="pull" attribution={<>Marta Ruiz, <cite>Ceramics studio</cite></>}>\n  We stopped reading logs. We read decisions.\n</Blockquote>`,
});
