import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "FilterPanel",
  slug: "filter-panel",
  kind: "core",
  group: "Commerce",
  summary: "Faceted catalogue filters: collapsible groups of checkboxes with counts, a price range, removable active-filter chips and a bottom sheet for small screens.",
  use: ["Category and search result pages"],
  avoid: ["One or two filters: use ToggleGroup or Select above the grid", "Table filtering: use DataTable's toolbar"],
  parts: [
    { name: "FilterPanel", slot: "filter-panel", description: "Region holding the groups." },
    { name: "FilterGroup", slot: "filter-group", description: "Collapsible facet with a labelled option group and \"Show n more\"." },
    { name: "FilterOption", slot: "filter-option", description: "Checkbox, label, optional swatch and result count." },
    { name: "FilterPriceRange", slot: "filter-price-range", description: "Two-thumb Slider plus min and max inputs." },
    { name: "ActiveFilters", slot: "active-filters", description: "Removable chips and Clear all." },
    { name: "—", slot: "active-filter", description: "One chip." },
    { name: "FilterSheet", slot: "filter-sheet", description: "Bottom sheet with a trigger and \"Show n results\"." },
  ],
  variants: [],
  props: [
    { name: "FilterGroup.title / activeCount / limit / defaultOpen", type: "ReactNode / number / number / boolean", description: "Facet heading, selection count, fold after n options." },
    { name: "FilterOption.label / count / swatch", type: "ReactNode / number / string", description: "Option text, result count (0 disables), colour dot." },
    { name: "FilterPriceRange.min / max / value / onValueChange / onValueCommit", type: "number / [number, number]", description: "Price bounds and range." },
    { name: "ActiveFilters.filters / onRemove / onClearAll", type: "{ id, label, group? }[]", description: "Chips." },
    { name: "FilterSheet.activeCount / resultCount / onClearAll", type: "number", description: "Trigger badge and footer copy." },
  ],
  states: ["data-state=open|closed (group)", "data-empty (option)"],
  tokens: ["border", "foreground", "muted-foreground", "accent", "popover", "ring"],
  motion: ["layout", "press", "hover"],
  accessibility: {
    role: "region",
    keyboard: [
      { keys: "Enter / Space", action: "Toggle a group or a checkbox" },
      { keys: "Arrow keys", action: "Move the price thumbs (Slider)" },
      { keys: "Tab", action: "Chips, Clear all" },
    ],
    notes: [
      "Each group's options are a group labelled by its heading button.",
      "Counts are read as \"12 results\"; options with zero results are disabled unless checked.",
      "Removing a chip moves focus to the next chip so keyboard users keep their place.",
      "The sheet's close button states how many results the filters give.",
    ],
  },
  registryDependencies: ["utils", "icons", "button", "checkbox", "collapsible", "input", "price", "sheet", "slider"],
  dependencies: ["radix-ui"],
  example: `<FilterPanel>\n  <FilterGroup title="Material" activeCount={1} limit={5}>\n    <FilterOption label="Brass" count={12} checked onCheckedChange={toggle} />\n    <FilterOption label="Steel" count={8} />\n  </FilterGroup>\n  <FilterGroup title="Price"><FilterPriceRange min={0} max={400} currency="EUR" /></FilterGroup>\n</FilterPanel>`,
});
