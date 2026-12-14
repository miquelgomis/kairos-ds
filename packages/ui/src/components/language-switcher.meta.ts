import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "LanguageSwitcher",
  slug: "language-switcher",
  kind: "core",
  group: "Navigation",
  summary: "Choose the site's language, each option written in its own language and marked with lang; a compact menu or an inline list of links.",
  use: ["Headers (menu) and footers or mobile menus (list)", "Localised sites with one URL per language (href + hreflang)"],
  avoid: ["A flag instead of the language name: a flag is a place, not a language. Flags are optional and decorative; the name always shows", "Currency or region: a separate Select"],
  parts: [
    { name: "LanguageSwitcher", slot: "language-switcher", description: "Menu trigger, or the list navigation." },
    { name: "(internal)", slot: "language-switcher-flag", description: "Optional decorative flag before a name (and in the trigger, replacing the globe)." },
  ],
  variants: [
    { name: "variant", values: ["menu", "list"], default: "menu" },
    { name: "display", values: ["code", "name"], default: "code", description: "What the menu trigger shows." },
  ],
  props: [
    { name: "languages", type: "{ code: string; label: string; hint?: string; href?: string; flag?: ReactNode }[]", description: "BCP 47 code, native name, name in the UI language, localised URL, and an optional decorative flag (e.g. <FlagIcon code=\"ES-CT\" /> for Catalan, or none for English)." },
    { name: "value / defaultValue / onValueChange", type: "string", description: "Selected language code." },
    { name: "label", type: "string", default: "\"Language\"", description: "Accessible label." },
    { name: "triggerVariant", type: "Button variant", default: "\"ghost\"", description: "Menu trigger style." },
    { name: "align", type: "\"start\" | \"center\" | \"end\"", default: "\"end\"", description: "Menu alignment." },
  ],
  states: ["data-variant", "data-state=open|closed", "aria-current"],
  tokens: ["popover", "accent", "foreground", "muted-foreground", "ring", "font-mono"],
  motion: ["enter-popover", "exit-popover", "hover"],
  accessibility: {
    role: "menu with menuitemradio options (or links); list variant is a navigation",
    keyboard: [
      { keys: "Enter / Space / ArrowDown", action: "Opens the menu" },
      { keys: "ArrowUp / ArrowDown", action: "Moves between languages" },
      { keys: "Enter", action: "Chooses a language" },
      { keys: "Escape", action: "Closes the menu" },
    ],
    notes: [
      "Each name carries lang so screen readers pronounce \"Deutsch\" in German.",
      "The trigger's name includes the current language: \"Language: English\".",
      "With href, options are real links with hreflang, crawlable and openable in a new tab.",
      "Flags are aria-hidden: the language name is what is read and shown. A flag is a place, not a language; pick a region flag only when it really stands for the language (Catalan: ES-CT), or none.",
    ],
  },
  registryDependencies: ["utils", "icons", "button", "dropdown-menu"],
  dependencies: ["radix-ui"],
  example: `<LanguageSwitcher\n  languages={[\n    { code: "en", label: "English" },\n    { code: "es", label: "Español", hint: "Spanish" },\n    { code: "de", label: "Deutsch", hint: "German" },\n  ]}\n  defaultValue="en"\n  onValueChange={setLocale}\n/>`,
});
