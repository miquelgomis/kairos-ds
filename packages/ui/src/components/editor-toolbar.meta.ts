import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Editor toolbar",
  slug: "editor-toolbar",
  kind: "core",
  group: "Editor",
  summary:
    "The fixed formatting bar of the rich text editor: a block type menu, composable command groups, pressed states that follow the caret, shortcuts in tooltips, and a More menu for groups that do not fit.",
  use: [
    "Above a RichTextEditor (it is the default toolbar)",
    "A sticky header in a full-page editor, with a save status or publish button in `end`",
    "Your own command set: pass groups of command ids or EditorCommand objects",
  ],
  avoid: [
    "Formatting a selection in place: that is EditorBubbleMenu",
    "A Markdown textarea: MarkdownEditor has its own toolbar",
  ],
  parts: [
    {
      name: "EditorToolbar",
      slot: "editor-toolbar",
      description:
        "Radix Toolbar (one tab stop, arrow keys). Measures its groups and collapses the last ones into More.",
    },
    {
      name: "EditorBlockTypeMenu",
      slot: "editor-block-type-menu",
      description: '"Text ▾": shows and changes the block under the caret.',
    },
    {
      name: "(group)",
      slot: "editor-toolbar-group",
      description: "role=group with the group label.",
    },
    {
      name: "EditorToolbarButton",
      slot: "editor-toolbar-button",
      description:
        "One command: aria-pressed and data-state for toggles, tooltip with label and shortcut, aria-keyshortcuts.",
    },
    {
      name: "(more)",
      slot: "editor-toolbar-more",
      description:
        "Overflow dropdown holding the groups that do not fit, as checkbox items with shortcuts.",
    },
    {
      name: "(end)",
      slot: "editor-toolbar-end",
      description: "Pinned controls at the far end that never collapse.",
    },
  ],
  variants: [],
  props: [
    {
      name: "editor",
      type: "Editor | null",
      description: "Default: the editor from EditorRoot or RichTextEditor.",
    },
    {
      name: "groups",
      type: "EditorToolbarGroupSpec[]",
      default: "defaultToolbarGroups()",
      description:
        "Ordered groups of command ids or EditorCommand objects; filtered by the editor's features. The last groups collapse first.",
    },
    {
      name: "blockType",
      type: "boolean",
      default: "true",
      description: "Show the block type menu first.",
    },
    {
      name: "end",
      type: "ReactNode",
      description: "Controls pinned at the far end (save status, publish).",
    },
    {
      name: "EditorToolbarButton command",
      type: "EditorCommandId | EditorCommand",
      description:
        "A built-in command or your own: label, icon (any source), shortcut, isActive, isDisabled, run.",
    },
    { name: "labels", type: "Partial<EditorToolbarLabels>", description: "Strings of the toolbar, for translation: group names (also defaultToolbarGroups(names)), toolbar name, blockType(current), turnInto, more, measure. Command names come from the editor's commands. aria-label still wins. Defaults in defaultEditorToolbarLabels." },
  ],
  states: [
    "data-state=on|off (toggle buttons)",
    "aria-pressed",
    "data-command",
  ],
  tokens: [
    "foreground",
    "muted-foreground",
    "accent",
    "border",
    "popover",
    "ring",
    "radius-md",
    "radius-xl",
  ],
  motion: ["press", "hover", "enter-popover"],
  accessibility: {
    role: "toolbar",
    keyboard: [
      {
        keys: "Tab",
        action: "Enters and leaves the toolbar",
      },
      {
        keys: "ArrowLeft / ArrowRight",
        action: "Moves between controls",
      },
      {
        keys: "Home / End",
        action: "First / last control",
      },
      {
        keys: "Enter / Space",
        action: "Runs the command or opens the menu",
      },
      {
        keys: "Escape (in a menu)",
        action: "Closes it and returns focus to the text",
      },
    ],
    notes: [
      "Every icon button has an aria-label and aria-keyshortcuts (Control and Meta forms).",
      "Pressing a button keeps the text selection (mousedown is prevented) and returns focus to the text.",
      "Disabled commands (undo with no history) are disabled, not hidden.",
    ],
  },
  registryDependencies: [
    "utils",
    "icons",
    "toggle",
    "kbd",
    "tooltip",
    "dropdown-menu",
    "rich-text-editor",
  ],
  dependencies: ["radix-ui", "@tiptap/react", "lucide-react"],
  example:
    '<EditorRoot editor={editor}>\n  <EditorToolbar\n    groups={[\n      { id: "marks", label: "Text style", items: ["bold", "italic", "link"] },\n      { id: "lists", label: "Lists", items: ["bulletList", "orderedList"] },\n    ]}\n    end={<SaveStatus status="saved" savedAt={savedAt} />}\n  />\n  <EditorSurface />\n</EditorRoot>',
});
