import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Section",
  slug: "section",
  kind: "core",
  group: "Layout",
  summary: "A band of a page with consistent vertical rhythm, an optional tone and rule, and a contained measure, so marketing pages and long settings pages breathe the same way.",
  use: ["Landing page bands: hero, features, pricing, FAQ", "Tinted bands that run edge to edge while content keeps the page width", "Separating long pages into labelled regions"],
  avoid: ["Grouping a few fields: use Stack or Fieldset", "A bounded object: use Card"],
  parts: [
    { name: "Section", slot: "section", description: "The band (a <section>). Exposes data-spacing and data-tone." },
    { name: "(container)", slot: "section-container", description: "The Container that holds the content, unless container={false}." },
  ],
  variants: [
    { name: "spacing", values: ["none", "sm", "md", "lg", "xl"], default: "lg", description: "Block padding; each step grows at md (lg: 64 → 96px)." },
    { name: "tone", values: ["default", "muted", "card", "ink"], default: "default", description: "ink is a dark band that carries data-theme=dark." },
    { name: "rule", values: ["none", "top", "bottom", "both"], default: "none", description: "Hairlines between bands instead of tones." },
  ],
  props: [
    { name: "container", type: 'ContainerSize | false', default: '"xl"', description: "Size of the inner Container; false for full-bleed content." },
    { name: "gutter", type: '"none" | "sm" | "md" | "lg"', default: '"md"', description: "Container gutter." },
    { name: "as / asChild", type: "React.ElementType / boolean", default: '"section"', description: "Polymorphism (asChild skips the container)." },
  ],
  states: ["data-spacing", "data-tone"],
  tokens: ["muted", "card", "card-foreground", "border", "spacing"],
  motion: [],
  accessibility: {
    keyboard: [],
    notes: ["A <section> is a region landmark only when named: pass aria-labelledby pointing at its heading."],
  },
  registryDependencies: ["utils", "slot", "container"],
  dependencies: ["class-variance-authority"],
  example: `<Section aria-labelledby="pricing" tone="muted" spacing="xl">\n  <h2 id="pricing">Pricing</h2>\n</Section>`,
});
