import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Slash command menu",
  slug: "slash-command-menu",
  kind: "core",
  group: "Editor",
  summary:
    "Typing / opens a filterable, grouped, keyboard-first list of blocks to insert: headings, lists, quote, image, embed, table, code, divider.",
  use: [
    "Inserting blocks without leaving the keyboard",
    "Your own blocks (a callout, a product box): pass SlashCommandItem objects",
  ],
  avoid: [
    "Text formatting: that is the toolbar and bubble menu",
    "Global app commands: use Command or CommandDialog",
  ],
  parts: [
    {
      name: "SlashCommand",
      slot: "(extension)",
      description:
        "Tiptap extension on @tiptap/suggestion: trigger, filter, insert.",
    },
    {
      name: "SlashCommandMenu",
      slot: "slash-command-menu",
      description: "The list: role=listbox with role=group sections.",
    },
    {
      name: "(group)",
      slot: "slash-command-menu-group",
      description: "A heading and its rows.",
    },
    {
      name: "(item)",
      slot: "slash-command-menu-item",
      description:
        "role=option: icon tile, label, description, Markdown hint. data-highlighted when active.",
    },
    {
      name: "(empty)",
      slot: "slash-command-menu-empty",
      description: '"No blocks match" message.',
    },
  ],
  variants: [],
  props: [
    { name: "labels", type: "Partial<SlashCommandMenuLabels>", description: "Every string, for translation: insertBlock (list name), noMatch(query), count(n, fmt) and noMatchAnnouncement. The SlashCommand extension takes the same labels option. Item labels and group names come from items. Defaults in defaultSlashCommandMenuLabels." },
    {
      name: "items",
      type: "SlashCommandItem[]",
      default: "defaultSlashCommandItems(features)",
      description:
        "id, label, description, icon (any source), group, keywords, hint, run(editor).",
    },
    {
      name: "char",
      type: "string",
      default: '"/"',
      description: "Trigger character.",
    },
    {
      name: "filterSlashCommandItems",
      type: "(items, query) => items",
      description: "Ranking: label prefix, word prefix, anywhere, keywords.",
    },
  ],
  states: ["data-highlighted", "aria-selected"],
  tokens: [
    "popover",
    "border",
    "background",
    "foreground",
    "muted-foreground",
    "accent",
    "accent-foreground",
    "radius-md",
    "radius-xl",
    "shadow-md",
  ],
  motion: ["enter-popover", "hover"],
  accessibility: {
    role: "listbox",
    keyboard: [
      {
        keys: "/",
        action: "Opens the menu after a space or at the start of a line",
      },
      {
        keys: "ArrowDown / ArrowUp",
        action: "Moves the highlight (wraps)",
      },
      {
        keys: "Home / End",
        action: "First / last block",
      },
      {
        keys: "Enter / Tab",
        action: "Inserts the highlighted block",
      },
      {
        keys: "Escape",
        action: "Closes the menu and keeps the typed text",
      },
    ],
    notes: [
      "Focus stays in the text; the editor's textbox gets aria-controls and aria-activedescendant pointing at the highlighted option.",
      "The number of matches is announced politely.",
      "Not offered inside code.",
    ],
  },
  registryDependencies: ["utils", "surface", "announce", "rich-text-editor"],
  dependencies: ["@tiptap/react", "@tiptap/pm", "@tiptap/suggestion"],
  example:
    'const items = [\n  ...defaultSlashCommandItems(defaultEditorFeatures),\n  { id: "callout", label: "Callout", group: "Advanced", icon: <Megaphone />, run: (e) => e.chain().focus().insertContent("<blockquote><p>Note</p></blockquote>").run() },\n];\n<RichTextEditor label="Body" slashCommands={items} />',
});
