import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Tag",
  slug: "tag",
  kind: "core",
  group: "Data display",
  summary: "An interactive chip: removable (people, emails, filters in use), selectable (filter chips), with an icon or an avatar, in a group with \"+N\" overflow. Static labels are Badge.",
  use: ["Filter chips that toggle", "Removable values: recipients, applied filters, labels on a record", "People with their avatar"],
  avoid: ["A static status: use Badge", "Typing new values: use TagInput", "One choice among few: use ToggleGroup or SegmentedControl"],
  parts: [
    { name: "Tag", slot: "tag", description: "The chip; data-state on/off when selectable." },
    { name: "toggle", slot: "tag-toggle", description: "The button that selects (selectable tags)." },
    { name: "label", slot: "tag-label", description: "The text, truncated." },
    { name: "icon / avatar", slot: "tag-icon / tag-avatar", description: "Leading visual." },
    { name: "remove", slot: "tag-remove", description: "The remove button." },
    { name: "TagGroup", slot: "tag-group", description: "Wrapping row with optional overflow." },
    { name: "more", slot: "tag-group-more", description: "The +N button." },
  ],
  variants: [
    { name: "variant", values: ["neutral", "outline"], default: "neutral" },
    { name: "size", values: ["sm", "md"], default: "md", description: "28 or 32px." },
  ],
  props: [
    { name: "selected / onSelectedChange", type: "boolean / (selected) => void", description: "Makes the tag a toggle button (aria-pressed)." },
    { name: "onRemove", type: "() => void", description: "Shows the remove button; Backspace/Delete on it removes." },
    { name: "removeLabel", type: "string", default: "\"Remove {text}\"", description: "Name of the remove button." },
    { name: "startIcon", type: "ReactNode", description: "Icon from any source." },
    { name: "avatar", type: "ReactNode", description: "An Avatar or image." },
    { name: "disabled", type: "boolean", default: "false", description: "" },
    { name: "max / moreLabel / label (TagGroup)", type: "number / (n) => string / string", description: "Overflow and the group's accessible name." },
    { name: "labels", type: "TagGroup: Partial<TagGroupLabels>", description: "On TagGroup, the overflow button's name, for translation. Defaults in defaultTagGroupLabels." },
  ],
  states: ["data-state=on|off", "data-disabled"],
  tokens: ["foreground", "input", "highlight", "highlight-foreground", "ring"],
  motion: ["hover", "press", "snap-in"],
  accessibility: {
    role: "button (aria-pressed) / group",
    keyboard: [
      { keys: "Enter / Space", action: "Toggles a selectable tag; activates remove" },
      { keys: "Backspace / Delete", action: "On the remove button: removes the tag" },
    ],
    notes: ["Selected uses the pink highlight pill and a check: shape and colour, never colour alone.", "A selectable and removable tag renders two buttons side by side, never nested.", "After removing, move focus to the next tag or the input yourself (the tag is gone)."],
  },
  registryDependencies: ["icons", "icon"],
  dependencies: ["class-variance-authority"],
  example: "<TagGroup label=\"Filters\" max={4}>\n  <Tag selected={inStock} onSelectedChange={setInStock}>In stock</Tag>\n  <Tag onRemove={() => remove(\"ana\")} avatar={<Avatar>…</Avatar>}>Ana López</Tag>\n</TagGroup>",
});
