import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Status region switcher",
  slug: "status-region-switcher",
  kind: "core",
  group: "Status",
  summary: "Switch between regional or product status pages; every option shows its own worst-state glyph so trouble is visible before switching. Pills when few, a select when many.",
  use: ["GitHub-style regional pages (EU, US, JP, AU)", "Per-product pages (API, Dashboard, Mobile)"],
  avoid: ["Tabs inside one page's content: use tabs", "Language: use language-switcher"],
  parts: [
    { name: "StatusRegionSwitcher", slot: "status-region-switcher", description: "A nav; data-variant tabs or select." },
  ],
  variants: [{ name: "variant", values: ["auto", "tabs", "select"], default: "auto", description: "auto: pills up to maxTabs, a select past it." }],
  props: [
    { name: "regions", type: "{ id, label, status, href?, icon? }[]", description: "Options. With href they are links (aria-current); without, buttons (aria-pressed)." },
    { name: "value / defaultValue / onValueChange", type: "string", description: "The current option." },
    { name: "maxTabs", type: "number", default: "5", description: "Most pills before switching to a select." },
    { name: "label", type: "string", default: "\"Status pages\"", description: "Accessible name of the nav." },
  ],
  states: ["data-variant", "data-status on options"],
  tokens: ["card", "border", "highlight", "highlight-foreground", "accent", "muted-foreground", "foreground", "ring"],
  motion: ["press"],
  accessibility: {
    role: "navigation",
    keyboard: [
      { keys: "Tab", action: "Moves between options (pills) or to the select" },
      { keys: "Enter / Space", action: "Switches" },
    ],
    notes: ["A non-operational option's glyph has the state as its accessible name."],
  },
  registryDependencies: ["utils", "status-page", "status-page-provider", "select", "status-legend"],
  dependencies: [],
  example: `<StatusRegionSwitcher regions={[{ id: "eu", label: "Europe", status: "degraded", href: "/eu" }, { id: "us", label: "US", status: "operational", href: "/us" }]} value="eu" />`,
});
