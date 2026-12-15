import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Page header",
  slug: "page-header",
  kind: "core",
  group: "Layout",
  summary: "The top of a page in slots: breadcrumb, eyebrow, title, description, metadata, actions and tabs. Actions sit beside the title on wide screens and drop below it on phones.",
  use: ["Every app page: Orders, Run #42, Settings", "Detail pages with a breadcrumb, status metadata and actions", "Pages with section tabs under the title"],
  avoid: ["Marketing heroes: compose Section and Heading", "Card titles: use CardHeader"],
  parts: [
    { name: "PageHeader", slot: "page-header", description: "The <header> grid. Exposes data-size." },
    { name: "PageHeaderBreadcrumb", slot: "page-header-breadcrumb", description: "Slot for Breadcrumb or a back link." },
    { name: "PageHeaderContent", slot: "page-header-content", description: "Left column: eyebrow, title, description, meta." },
    { name: "PageHeaderEyebrow", slot: "page-header-eyebrow", description: "Machine-voice overline above the title." },
    { name: "PageHeaderTitle", slot: "page-header-title", description: "The h1 (asChild for another heading)." },
    { name: "PageHeaderDescription", slot: "page-header-description", description: "One or two lines of context." },
    { name: "PageHeaderMeta", slot: "page-header-meta", description: "Badges, owners, timestamps." },
    { name: "PageHeaderActions", slot: "page-header-actions", description: "Page buttons, one primary at most." },
    { name: "PageHeaderTabs", slot: "page-header-tabs", description: "Slot for Tabs or a nav; sits on the bottom rule when bordered." },
  ],
  variants: [{ name: "size", values: ["default", "large"], default: "default", description: "large uses heading-1 for the title." }],
  props: [
    { "name": "PageHeaderTitle.as", "type": "\"h1\" | \"h2\" | \"h3\" | \"h4\" | \"h5\" | \"h6\"", "default": "\"h1\"", "description": "Heading element. Default \"h1\"; \"h2\" for a section header under the page h1." },
    { name: "bordered", type: "boolean", default: "false", description: "Hairline under the header." },
  ],
  states: ["data-size"],
  tokens: ["foreground", "muted-foreground", "border"],
  motion: [],
  accessibility: {
    role: "banner (only when not inside main/article/section)",
    keyboard: [],
    notes: ["The title is the page's h1; there should be one per page.", "DOM order is breadcrumb, content, actions, tabs: the reading and tab order match the layout."],
  },
  registryDependencies: ["utils", "slot"],
  dependencies: [],
  example: `<PageHeader bordered>\n  <PageHeaderContent>\n    <PageHeaderEyebrow>Store · Orders</PageHeaderEyebrow>\n    <PageHeaderTitle>Orders</PageHeaderTitle>\n    <PageHeaderDescription>Everything placed in the last 30 days.</PageHeaderDescription>\n  </PageHeaderContent>\n  <PageHeaderActions>\n    <Button variant="outline">Export</Button>\n    <Button>Create order</Button>\n  </PageHeaderActions>\n</PageHeader>`,
});
