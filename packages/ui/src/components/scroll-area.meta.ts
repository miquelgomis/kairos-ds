import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "ScrollArea",
  slug: "scroll-area",
  kind: "core",
  group: "Layout",
  summary: "A scroll container with thin, quiet scrollbars over native scrolling; the viewport is keyboard-focusable while it overflows.",
  use: ["Fixed-height panels: logs, transcripts, sidebars, long menus", "Horizontal strips of chips or thumbnails (orientation=\"horizontal\")"],
  avoid: ["The page itself: let the document scroll", "Tables: DataTable has its own maxHeight and sticky header"],
  parts: [
    { name: "ScrollArea", slot: "scroll-area", description: "Root; give it a height." },
    { name: "(viewport)", slot: "scroll-area-viewport", description: "The scrolling element; a focusable, named region (role=region, tabIndex 0, data-overflowing) only while its content overflows." },
    { name: "ScrollBar", slot: "scroll-area-scrollbar", description: "A scrollbar; rendered for you by orientation." },
    { name: "(thumb)", slot: "scroll-area-thumb", description: "The draggable thumb." },
  ],
  variants: [{ name: "orientation", values: ["vertical", "horizontal", "both"], default: "vertical" }],
  props: [
    { name: "type", type: "\"auto\" | \"always\" | \"scroll\" | \"hover\"", default: "\"hover\"", description: "When scrollbars show (Radix)." },
    { name: "viewportProps", type: "ComponentProps<Viewport>", description: "Props for the viewport, e.g. a ref or aria-label." },
  ],
  states: ["data-state=visible|hidden (scrollbar)", "data-orientation"],
  tokens: ["border", "muted-foreground", "ring"],
  motion: ["hover"],
  accessibility: {
    keyboard: [
      { keys: "Tab", action: "Focuses the viewport while its content overflows (no tab stop when everything fits)" },
      { keys: "Arrow keys / Page Up / Page Down / Home / End", action: "Scrolls the viewport natively" },
    ],
    notes: ["Name the viewport (viewportProps aria-label) when its content has no heading; otherwise the region takes the content's caption or aria-label, else \"Scrollable content\".", "Scrolling stays native, so wheel, touch and assistive tech work as usual."],
  },
  registryDependencies: ["utils"],
  dependencies: ["radix-ui"],
  example: `<ScrollArea className="h-64 rounded-xl border">\n  <pre className="p-3 font-mono text-code">{log}</pre>\n</ScrollArea>`,
});
