import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "LogoCloud",
  slug: "logo-cloud",
  kind: "core",
  group: "Marketing",
  summary: "A quiet, static row or grid of customer and partner marks in monochrome.",
  use: ["Social proof under a hero", "Partners, integrations or press mentions"],
  avoid: ["Infinite marquees: nothing moves for ever", "Logos without permission"],
  parts: [
    { name: "LogoCloud", slot: "logo-cloud", description: "Section and size container." },
    { name: "LogoCloudTitle", slot: "logo-cloud-title", description: "Overline heading: \"Trusted by teams at\"." },
    { name: "LogoCloudList", slot: "logo-cloud-list", description: "The list; row or grid." },
    { name: "LogoCloudItem", slot: "logo-cloud-item", description: "One mark; optionally a link to the customer story." },
  ],
  variants: [{ name: "layout", values: ["row", "grid"], default: "row" }],
  props: [
    { name: "LogoCloudItem.href", type: "string", description: "Link to a case study; restores the logo's colour on hover." },
    { name: "LogoCloudItem.asChild", type: "boolean", description: "Render your own link element." },
  ],
  states: ["data-layout"],
  tokens: ["background", "border", "muted-foreground", "ring", "font-mono", "text-overline"],
  motion: ["hover"],
  accessibility: {
    role: "region with a list",
    keyboard: [{ keys: "Tab", action: "Reaches logos that link" }],
    notes: ["Each image needs alt naming the company.", "Monochrome by default so no brand outshouts the page."],
  },
  registryDependencies: ["utils", "slot"],
  dependencies: [],
  example: `<LogoCloud>\n  <LogoCloudTitle>Trusted by teams at</LogoCloudTitle>\n  <LogoCloudList>\n    <LogoCloudItem><img src="/northwind.svg" alt="Northwind" /></LogoCloudItem>\n  </LogoCloudList>\n</LogoCloud>`,
});
