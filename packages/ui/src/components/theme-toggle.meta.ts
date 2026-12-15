import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Theme toggle",
  slug: "theme-toggle",
  kind: "core",
  group: "Actions",
  summary: "Switches between light, dark and the system theme by setting data-theme on <html>, persists the choice, keeps every toggle and tab in sync, and ships a no-flash boot script.",
  use: ["Site headers (variant=\"cycle\")", "Settings and footers (segmented, with labels)"],
  avoid: ["Per-component theming: set data-theme on that subtree directly", "Forcing one theme: set data-theme in your layout"],
  parts: [
    { name: "ThemeToggle", slot: "theme-toggle", description: "Radiogroup (segmented) or wrapper (cycle). Exposes data-variant and data-theme-value." },
    { name: "(option)", slot: "theme-toggle-option", description: "A radio option; data-state checked/unchecked." },
    { name: "(button)", slot: "theme-toggle-button", description: "The cycle button." },
    { name: "setTheme / useTheme / themeScript", slot: "-", description: "Helpers: apply a theme, read it in sync, and an inline <head> script." },
  ],
  variants: [
    { name: "variant", values: ["segmented", "cycle"], default: "segmented" },
    { name: "size", values: ["sm", "md"], default: "md" },
  ],
  props: [
    { name: "value / onValueChange", type: '"light" | "dark" | "system"', description: "Controlled; you apply it (call setTheme)." },
    { name: "defaultValue", type: "ThemePreference", default: '"system"', description: "Until a stored or current preference is read." },
    { name: "storageKey", type: "string | null", default: '"kairos-theme"', description: "localStorage key; null to not persist." },
    { name: "storageField", type: "string", description: "Store the theme as one field of a JSON object under storageKey, e.g. storageKey=\"kairos-display\" storageField=\"theme\". themeScript and useTheme take the same argument." },
    { name: "icons", type: "Partial<Record<\"light\" | \"dark\" | \"system\", ReactNode>>", description: "Replace the built-in icons with your own set." },
    { name: "showLabels", type: "boolean", default: "false", description: "Text next to icons (segmented)." },
    { name: "labels", type: "Partial<ThemeToggleLabels>", description: "Every string, for translation: light, dark, system, theme (group name) and cycle(current, next) for the single button. Defaults in defaultThemeToggleLabels." },
  ],
  states: ["data-theme-value", "data-state"],
  tokens: ["border", "accent", "foreground", "muted-foreground", "ring", "radius-md", "radius-lg"],
  motion: ["hover", "press", "enter-content"],
  accessibility: {
    role: "radiogroup (segmented) / button (cycle)",
    keyboard: [
      { keys: "Tab", action: "Focuses the checked option" },
      { keys: "Arrow keys", action: "Choose the previous / next theme (segmented, native radios)" },
      { keys: "Enter / Space", action: "Step to the next theme (cycle)" },
    ],
    notes: ["The cycle button's name says the current theme and the next one.", "Native radios: works with every screen reader and without JavaScript styling tricks."],
  },
  registryDependencies: ["utils", "icons"],
  dependencies: [],
  example: `// app/layout.tsx <head>\n<script dangerouslySetInnerHTML={{ __html: themeScript() }} />\n\n<ThemeToggle />\n<ThemeToggle variant="cycle" size="sm" />`,
});
