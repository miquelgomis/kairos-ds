import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "DragHandle",
  slug: "drag-handle",
  kind: "core",
  group: "Inputs",
  summary: "The grip a person grabs to move something: a real button, so it is focusable and carries the keyboard alternative to dragging.",
  use: ["The visible grip of a sortable row, card or column", "Custom drag interactions that need a consistent, accessible grip"],
  avoid: ["Wiring drag yourself in a list: use SortableHandle inside SortableList, which adds the keyboard model", "Resizing panels: use Resizable"],
  parts: [{ name: "DragHandle", slot: "drag-handle", description: "A button with a grip glyph (or your own content with asChild)." }],
  variants: [
    { name: "size", values: ["sm", "md", "lg"], default: "md" },
    { name: "orientation", values: ["vertical", "horizontal"], default: "vertical", description: "Turns the grip for rows that move sideways." },
  ],
  props: [
    { name: "label", type: "string", default: '"Drag to reorder"', description: "Accessible name; say what moves." },
    { name: "asChild", type: "boolean", default: "false", description: "Make the child element the handle (a card, an image)." },
  ],
  states: ["data-state=idle|lifted", "aria-pressed", "data-orientation"],
  tokens: ["muted-foreground", "foreground", "accent", "ring"],
  motion: ["hover", "press", "release"],
  accessibility: {
    role: "button",
    keyboard: [{ keys: "Tab", action: "Focuses the handle" }],
    notes: [
      "Touch: lifting needs a short press, so swipes keep scrolling; the long-press callout and text selection are disabled.",
      "The keyboard model (Space to lift, arrows, Space to drop, Escape) comes from the component that owns the handle.",
      "asChild on an element that is not interactive (a div, an img) makes it a button: role=\"button\", tabIndex 0, Enter and Space activate. Links, buttons and fields keep their own semantics.",
    ],
  },
  registryDependencies: ["utils", "icons", "slot"],
  dependencies: ["class-variance-authority"],
  example: `<DragHandle label="Reorder Write the migration" />`,
});
