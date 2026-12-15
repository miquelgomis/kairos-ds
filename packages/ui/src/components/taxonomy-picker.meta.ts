import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Taxonomy picker",
  slug: "taxonomy-picker",
  kind: "core",
  group: "Editor",
  summary:
    "Tags and categories for a post: pick from a searchable list, create one by typing, nest categories, and mark the primary term.",
  use: [
    "Post tags (Ghost's primary tag) and categories (WordPress hierarchy)",
    "Labels on products, docs or tickets that people can extend",
  ],
  avoid: [
    "Free text without a shared list: use TagInput",
    "A fixed set of options: use Combobox multiple",
  ],
  parts: [
    {
      name: "TaxonomyPicker",
      slot: "taxonomy-picker",
      description: "role=group of chips plus the add trigger.",
    },
    {
      name: "(chip)",
      slot: "taxonomy-picker-chip",
      description:
        "A picked term with path, Primary marker, make-primary and remove buttons.",
    },
    {
      name: "(trigger)",
      slot: "taxonomy-picker-trigger",
      description: '"Add tag" button opening the search popover.',
    },
  ],
  variants: [],
  props: [
    {
      name: "terms",
      type: "TaxonomyTerm[]",
      description: "{ id, label, parentId?, count?, icon? }.",
    },
    {
      name: "value / defaultValue / onValueChange",
      type: "string[]",
      description: "Picked ids, in order.",
    },
    {
      name: "onCreate",
      type: "(label) => TaxonomyTerm | Promise<TaxonomyTerm>",
      description: 'Enables "Create tag …"; the new term is picked.',
    },
    {
      name: "primary",
      type: "boolean",
      default: "false",
      description: "First term is primary, others can be promoted.",
    },
    {
      name: "kind / kindPlural",
      type: "string",
      default: '"tag" / kind + "s"',
      description: "Copy.",
    },
    {
      name: "max",
      type: "number",
      description: "Most picks.",
    },
    {
      name: "name",
      type: "string",
      description: "Hidden inputs for native forms.",
    },
    { name: "labels", type: "Partial<TaxonomyPickerLabels>", description: "Every string, for translation: list name, add/search/create/empty copy, primary, remove, announcements, limit(max) with the number in the locale. Defaults from taxonomyPickerLabels(kind, kindPlural); defaultTaxonomyPickerLabels for tags." },
  ],
  states: ["data-primary", "data-disabled", "aria-checked"],
  tokens: [
    "card",
    "border",
    "input",
    "foreground",
    "muted-foreground",
    "primary",
    "primary-foreground",
    "accent",
    "popover",
    "radius-full",
    "radius-xl",
  ],
  motion: ["press", "hover", "enter-popover"],
  accessibility: {
    role: "group",
    keyboard: [
      {
        keys: "Enter / Space (trigger)",
        action: "Opens the search",
      },
      {
        keys: "Type",
        action: "Filters terms; shows Create when nothing matches exactly",
      },
      {
        keys: "ArrowDown / ArrowUp, Enter",
        action: "Moves and toggles a term",
      },
      {
        keys: "Backspace (trigger)",
        action: "Removes the last term",
      },
      {
        keys: "Escape",
        action: "Closes the search",
      },
    ],
    notes: [
      "Adds, removals, creations and primary changes are announced.",
      "Hierarchy shows as indentation, and as a path while searching.",
    ],
  },
  registryDependencies: ["utils", "announce", "icons", "command", "popover"],
  dependencies: ["cmdk", "lucide-react"],
  example:
    "<TaxonomyPicker\n  terms={tags}\n  value={picked}\n  onValueChange={setPicked}\n  onCreate={(label) => createTag(label)}\n  primary\n/>",
});
