import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Center",
  slug: "center",
  kind: "core",
  group: "Layout",
  summary: "Centres its content horizontally, vertically or both, in its parent or in the viewport.",
  use: ["Empty states and loading notes inside a panel", "A sign-in card in the middle of the screen", "An icon in a square tile"],
  avoid: ["Centring a page column: use Container", "Centring running text: use Text align=\"center\""],
  parts: [{ name: "Center", slot: "center", description: "The grid that centres. Exposes data-axis." }],
  variants: [
    { name: "axis", values: ["both", "horizontal", "vertical"], default: "both" },
    { name: "minHeight", values: ["none", "full", "screen"], default: "none", description: "screen uses dvh, so mobile browser bars do not cut it." },
  ],
  props: [
    { name: "text", type: "boolean", default: "false", description: "Centre the text lines too." },
    { name: "inline", type: "boolean", default: "false", description: "inline-grid." },
    { name: "as / asChild", type: "React.ElementType / boolean", description: "Polymorphism." },
  ],
  states: ["data-axis"],
  tokens: [],
  motion: [],
  accessibility: { keyboard: [], notes: ["Presentational; no role."] },
  registryDependencies: ["utils", "slot"],
  dependencies: [],
  example: `<Center minHeight="screen" text>\n  <p>No orders yet.</p>\n</Center>`,
});
