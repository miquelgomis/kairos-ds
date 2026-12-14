import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Spacer",
  slug: "spacer",
  kind: "core",
  group: "Layout",
  summary: "Empty space inside a flex container: flexible (pushes the next siblings to the far end) or fixed along the main axis, per breakpoint.",
  use: ["Pushing actions to the end of a header or toolbar", "A one-off larger gap in a Stack"],
  avoid: ["Regular spacing between all children: use the gap prop", "Vertical rhythm between page bands: use Section"],
  parts: [{ name: "Spacer", slot: "spacer", description: "The empty element. data-size is fixed or flexible." }],
  variants: [],
  props: [{ name: "size", type: "Responsive<Space>", description: "Fixed size along the main axis. Omit it to take all free space." }],
  states: ["data-size"],
  tokens: ["spacing"],
  motion: [],
  accessibility: { keyboard: [], notes: ["aria-hidden; it carries no content."] },
  registryDependencies: ["utils", "box"],
  dependencies: [],
  example: `<HStack>\n  <span>Cart</span>\n  <Spacer />\n  <span>€86.00</span>\n</HStack>`,
});
