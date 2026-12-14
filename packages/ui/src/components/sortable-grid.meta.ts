import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "SortableGrid",
  slug: "sortable-grid",
  kind: "core",
  group: "Inputs",
  summary: "Cards or images in a wrapping grid, reordered by drag or keyboard (arrows by one, Up and Down by a row).",
  use: ["Ordering product photos, gallery images, dashboard tiles, mood boards"],
  avoid: ["A single column of rows: use ReorderList", "Uploading images with cover and alt text: use ImageUpload, built on this"],
  parts: [
    { name: "SortableGrid", slot: "sortable-grid", description: "Auto-fill grid; columns fit the width." },
    { name: "SortableGridItem", slot: "sortable-grid-item", description: "A tile with a fixed aspect ratio (or none)." },
    { name: "SortableGridHandle", slot: "drag-handle", description: "Covers the tile (press anywhere) with a visible corner grip, or a corner grip only." },
    { name: "SortableGridItemActions", slot: "sortable-grid-item-actions", description: "Corner actions above the handle." },
    { name: "SortableGridItemFooter", slot: "sortable-grid-item-footer", description: "Caption strip at the foot of a tile." },
  ],
  variants: [],
  props: [
    { name: "minItemWidth", type: "string", default: '"9rem"', description: "Smallest tile width." },
    { name: "SortableGridItem.ratio", type: "number | null", default: "1", description: "Tile aspect ratio; null lets content set the height." },
    { name: "SortableGridHandle.cover", type: "boolean", default: "true", description: "Whole-tile grab area, or corner grip only." },
  ],
  states: ["data-state on tiles: idle | lifted | placeholder | overlay"],
  tokens: ["card", "border", "popover", "muted-foreground", "rule", "primary", "ring"],
  motion: ["layout", "release", "hover"],
  accessibility: {
    role: "list",
    keyboard: [
      { keys: "Space / Enter", action: "Lift the focused tile; again to drop" },
      { keys: "Left / Right", action: "Move by one (mirrored in RTL)" },
      { keys: "Up / Down", action: "Move by a row (columns are measured from the layout)" },
      { keys: "Escape", action: "Cancel" },
    ],
    notes: ["The corner grip shows on hover and focus, and always on coarse pointers.", "useSortableGridPosition() gives a tile its 1-based position, e.g. to badge the cover."],
  },
  registryDependencies: ["utils", "icons", "sortable"],
  dependencies: [],
  example: `<SortableGrid items={photos} onReorder={setPhotos} aria-label="Photos">\n  {photos.map((p) => (\n    <SortableGridItem key={p.id} id={p.id} label={p.alt}>\n      <SortableGridHandle><img src={p.src} alt="" className="size-full object-cover" /></SortableGridHandle>\n    </SortableGridItem>\n  ))}\n</SortableGrid>`,
});
