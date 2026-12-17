import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "CopyButton",
  slug: "copy-button",
  kind: "core",
  group: "Actions",
  summary: "Copies a value to the clipboard, confirms with a check and a polite announcement, and falls back when the Clipboard API is missing or denied. CopyField pairs it with a read-only input.",
  use: ["IDs, order numbers, URLs, API keys and commands people paste elsewhere", "A read-only value with its copy action (CopyField)"],
  avoid: ["Copying a whole code sample: CodeBlock has its own copy", "Sharing a page: use the Web Share API or a share menu"],
  parts: [
    { name: "CopyButton", slot: "copy-button", description: "The button; data-state is idle, copied or error." },
    { name: "CopyField", slot: "copy-field", description: "Read-only input plus CopyButton." },
    { name: "CopyField input", slot: "copy-field-input", description: "The read-only value; focusing selects it all." },
  ],
  variants: [
    { name: "variant", values: ["primary", "secondary", "outline", "ghost"], default: "ghost", description: "Button variants." },
    { name: "size", values: ["icon-sm", "icon", "sm", "md"], default: "icon-sm (sm with a label)" },
  ],
  props: [
    { name: "value", type: "string | (() => string | Promise<string>)", description: "What to copy, or a function read at click time. A function that throws or rejects counts as a failed copy (error state, assertive announcement, onError)." },
    { name: "label", type: "string", default: "\"Copy\"", description: "Accessible name, and visible text with showLabel." },
    { name: "copiedLabel", type: "string", default: "\"Copied\"", description: "Label while confirmed." },
    { name: "showLabel", type: "boolean", default: "false", description: "Show text next to the icon." },
    { name: "icon", type: "React.ReactNode", description: "Replace the copy glyph, from any icon source." },
    { name: "timeout", type: "number", default: "2000", description: "ms the confirmed state lasts." },
    { name: "copiedMessage / errorMessage", type: "string", description: "What screen readers hear on success and failure." },
    { name: "onCopy / onError", type: "function", description: "Callbacks." },
    { name: "copyText(text) / useCopy()", type: "function / hook", description: "The clipboard helper with its fallback, and the state machine, for your own controls." },
    { name: "labels", type: "Partial<CopyButtonLabels>", description: "Every string, for translation: copy, copied, failed, the spoken copiedMessage and errorMessage, copyField(label) for CopyField's button (CopyField takes labels too). The single props still win. Defaults in defaultCopyButtonLabels." },
  ],
  states: ["data-state=idle|copied|error"],
  tokens: ["accent", "accent-foreground", "foreground", "ring"],
  motion: ["press", "snap-in"],
  accessibility: {
    role: "button",
    keyboard: [
      { keys: "Enter / Space", action: "Copies" },
    ],
    notes: ["Icon-only by default, named by label (\"Copy order ID\"); the name changes to \"Copied\" while confirmed.", "Success is announced politely through the shared live region; failure assertively, with how to copy by hand.", "Falls back to a hidden textarea and execCommand when navigator.clipboard is unavailable or denied."],
  },
  registryDependencies: ["button", "input", "icons", "announce"],
  dependencies: [],
  example: "<CopyButton value=\"ord_8Hk2PqL\" label=\"Copy order ID\" />\n<CopyField label=\"Webhook URL\" value=\"https://api.example.com/hooks/stripe\" />",
});
