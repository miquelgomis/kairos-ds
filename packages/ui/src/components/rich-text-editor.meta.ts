import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Rich text editor",
  slug: "rich-text-editor",
  kind: "core",
  group: "Editor",
  summary:
    "A WYSIWYG writing surface on Tiptap: headings, marks, lists, checklists, quotes, code, links, images, embeds, tables, Markdown shortcuts and paste, a slash menu, mentions and a character limit.",
  use: [
    "The body of a blog post, newsletter, help article or product description",
    "Any field where people need formatting richer than a textarea",
    "Custom editors: useRichTextEditor + EditorRoot + your own layout of toolbar, surface and panels",
  ],
  avoid: [
    "Comments and replies: use CommentComposerLite",
    "People who prefer writing Markdown source: use MarkdownEditor",
    "Plain multi-line text: use Textarea",
  ],
  parts: [
    {
      name: "RichTextEditor",
      slot: "rich-text-editor",
      description:
        "Everything wired: frame, toolbar, surface, footer, bubble menu, link popover. data-variant, data-readonly.",
    },
    {
      name: "EditorRoot",
      slot: "rich-text-editor-file-input",
      description:
        "Context provider for custom layouts; mounts the link popover (Mod+K) and the hidden image picker.",
    },
    {
      name: "EditorSurface",
      slot: "editor-surface",
      description:
        "The contenteditable area (role=textbox, aria-multiline). Its inner element carries data-slot=rich-text-editor-surface.",
    },
    {
      name: "(content)",
      slot: "rich-text-editor-content",
      description: "Scroll container that applies min and max height.",
    },
    {
      name: "(footer)",
      slot: "rich-text-editor-footer",
      description: "Word count and character limit, or your own node.",
    },
  ],
  variants: [
    {
      name: "variant",
      values: ["outline", "plain"],
      default: "outline",
      description:
        "A framed field, or a borderless writing canvas for post editors.",
    },
  ],
  props: [
    {
      name: "value / defaultValue",
      type: "string | JSONContent",
      description:
        "Content in `format`. Controlled updates are applied without echoing back.",
    },
    {
      name: "onValueChange",
      type: "(value, editor) => void",
      description: "Every change, serialised in `format`.",
    },
    {
      name: "format",
      type: '"html" | "json" | "markdown"',
      default: '"html"',
      description:
        "Shape of value and onValueChange. Markdown is GFM (tables, task lists, strikethrough).",
    },
    {
      name: "features",
      type: "Partial<EditorFeatures>",
      default: "all on, headings [2,3,4]",
      description:
        "Turn off what a field should not offer; the toolbar, slash menu and schema follow.",
    },
    {
      name: "placeholder",
      type: "string",
      description:
        'Shown in the empty first line. Other empty lines hint "Type / for blocks".',
    },
    {
      name: "readOnly",
      type: "boolean",
      default: "false",
      description: "Renders the content without chrome; links stay clickable.",
    },
    {
      name: "minHeight / maxHeight",
      type: "number | string",
      default: '"10rem" / none',
      description: "The writing area scrolls past maxHeight.",
    },
    {
      name: "characterLimit",
      type: "number",
      description:
        "Hard limit (typing stops) plus a meter in the footer that warns at 90%.",
    },
    {
      name: "toolbar / bubbleMenu / footer",
      type: "boolean | ReactNode",
      default: "true / true / auto",
      description: "Default chrome, your own node, or none.",
    },
    {
      name: "slashCommands",
      type: "boolean | SlashCommandItem[]",
      default: "true",
      description: "The / block menu, with your own items if you pass them.",
    },
    {
      name: "mentions",
      type: "MentionSource[]",
      description: 'Triggers ("@" people, "#" pages) with sync or async items.',
    },
    {
      name: "onImageUpload",
      type: "(file, { onProgress, signal }) => Promise<string | { src, alt }>",
      description:
        "Uploads picked, pasted and dropped images in place. Without it, images are added by URL.",
    },
    {
      name: "resolveEmbed",
      type: "(url, { signal }) => Promise<EmbedMetadata | null>",
      description:
        "Your server-side oEmbed or Open Graph lookup for bookmark cards.",
    },
    {
      name: "label",
      type: "string",
      default: "labels.editor (\"Editor\")",
      description: "Accessible name of the writing surface. Inside a Field the FieldLabel names it instead (aria-labelledby), unless you pass label or aria-label.",
    },
    {
      name: "aria-describedby / aria-invalid / aria-labelledby",
      type: "string / boolean / string",
      description: "Go to the contenteditable surface, not the frame. Inside a Field they are added to the Field's own: the surface takes the Field's id (so the FieldLabel's for points at it), its description and error, and its invalid state, already in the server HTML.",
    },
    {
      name: "labels",
      type: "Partial<RichTextEditorLabels>",
      description: "Every string, for translation: editor (the default name), toolbar, toolbarGroups, moreFormatting, blockType(current), turnInto, selectionFormatting, insertBlock, slashGroups, noBlocks(query), blocksFound(count), headingPlaceholder(level), slashHint, linkPrompt, commands (label and description of each built-in command by id: bold, heading2, table…; English in defaultEditorCommandLabels), wordCount, longestBlockType (sizes the block type button), table (EditorTableMenuLabels: the table menu in the bubble menu), imageBlock and embedBlock (the image and embed node views; ImageBlockExtension and EmbedExtension labels options win). EditorRoot takes the same prop for your own layouts; the toolbar, bubble menu and slash menu read it from there.",
    },
    {
      name: "extensions",
      type: "AnyExtension[]",
      description: "Extra Tiptap extensions, appended to the Kairos set.",
    },
    {
      name: "onEditorReady",
      type: "(editor | null) => void",
      description: "The Tiptap editor once it exists on the client.",
    },
  ],
  states: [
    "data-variant",
    "data-readonly",
    "data-placeholder (empty line)",
    "aria-readonly",
  ],
  tokens: [
    "card",
    "input",
    "border",
    "ring",
    "foreground",
    "muted-foreground",
    "primary",
    "ink",
    "ink-foreground",
    "accent",
    "radius-lg",
    "radius-xl",
    "shadow-xs",
  ],
  motion: ["hover"],
  accessibility: {
    role: "textbox (aria-multiline)",
    keyboard: [
      {
        keys: "Mod+B / Mod+I / Mod+U",
        action: "Bold, italic, underline",
      },
      {
        keys: "Mod+Shift+S / Mod+E",
        action: "Strikethrough, inline code",
      },
      {
        keys: "Mod+K",
        action: "Opens the link editor for the selection",
      },
      {
        keys: "Mod+Alt+0…4",
        action: "Text, heading 1 to 4",
      },
      {
        keys: "Mod+Shift+7 / 8 / 9",
        action: "Numbered list, bulleted list, checklist",
      },
      {
        keys: "Mod+Shift+B / Mod+Alt+C",
        action: "Quote, code block",
      },
      {
        keys: "/",
        action: "Opens the block menu",
      },
      {
        keys: "# , - , 1. , > , ```, **text**",
        action: "Markdown shortcuts while typing",
      },
      {
        keys: "Tab / Shift+Tab (in lists)",
        action: "Indent and outdent list items",
      },
      {
        keys: "Alt+F10",
        action: "Moves focus into the bubble menu over a selection",
      },
      {
        keys: "Mod+Z / Mod+Shift+Z",
        action: "Undo, redo",
      },
    ],
    notes: [
      "The surface is a labelled textbox; pass `label` or aria-label, or put it in a Field: it takes the Field's id, label, description, error and invalid state.",
      "Before the editor exists (the server HTML) a stand-in carries the same id, name, description and invalid state, so every idref resolves before hydration.",
      "Prerenders without a Suspense boundary: the editor is created after mount and no Tiptap code runs on the server. The content is client-only: the server renders the toolbar and an empty frame, and the document appears on hydration. Where the text must exist without JavaScript (SEO, a read-only view), render the stored HTML or Markdown yourself with Prose or Markdown.",
      "Images ask for alt text until it is written or the image is marked decorative.",
      "Embeds wait behind a consent placeholder and load sandboxed, privacy-enhanced iframes.",
    ],
  },
  registryDependencies: [
    "utils",
    "prose",
    "editor-toolbar",
    "editor-bubble-menu",
    "link-editor",
    "slash-command-menu",
    "field",
    "mention-picker",
    "editor-image-block",
    "embed-block",
    "word-count",
  ],
  dependencies: [
    "@tiptap/react",
    "@tiptap/pm",
    "@tiptap/starter-kit",
    "@tiptap/extensions",
    "@tiptap/extension-list",
    "@tiptap/extension-table",
    "@tiptap/extension-mention",
    "@tiptap/suggestion",
    "lucide-react",
  ],
  example:
    '<RichTextEditor\n  label="Post body"\n  placeholder="Start with the story"\n  format="markdown"\n  defaultValue={"## Why we moved\\n\\nThree reasons."}\n  onValueChange={(md) => save(md)}\n  characterLimit={20000}\n  onImageUpload={(file) => upload(file)}\n/>',
});
