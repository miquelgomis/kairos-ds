import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Mention picker",
  slug: "mention-picker",
  kind: "core",
  group: "Editor",
  summary:
    '"@" for people and "#" for pages: an async, keyboard-driven suggestion list with avatars or icons that inserts mention chips.',
  use: [
    "Mentioning teammates in comments, docs and posts",
    "Linking internal pages or tags with #",
  ],
  avoid: ["Picking a value in a form: use Combobox"],
  parts: [
    {
      name: "createMentionExtension",
      slot: "(extension)",
      description: "Tiptap Mention with one suggestion list per trigger.",
    },
    {
      name: "MentionPicker",
      slot: "mention-picker",
      description:
        "The list: role=listbox, data-kind person|page, aria-busy while searching.",
    },
    {
      name: "(item)",
      slot: "mention-picker-item",
      description: "role=option with avatar or icon, label and second line.",
    },
    {
      name: "(empty)",
      slot: "mention-picker-empty",
      description: 'Searching, no match, or "Type to search".',
    },
  ],
  variants: [
    {
      name: "kind",
      values: ["person", "page"],
      default: "person",
      description: "Round avatars with initials, or the item's icon.",
    },
  ],
  props: [
    {
      name: "MentionSource.char",
      type: "string",
      description: 'Trigger: "@", "#".',
    },
    {
      name: "MentionSource.label",
      type: "string",
      description: 'List name for screen readers: "People".',
    },
    {
      name: "MentionSource.items",
      type: "(query) => MentionItem[] | Promise<MentionItem[]>",
      description: "Sync or async; debounced 120 ms, first 8 shown.",
    },
    {
      name: "MentionItem",
      type: "{ id, label, description?, avatar?, icon? }",
      description: "Inserted as a chip with data-type=mention and data-id.",
    },
    { name: "labels", type: "Partial<MentionPickerLabels>", description: "Every string, for translation: list name, Searching, empty states and the results announcement. Also on each MentionSource of createMentionExtension. Defaults in defaultMentionPickerLabels." },
  ],
  states: ["data-kind", "aria-busy", "data-highlighted", "aria-selected"],
  tokens: [
    "popover",
    "border",
    "foreground",
    "muted-foreground",
    "accent",
    "raised",
    "radius-md",
    "radius-xl",
  ],
  motion: ["enter-popover", "hover"],
  accessibility: {
    role: "listbox",
    keyboard: [
      {
        keys: "@ or #",
        action: "Opens the list",
      },
      {
        keys: "ArrowDown / ArrowUp",
        action: "Moves the highlight",
      },
      {
        keys: "Enter / Tab",
        action: "Inserts the mention",
      },
      {
        keys: "Escape",
        action: "Closes the list",
      },
      {
        keys: "Backspace on a mention",
        action: "Removes it whole",
      },
    ],
    notes: [
      "The textbox keeps focus and follows the highlight with aria-activedescendant.",
      "Result counts are announced after each search.",
    ],
  },
  registryDependencies: ["utils", "announce", "avatar", "slash-command-menu"],
  dependencies: ["@tiptap/extension-mention", "@tiptap/pm", "@tiptap/react"],
  example:
    '<RichTextEditor\n  label="Comment"\n  mentions={[\n    { char: "@", label: "People", items: (q) => searchPeople(q) },\n    { char: "#", label: "Pages", items: (q) => searchPages(q) },\n  ]}\n/>',
});
