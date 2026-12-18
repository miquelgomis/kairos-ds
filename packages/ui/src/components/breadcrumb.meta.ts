import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Breadcrumb",
  slug: "breadcrumb",
  kind: "core",
  group: "Navigation",
  summary: "The path from the root to the current page, as links.",
  use: ["Deep hierarchies: workspace / project / run / step, category / product"],
  avoid: ["Flat sites one level deep", "Showing history (back): breadcrumbs show location, not the trail"],
  parts: [
    { name: "Breadcrumb", slot: "breadcrumb", description: "The nav landmark, labelled \"Breadcrumb\"." },
    { name: "BreadcrumbList", slot: "breadcrumb-list", description: "Ordered list." },
    { name: "BreadcrumbItem", slot: "breadcrumb-item", description: "One level." },
    { name: "BreadcrumbLink", slot: "breadcrumb-link", description: "Link to an ancestor; asChild for router links." },
    { name: "BreadcrumbPage", slot: "breadcrumb-page", description: "The current page, aria-current=page." },
    { name: "BreadcrumbSeparator", slot: "breadcrumb-separator", description: "Hidden from assistive tech. Defaults to a small chevron (flips in RTL); pass any glyph as children." },
    { name: "BreadcrumbEllipsis", slot: "breadcrumb-ellipsis", description: "Stands in for collapsed levels." },
  ],
  variants: [],
  props: [
    { name: "tone", type: '"default" | "inverse"', default: '"default"', description: "On Breadcrumb: inverse for a dark surface (bg-ink, a dark hero); links, page and separators switch to ink-foreground." },
    { name: "asChild", type: "boolean", description: "On BreadcrumbLink: render your router's link." },
    { name: "children", type: "ReactNode", default: '"/"', description: "On BreadcrumbSeparator: a custom separator glyph." },
    { name: "label", type: "string", default: '"More levels"', description: "On BreadcrumbEllipsis: its accessible text." },
  ],
  states: [],
  tokens: ["foreground", "muted-foreground", "ink-foreground", "primary", "ring", "text-body-sm"],
  motion: ["hover"],
  accessibility: {
    role: "navigation",
    keyboard: [{ keys: "Tab", action: "Moves through the links" }],
    notes: ["Separators are aria-hidden so screen readers hear only the path.", "Wrap BreadcrumbEllipsis in a DropdownMenuTrigger to reveal hidden levels."],
  },
  registryDependencies: ["utils", "slot", "icons"],
  dependencies: [],
  example: `<Breadcrumb>\n  <BreadcrumbList>\n    <BreadcrumbItem><BreadcrumbLink href="/acme">Acme</BreadcrumbLink></BreadcrumbItem>\n    <BreadcrumbSeparator />\n    <BreadcrumbItem><BreadcrumbLink href="/acme/runs">Runs</BreadcrumbLink></BreadcrumbItem>\n    <BreadcrumbSeparator />\n    <BreadcrumbItem><BreadcrumbPage>Run 1042</BreadcrumbPage></BreadcrumbItem>\n  </BreadcrumbList>\n</Breadcrumb>`,
});
