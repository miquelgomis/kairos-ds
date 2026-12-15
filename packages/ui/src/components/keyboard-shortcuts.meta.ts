import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "KeyboardShortcuts",
  slug: "keyboard-shortcuts",
  kind: "core",
  group: "Overlays",
  summary: "The \"?\" help dialog: every shortcut grouped by area, filterable, with platform-correct keys (⌘ or Ctrl), plus useHotkey for combos and sequences (G then I).",
  use: ["Apps with keyboard shortcuts: say what they are"],
  avoid: ["Running commands: use Command (⌘K)"],
  parts: [
    { name: "KeyboardShortcuts", slot: "keyboard-shortcuts", description: "The dialog content." },
    { name: "group", slot: "keyboard-shortcuts-group", description: "A titled section." },
    { name: "shortcut", slot: "keyboard-shortcut", description: "One row." },
    { name: "ShortcutKeys", slot: "shortcut-keys", description: "Keycaps for a combo or sequence." },
  ],
  variants: [

  ],
  props: [
    { name: "labels", type: "Partial<KeyboardShortcutsLabels>", description: "Every string, for translation: title (the title prop still wins), then, keyNames (spoken key names by key, e.g. { arrowup: \"Flecha arriba\" }), filter field and noMatch(query). ShortcutKeys inherits then and keyNames inside the dialog and takes its own labels. Defaults in defaultKeyboardShortcutsLabels." },
    { name: "groups", type: "{ title, shortcuts: { keys, description }[] }[]", description: "keys like \"mod+k\", \"shift+?\", \"g i\"." },
    { name: "open / defaultOpen / onOpenChange", type: "", description: "" },
    { name: "hotkey", type: "string | null", default: "\"shift+?\"", description: "Opens the help." },
    { name: "title / description", type: "", description: "" },
    { name: "searchable", type: "boolean", default: "more than 8 shortcuts", description: "" },
    { name: "useHotkey(keys, handler, { enabled })", type: "hook", description: "Ignores plain keys while typing in a field." },
    { name: "keyLabel(key)", type: "function", description: "Display and spoken names." },
    { name: "createSequenceMatcher(steps, matches, { timeout })", type: "function", description: "The DOM-free sequence matcher behind useHotkey and useKeySequence. A wrong input keeps the longest tail that still starts the sequence (g g i still matches \"g i\")." },
    { name: "isTypingTarget(target) / isModifierKey(key)", type: "function", description: "Helpers for your own key handlers." },
  ],
  states: ["data-state"],
  tokens: ["popover", "border", "foreground", "muted-foreground", "input"],
  motion: ["enter-overlay", "exit-overlay"],
  accessibility: {
    role: "dialog",
    keyboard: [
      { keys: "?", action: "Opens the help (default)" },
      { keys: "Escape", action: "Closes" },
      { keys: "Tab", action: "Filter field, then close" },
    ],
    notes: ["Symbol keys carry a spoken name (⌘ is read \"Command\").", "Shortcuts are a description list: the action, then its keys."],
  },
  registryDependencies: ["dialog", "input", "kbd", "icons"],
  dependencies: [],
  example: "<KeyboardShortcuts groups={[{ title: \"Navigation\", shortcuts: [{ keys: \"g i\", description: \"Go to inbox\" }, { keys: \"mod+k\", description: \"Open command menu\" }] }]} />",
});
