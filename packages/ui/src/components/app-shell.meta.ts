import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "App shell",
  slug: "app-shell",
  kind: "core",
  group: "Layout",
  summary: "The scaffold of an application on one CSS grid: skip link, sticky header, sticky sidebar, main, aside and footer. It places regions; your Sidebar, navigation and content go inside.",
  use: ["SaaS dashboards and admin panels", "Agent consoles with an activity aside", "Docs and stores with a full-width header"],
  avoid: ["Marketing pages: compose Container and Section", "A two-pane list and detail inside a page: use SplitView"],
  parts: [
    { name: "AppShell", slot: "app-shell", description: "The grid. Exposes data-header and data-breakpoint." },
    { name: "AppShellSkipLink", slot: "app-shell-skip-link", description: "\"Skip to content\", visible on focus." },
    { name: "AppShellHeader", slot: "app-shell-header", description: "Sticky <header> bar." },
    { name: "AppShellSidebar", slot: "app-shell-sidebar", description: "Sidebar region: hidden below the breakpoint, sticky and scrollable above. asChild to pass a Sidebar." },
    { name: "AppShellMain", slot: "app-shell-main", description: "<main id=\"main\" tabIndex=-1>: the skip link target." },
    { name: "AppShellAside", slot: "app-shell-aside", description: "Right column from showFrom up." },
    { name: "AppShellFooter", slot: "app-shell-footer", description: "Footer under main." },
  ],
  variants: [
    { name: "header", values: ["full", "inset"], default: "full", description: "full: header spans the top. inset: sidebar runs full height, header sits over main." },
    { name: "breakpoint", values: ["md", "lg"], default: "md", description: "Where the sidebar appears." },
  ],
  props: [
    { "name": "AppShellMain.as", "type": "\"main\" | \"div\"", "default": "\"main\"", "description": "The main landmark by default; \"div\" when the shell is nested in another page's main (previews)." },
    { name: "sidebarWidth", type: "string", default: '"16rem"', description: "--app-shell-sidebar-width." },
    { name: "asideWidth", type: "string", default: '"20rem"', description: "--app-shell-aside-width." },
    { name: "headerHeight", type: "string", default: '"3.5rem"', description: "--app-shell-header-height; the sticky sidebar sits under it." },
    { name: "height", type: "string", default: '"100dvh"', description: "--app-shell-height: what the shell fills and its sticky regions measure against. A fixed height (with overflow-y-auto) embeds a shell in a panel or preview." },
    { name: "AppShellAside showFrom", type: '"md" | "lg" | "xl" | "2xl"', default: '"lg"', description: "Breakpoint from which the aside shows (at or above the shell's)." },
    { name: "asChild (regions)", type: "boolean", default: "false", description: "Merge placement onto your own element." },
  ],
  states: ["data-header", "data-breakpoint", "data-show-from"],
  tokens: ["background", "foreground", "sidebar", "sidebar-foreground", "sidebar-border", "border", "popover", "ring", "z-header", "z-tooltip"],
  motion: [],
  accessibility: {
    keyboard: [{ keys: "Tab (first)", action: "Reveals the skip link; Enter moves focus to main" }],
    notes: [
      "Landmarks: header (banner), main, aside (complementary), footer (contentinfo). Label the nav inside the sidebar.",
      "Below the breakpoint the sidebar is hidden: put a menu button in the header that opens your Sidebar in a Sheet.",
    ],
  },
  registryDependencies: ["utils", "slot"],
  dependencies: [],
  example: `<AppShell header="inset">\n  <AppShellSkipLink />\n  <AppShellSidebar>\n    <nav aria-label="Primary">…</nav>\n  </AppShellSidebar>\n  <AppShellHeader>Orders</AppShellHeader>\n  <AppShellMain>…</AppShellMain>\n</AppShell>`,
});
