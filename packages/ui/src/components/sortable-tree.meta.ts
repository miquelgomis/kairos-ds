import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "SortableTree",
  slug: "sortable-tree",
  kind: "core",
  group: "Inputs",
  summary: "A nested list to reorder and re-nest: drag up and down to move, sideways to change level; or use the keyboard.",
  use: ["Navigation menus, page trees, outlines, nested categories"],
  avoid: ["Flat lists: use ReorderList", "Browsing a hierarchy without editing it: use a tree view or nested navigation"],
  parts: [
    { name: "SortableTree", slot: "sortable-tree", description: "Flat list of rows with aria-level; collapsed and dragged subtrees are hidden." },
    { name: "(row)", slot: "sortable-tree-item", description: "Grip, expand toggle, content; indented by level." },
    { name: "(toggle)", slot: "sortable-tree-toggle", description: "Expand / collapse button with aria-expanded." },
  ],
  variants: [],
  props: [
    { name: "items", type: "{ id, label, children? }[]", description: "Nested items." },
    { name: "onChange", type: "(items, detail: TreeMoveDetail) => void", description: "Once per drop with the new nested items." },
    { name: "renderItem", type: "(node, { depth, hasChildren, collapsed }) => ReactNode", description: "Row content." },
    { name: "maxDepth", type: "number", default: "4", description: "Deepest level, 0-based." },
    { name: "indent", type: "number", default: "24", description: "Pixels per level, and the sideways drag distance per level." },
    { name: "defaultCollapsed", type: "Id[]", description: "Collapsed at first." },
    { name: "labels", type: "Partial<SortableTreeLabels>", description: "Every spoken string and button name, for translation: instructions, place, lift / move / drop / cancel and pointer-drag announcements, grip and expand names; numbers arrive formatted in the locale. Defaults in defaultSortableTreeLabels." },
  ],
  states: ["data-state=idle|dragging|lifted", "data-depth on rows", "aria-level, aria-posinset, aria-setsize"],
  tokens: ["foreground", "raised", "muted-foreground", "accent", "rule", "primary", "card"],
  motion: ["layout", "release"],
  accessibility: {
    role: "list",
    keyboard: [
      { keys: "Space / Enter", action: "Lift the row from its grip; again to drop" },
      { keys: "Up / Down", action: "Move the lifted row (children travel with it)" },
      { keys: "Right", action: "Nest under the row above" },
      { keys: "Left", action: "Move out a level; if siblings follow, it steps out after the parent's last child" },
      { keys: "Home / End", action: "Move to the top or bottom" },
      { keys: "Escape", action: "Cancel" },
    ],
    notes: [
      "Each move announces the new parent, level and position: \"Pricing, under Products, level 2, position 1 of 3\".",
      "The drop slot is indented at the level the row will land on, so the nesting is visible while dragging.",
      "Left and Right are mirrored in RTL.",
      "maxDepth counts the moving item's children: Up and Down skip spots where its subtree would land deeper, and a drag there drops nothing.",
    ],
  },
  registryDependencies: ["utils", "icons", "announce", "drag-handle", "sortable"],
  dependencies: ["@dnd-kit/core", "@dnd-kit/sortable", "@dnd-kit/modifiers", "@dnd-kit/utilities"],
  example: `<SortableTree aria-label="Site navigation" items={menu} onChange={setMenu} maxDepth={2} />`,
});
