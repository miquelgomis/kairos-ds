import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "ReorderList",
  slug: "sortable-list",
  kind: "core",
  group: "Inputs",
  summary: "A styled list to reorder by drag or keyboard: grip, optional position number, content and actions per row.",
  use: ["Reordering an agent's plan, prompt steps, priorities, playlist or menu entries", "Any vertical list where order is the point"],
  avoid: ["Tiles and images: use SortableGrid", "Nesting: use SortableTree", "Moving between lists: use Kanban or TransferList"],
  parts: [
    { name: "ReorderList", slot: "reorder-list", description: "The list; wraps SortableList with the vertical strategy." },
    { name: "ReorderItem", slot: "reorder-item", description: "A row with its grip and optional index." },
    { name: "ReorderItemContent", slot: "reorder-item-content", description: "Title and description column." },
    { name: "ReorderItemTitle", slot: "reorder-item-title", description: "Main text." },
    { name: "ReorderItemDescription", slot: "reorder-item-description", description: "Secondary text." },
    { name: "ReorderItemActions", slot: "reorder-item-actions", description: "Buttons at the end of the row." },
    { name: "ReorderItemMoveButtons", slot: "reorder-item-move", description: "Move up / Move down buttons: a tap alternative to dragging." },
  ],
  variants: [{ name: "variant", values: ["rows", "cards"], default: "rows", description: "Joined rows in one frame, or separate cards." }],
  props: [
    { name: "items / onReorder", type: "see SortableList", description: "Order in, order out; persist when detail.phase is \"drop\"." },
    { name: "numbered", type: "boolean", default: "false", description: "Shows each row's position (1, 2…), updated live while moving." },
    { name: "ReorderItem.handle", type: "boolean", default: "true", description: "Render the grip; turn off to place a SortableHandle yourself." },
    { name: "labels", type: "Partial<SortableLabels>", description: "Every spoken string, the grip name and the Move up / Move down names, for translation (passed to SortableList). Defaults in defaultSortableLabels." },
  ],
  states: ["data-state on rows: idle | lifted | placeholder | overlay", "data-variant"],
  tokens: ["card", "border", "muted-foreground", "foreground", "accent", "rule", "primary"],
  motion: ["layout", "release"],
  accessibility: {
    role: "list",
    keyboard: [
      { keys: "Space / Enter", action: "Lift the row from its grip; again to drop" },
      { keys: "Up / Down", action: "Move the lifted row" },
      { keys: "Home / End", action: "Move to the top or bottom" },
      { keys: "Escape", action: "Cancel and restore the order" },
    ],
    notes: ["Grips are named \"Reorder <label>\".", "Positions are announced on every step.", "ReorderItemMoveButtons give touch screen-reader users a way to reorder without dragging."],
  },
  registryDependencies: ["utils", "icons", "sortable"],
  dependencies: ["class-variance-authority"],
  example: `<ReorderList items={steps} onReorder={setSteps} numbered aria-label="Plan">\n  {steps.map((s) => (\n    <ReorderItem key={s.id} id={s.id} label={s.title}>\n      <ReorderItemContent><ReorderItemTitle>{s.title}</ReorderItemTitle></ReorderItemContent>\n      <ReorderItemActions><ReorderItemMoveButtons /></ReorderItemActions>\n    </ReorderItem>\n  ))}\n</ReorderList>`,
});
