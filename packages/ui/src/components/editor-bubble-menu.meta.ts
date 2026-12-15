import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Editor bubble menu",
  slug: "editor-bubble-menu",
  kind: "core",
  group: "Editor",
  summary:
    "The formatting popup over a text selection: turn into, marks, link, and table actions inside a table.",
  use: [
    "Medium- and Notion-style editing where the toolbar stays out of the way",
    "Next to a toolbar, for faster formatting near the text",
  ],
  avoid: [
    "The only way to format on touch devices without a toolbar: keep the toolbar or slash menu available too",
  ],
  parts: [
    {
      name: "EditorBubbleMenu",
      slot: "editor-bubble-menu",
      description:
        "Floating surface positioned by Tiptap (left/top, never translate), holding a Radix toolbar.",
    },
    {
      name: "EditorTableMenu",
      slot: "editor-table-menu",
      description:
        "Row, column and header actions for the table under the caret.",
    },
  ],
  variants: [],
  props: [
    {
      name: "items",
      type: "(EditorCommandId | EditorCommand)[]",
      default: "bold, italic, underline, strike, code, link",
      description: "Commands shown, in order; filtered by features.",
    },
    {
      name: "blockType",
      type: "boolean",
      default: "true",
      description: 'Show "Turn into" first.',
    },
    {
      name: "children",
      type: "ReactNode",
      description: "Extra controls (a comment or AI action).",
    },
    { name: "labels", type: "Partial<EditorBubbleMenuLabels>", description: "Strings of the menu, for translation: toolbar name, blockType (EditorToolbarLabels for Turn into) and table (EditorTableMenuLabels, also EditorTableMenu's labels). Command names come from the editor's commands. Defaults in defaultEditorBubbleMenuLabels and defaultEditorTableMenuLabels." },
  ],
  states: ["aria-pressed on toggles"],
  tokens: [
    "popover",
    "border",
    "foreground",
    "muted-foreground",
    "accent",
    "ring",
    "radius-xl",
    "shadow-md",
  ],
  motion: ["press", "hover"],
  accessibility: {
    role: "toolbar",
    keyboard: [
      {
        keys: "Alt+F10",
        action: "From the text, moves focus into the menu",
      },
      {
        keys: "ArrowLeft / ArrowRight",
        action: "Moves between controls",
      },
      {
        keys: "Escape",
        action: "Returns focus to the text",
      },
    ],
    notes: [
      "Hidden for empty selections, node selections (images, embeds) and code blocks.",
      "Hidden while the link editor is open.",
    ],
  },
  registryDependencies: [
    "utils",
    "surface",
    "toggle",
    "tooltip",
    "dropdown-menu",
    "editor-toolbar",
    "rich-text-editor",
  ],
  dependencies: ["radix-ui", "@tiptap/react", "@tiptap/pm", "lucide-react"],
  example: '<RichTextEditor label="Body" toolbar={false} bubbleMenu />',
});
