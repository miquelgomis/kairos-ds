import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Split view",
  slug: "split-view",
  kind: "core",
  group: "Layout",
  summary: "Master–detail: a list beside the selected item, side by side on wide screens and one pane at a time on narrow ones, with a back button and focus that follows.",
  use: ["Inboxes, support tickets, chat threads", "Runs or orders with a detail pane", "Settings with a category list"],
  avoid: ["A detail that should cover the page: use Sheet or a route", "User-resizable panes: use Resizable"],
  parts: [
    { name: "SplitView", slot: "split-view", description: "Root grid. data-state is list or detail." },
    { name: "SplitViewList", slot: "split-view-list", description: "The list pane (focus target when returning)." },
    { name: "SplitViewDetail", slot: "split-view-detail", description: "The detail pane (focus target when opening on narrow screens)." },
    { name: "SplitViewBack", slot: "split-view-back", description: "\"Back\" button, only below the breakpoint." },
  ],
  variants: [{ name: "breakpoint", values: ["md", "lg"], default: "md" }],
  props: [
    { name: "detailOpen / defaultDetailOpen / onDetailOpenChange", type: "boolean / boolean / (open) => void", description: "Which pane shows on narrow screens. Open it when an item is selected." },
    { name: "listWidth", type: "string", default: '"20rem"', description: "List width on wide screens." },
    { name: "asChild (panes)", type: "boolean", default: "false", description: "Render your own pane element." },
  ],
  states: ["data-state"],
  tokens: ["border", "accent", "muted-foreground", "ring"],
  motion: ["press", "hover"],
  accessibility: {
    keyboard: [{ keys: "Enter / Space on Back", action: "Closes the detail and returns focus to the item that opened it" }],
    notes: [
      "On narrow screens the pane that appears receives focus (tabIndex=-1), because the one the user was in has disappeared.",
      "Give each pane a heading or aria-label so the change is understandable.",
    ],
  },
  registryDependencies: ["utils", "slot", "icons"],
  dependencies: [],
  example: `const [open, setOpen] = useState(false);\n\n<SplitView detailOpen={open} onDetailOpenChange={setOpen}>\n  <SplitViewList aria-label="Tickets">\n    <button onClick={() => setOpen(true)}>Refund for #1042</button>\n  </SplitViewList>\n  <SplitViewDetail aria-label="Ticket">\n    <SplitViewBack />\n    <h2>Refund for #1042</h2>\n  </SplitViewDetail>\n</SplitView>`,
});
