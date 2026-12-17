import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "InlineEdit",
  slug: "inline-edit",
  kind: "core",
  group: "Inputs",
  summary: "Click-to-edit text on a detail page: a read view that looks like text, an edit view on click or Enter, Enter to save and Escape to cancel, with optimistic saving and error rollback.",
  use: ["Titles and names on detail pages", "Single fields in property panels"],
  avoid: ["Forms with several related fields: use a form with a SaveBar", "Table cells: use EditableGrid"],
  parts: [
    { name: "InlineEdit", slot: "inline-edit", description: "Root; data-state idle, editing, saving or error." },
    { name: "view", slot: "inline-edit-view", description: "The read view, a button." },
    { name: "value", slot: "inline-edit-value", description: "" },
    { name: "field", slot: "inline-edit-field", description: "The input or textarea." },
    { name: "error", slot: "inline-edit-error", description: "" },
  ],
  variants: [
    { name: "size", values: ["body", "heading"], default: "body" },
  ],
  props: [
    { name: "value", type: "string", description: "" },
    { name: "onSave", type: "(value) => void | Promise", description: "Throw or reject with a message to show an error." },
    { name: "label", type: "string", description: "Accessible name." },
    { name: "placeholder", type: "string", default: "\"Add a value\"", description: "" },
    { name: "multiline", type: "boolean", default: "false", description: "⌘/Ctrl+Enter saves." },
    { name: "validate", type: "(value) => string | null", description: "Blocks saving with a message." },
    { name: "submitOnBlur", type: "boolean", default: "true", description: "" },
    { name: "disabled", type: "boolean", default: "false", description: "" },
    { name: "savedMessage", type: "string", default: "\"Saved\"", description: "Spoken after saving." },
    { name: "labels", type: "Partial<InlineEditLabels>", description: "Every string, for translation: placeholder, edit name, key hints, saved and save-failed messages. placeholder and savedMessage win. Defaults in defaultInlineEditLabels." },
  ],
  states: ["data-state=idle|editing|saving|error", "aria-busy"],
  tokens: ["accent", "input", "ring", "destructive", "muted-foreground"],
  motion: ["hover", "enter-content"],
  accessibility: {
    role: "button → textbox",
    keyboard: [
      { keys: "Enter / Space", action: "On the view: start editing" },
      { keys: "Enter", action: "Save (⌘/Ctrl+Enter when multiline)" },
      { keys: "Escape", action: "Cancel and return focus to the view" },
    ],
    notes: ["The view is a button named \"Edit project name: Atlas\".", "Focus returns to the view after save or cancel.", "Saving is announced; errors are announced assertively and the old value comes back.", "Enter and Escape during an IME composition (Japanese, Chinese, Korean input) belong to the IME: they neither save nor cancel."],
  },
  registryDependencies: ["input", "icons", "announce"],
  dependencies: [],
  example: "<InlineEdit label=\"Project name\" value={name} onSave={rename} size=\"heading\" />",
});
