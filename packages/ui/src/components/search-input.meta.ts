import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "SearchInput",
  slug: "search-input",
  kind: "core",
  group: "Inputs",
  summary: "A search field with a leading glyph, a clear button, an optional ⌘K shortcut and a quiet loading line.",
  use: ["Filtering a list or table", "Site or app search", "Searching runs, traces, documents"],
  avoid: ["A command palette with actions: use a command menu", "Picking a value from a list: use Combobox"],
  parts: [
    { name: "SearchInput", slot: "search-input", description: "The group (role search)." },
    { name: "(internal)", slot: "search-input-clear", description: "Clear button, shown when there is text." },
    { name: "(internal)", slot: "search-input-shortcut", description: "The ⌘K / Ctrl K hint, shown when empty." },
    { name: "(internal)", slot: "search-input-progress", description: "The loading bar." },
  ],
  variants: [{ name: "size", values: ["sm", "md", "lg"], default: "md" }],
  props: [
    { name: "icon", type: "ReactNode | null", default: "search glyph", description: "Replace the leading glyph (any source: svg, icon font in a data-icon span, img); null hides it." },
    { name: "value / defaultValue", type: "string", description: "The query." },
    { name: "onValueChange", type: "(value: string) => void", description: "On every keystroke; debounce in your handler if needed." },
    { name: "onSearch", type: "(value: string) => void", description: "On Enter." },
    { name: "shortcut", type: "string", description: "Key focusing the field with ⌘ / Ctrl from anywhere, e.g. \"k\"." },
    { name: "loading", type: "boolean", default: "false", description: "Sets aria-busy and shows the loading line." },
    { name: "groupClassName", type: "string", description: "Class for the group; className goes to the input." },
    { name: "labels", type: "Partial<SearchInputLabels>", description: "Every string, for translation: placeholder, clear button, Ctrl hint (placeholder and clearLabel win). Defaults in defaultSearchInputLabels." },
  ],
  states: ["data-state (empty | filled | loading)", "aria-busy"],
  tokens: ["input", "card", "ring", "foreground", "muted-foreground", "accent", "shadow-xs", "radius-lg", "radius-full"],
  motion: ["hover", "loading (animate-progress, off with reduced motion)"],
  accessibility: {
    role: "search + searchbox",
    keyboard: [
      { keys: "⌘K / Ctrl+K (when shortcut is set)", action: "Focus the field from anywhere" },
      { keys: "Enter", action: "Run onSearch" },
      { keys: "Escape", action: "Clear the text; a second Escape leaves the field" },
    ],
    notes: [
      "aria-keyshortcuts exposes the shortcut; the visual hint is aria-hidden.",
      "Announce result counts from your list (\"12 runs\") with announce(); the field does not guess them.",
    ],
  },
  registryDependencies: ["utils", "icons", "input-group", "kbd"],
  dependencies: [],
  example: `<SearchInput placeholder="Search runs" shortcut="k" onValueChange={setQuery} loading={isFetching} aria-label="Search runs" />`,
});
