import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Sticky sidebar layout",
  slug: "sticky-sidebar-layout",
  kind: "core",
  group: "Layout",
  summary: "A main column with a sticky aside (table of contents, filters, an order summary) that sticks under the site header, scrolls on its own when it is tall, and moves above, below or into a sheet on narrow widths.",
  use: [
    "An article or docs page with its table of contents",
    "Search results or a catalogue with filters on the side",
    "Checkout or a booking page with the summary and the pay button in view",
    "A settings page with the section list beside the form",
  ],
  avoid: [
    "The application frame (sidebar nav, header, inspector): use AppShell",
    "Two resizable panes the person drags: use Resizable or SplitView",
    "A single pinned bar: use Sticky",
  ],
  parts: [
    { name: "StickySidebarLayout", slot: "sticky-sidebar-layout", description: "The two-column grid. Lays out on its own width (a container)." },
    { name: "StickySidebarLayoutMain", slot: "sticky-sidebar-layout-main", description: "The content column; as=\"main\" or as=\"article\" for its landmark." },
    { name: "StickySidebarLayoutAside", slot: "sticky-sidebar-layout-aside", description: "The sticky column, a complementary landmark named by label." },
    { name: "(bar)", slot: "sticky-sidebar-layout-bar", description: "With collapse=\"sheet\": the sticky trigger shown on narrow widths." },
  ],
  variants: [
    { name: "side", values: ["left", "right"], default: "right" },
    { name: "collapse", values: ["above", "below", "sheet"], default: "below", description: "Where the aside goes on narrow widths." },
    { name: "breakpoint", values: ["sm", "md", "lg"], default: "lg", description: "Container width (36rem / 48rem / 64rem) from which the columns sit side by side." },
    { name: "offset", values: ["header", "none"], default: "header", description: "Stick under --kairos-header-height." },
  ],
  props: [
    { name: "asideSpan", type: "2 | 3 | 4 | 5 | 6", default: "4", description: "Aside width in twelfths of the row." },
    { name: "asideWidth", type: "string", description: "A fixed aside width (\"18rem\") instead of a span." },
    { name: "gap", type: "Space", default: "10", description: "Space between the columns." },
    { name: "top", type: "Space", default: "6", description: "Distance from the top (under the header) while the aside sticks." },
    { name: "label", type: "string", default: '"Details"', description: "Names the aside landmark, the sheet and its trigger." },
    { name: "StickySidebarLayoutAside triggerLabel / triggerIcon", type: "ReactNode", description: "Text and icon (any set) of the narrow-width sheet trigger." },
    { name: "StickySidebarLayoutAside sheetSide", type: '"left" | "right" | "bottom"', default: '"bottom"', description: "Edge the sheet enters from." },
  ],
  states: ["data-side", "data-collapse", "data-breakpoint"],
  tokens: ["spacing", "--kairos-header-height", "secondary", "shadow-sm", "z-sticky"],
  motion: ["enter-overlay (the sheet)"],
  accessibility: {
    role: "complementary (the aside), named by label",
    keyboard: [
      { keys: "Tab", action: "Moves through main, then the aside, in source order" },
      { keys: "Enter / Space", action: "On the narrow-width trigger: opens the sheet" },
      { keys: "Escape", action: "Closes the sheet and returns focus to the trigger" },
    ],
    notes: [
      "Columns are placed with grid lines, never by reordering the DOM: write the aside where it belongs in reading order (before main for a summary people read first, after it otherwise).",
      "A tall aside scrolls inside itself while it sticks (max-height is the visible height under the header), so nothing is ever out of reach.",
      "In sheet mode the aside content renders in one place at a time: in the sheet while it is open, in the column otherwise, so ids and labels are never duplicated (uncontrolled state inside remounts when it moves; keep filter state in the parent).",
    ],
  },
  registryDependencies: ["utils", "box", "button", "sheet"],
  dependencies: [],
  example: `<StickySidebarLayout side="right" asideSpan={4} collapse="above" label="Order summary">\n  <StickySidebarLayoutMain as="main">\n    <CheckoutForm />\n  </StickySidebarLayoutMain>\n  <StickySidebarLayoutAside>\n    <OrderSummary />\n  </StickySidebarLayoutAside>\n</StickySidebarLayout>`,
});
