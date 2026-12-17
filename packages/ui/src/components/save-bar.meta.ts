import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "SaveBar",
  slug: "save-bar",
  kind: "core",
  group: "Forms",
  summary: "The contextual save bar: appears when a form becomes dirty with \"Unsaved changes\", Discard and Save; guards against leaving with unsaved changes; shows saving and error.",
  use: ["Settings pages and admin editors that save as a whole"],
  avoid: ["Forms that save on each change: show a saved indicator instead", "Short dialogs: put the buttons in the footer"],
  parts: [
    { name: "SaveBar", slot: "save-bar", description: "The region; data-state dirty, saving or error." },
    { name: "surface", slot: "save-bar-surface", description: "The floating bar." },
    { name: "message / error", slot: "save-bar-message / save-bar-error", description: "Status text." },
    { name: "discard / save", slot: "save-bar-discard / save-bar-save", description: "Buttons." },
  ],
  variants: [
    { name: "position", values: ["fixed", "sticky"], default: "fixed" },
    { name: "guard", values: ["none", "unload", "links"], default: "unload" },
  ],
  props: [
    { name: "labels", type: "Partial<SaveBarLabels>", description: "Every string, for translation: message, Save, Discard, Saving\u2026, the opening and leaving announcements. message, saveLabel and discardLabel win. Defaults in defaultSaveBarLabels." },
    { name: "open", type: "boolean", description: "The form is dirty." },
    { name: "onSave / onDiscard", type: "() => void", description: "" },
    { name: "saving", type: "boolean", default: "false", description: "Pending Save, disabled Discard." },
    { name: "error", type: "ReactNode", description: "Shown in the bar, role=alert." },
    { name: "message", type: "ReactNode", default: "\"Unsaved changes\"", description: "" },
    { name: "saveLabel / discardLabel", type: "string", default: "\"Save\" / \"Discard\"", description: "" },
    { name: "saveShortcut", type: "boolean", default: "true", description: "⌘S / Ctrl+S saves." },
    { name: "form", type: "string", description: "Id of the form Save submits." },
  ],
  states: ["data-state=dirty|saving|error"],
  tokens: ["popover", "border", "warning", "destructive", "primary", "z-header"],
  motion: ["enter-toast"],
  accessibility: {
    role: "region",
    keyboard: [
      { keys: "⌘S / Ctrl+S", action: "Saves while open" },
      { keys: "Tab", action: "Reaches Discard and Save" },
    ],
    notes: ["Appearing is announced once (\"Unsaved changes. Save or discard.\"); a message that changes while the bar is open is not announced again.", "When the bar closes with focus inside it (Save or Discard pressed), focus goes back to where it came from, else to the form named by `form`, else to <main>.", "guard=\"links\" stops in-page link clicks, re-enters the bar, moves focus to Save and says why.", "Save is the view's one pink button."],
  },
  registryDependencies: ["button", "icons", "announce"],
  dependencies: [],
  example: "<SaveBar open={isDirty} saving={isSaving} onSave={save} onDiscard={reset} guard=\"links\" />",
});
