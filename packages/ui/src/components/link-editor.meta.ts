import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Link editor",
  slug: "link-editor",
  kind: "core",
  group: "Editor",
  summary:
    "Add, edit or remove a link: address with validation (https:// added to bare domains), text, open in a new tab, and optional search of your own pages.",
  use: [
    "Inside the rich text editor (Mod+K, toolbar, bubble menu): EditorLinkPopover does the wiring",
    "Any popover that edits a link: CMS menus, button settings",
  ],
  avoid: ["Showing a link preview: use HoverCard or EmbedBlock"],
  parts: [
    {
      name: "LinkEditor",
      slot: "link-editor",
      description: "The form. Enter applies, Escape cancels.",
    },
    {
      name: "(url)",
      slot: "link-editor-url",
      description: "Address field; a combobox when searchLinks is set.",
    },
    {
      name: "(text)",
      slot: "link-editor-text",
      description: "Link text.",
    },
    {
      name: "(new tab)",
      slot: "link-editor-new-tab",
      description: "Checkbox.",
    },
    {
      name: "(results)",
      slot: "link-editor-results",
      description: "Matching pages (listbox).",
    },
    {
      name: "EditorLinkPopover",
      slot: "editor-link-popover",
      description: "The form anchored to the selection with a virtual anchor.",
    },
  ],
  variants: [],
  props: [
    {
      name: "defaultValue",
      type: "Partial<{ url, text, newTab }>",
      description:
        'An existing link turns the button into "Update link" and shows Remove.',
    },
    {
      name: "onSubmit",
      type: "({ url, text, newTab }) => void",
      description: "With the normalised URL.",
    },
    {
      name: "onRemove / onCancel",
      type: "() => void",
      description: "Remove link; close without changes.",
    },
    {
      name: "showText",
      type: "boolean",
      default: "true",
      description: "Show the text field.",
    },
    {
      name: "searchLinks",
      type: "(query) => LinkSuggestion[] | Promise<…>",
      description: "Your internal pages as the writer types words.",
    },
    {
      name: "normalizeLinkUrl",
      type: "(input) => string | null",
      description: "Adds https:// or mailto:, refuses javascript: and spaces.",
    },
    { name: "labels", type: "Partial<LinkEditorLabels>", description: "Every string, for translation: field labels and placeholders, validation errors, pages list, new tab, remove, cancel, add/update. EditorLinkPopover takes labels too. Defaults in defaultLinkEditorLabels." },
  ],
  states: ["aria-invalid on the address"],
  tokens: [
    "popover",
    "input",
    "border",
    "foreground",
    "muted-foreground",
    "accent",
    "destructive",
    "primary",
    "radius-lg",
    "radius-xl",
  ],
  motion: ["enter-popover", "press"],
  accessibility: {
    keyboard: [
      {
        keys: "Mod+K (in the editor)",
        action:
          "Opens the editor for the selection or the link under the caret",
      },
      {
        keys: "Enter",
        action: "Applies",
      },
      {
        keys: "Escape",
        action: "Cancels and returns focus to the text",
      },
      {
        keys: "ArrowDown / ArrowUp",
        action: "Moves through page results",
      },
    ],
    notes: [
      "Errors are tied to the field (aria-describedby) and say how to fix them.",
      "Remove link is only offered when editing an existing link.",
    ],
  },
  registryDependencies: [
    "utils",
    "button",
    "checkbox",
    "field",
    "input",
    "popover",
    "rich-text-editor",
  ],
  dependencies: ["radix-ui", "@tiptap/react", "lucide-react"],
  example:
    '<Popover>\n  <PopoverTrigger asChild><Button variant="outline">Edit link</Button></PopoverTrigger>\n  <PopoverContent>\n    <LinkEditor defaultValue={{ url: "https://kairos.dev", text: "Kairos" }} onSubmit={save} onRemove={remove} />\n  </PopoverContent>\n</Popover>',
});
