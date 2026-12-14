import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Kbd",
  slug: "kbd",
  kind: "core",
  group: "Data display",
  summary: "A keyboard key or shortcut.",
  use: ["Documenting a shortcut next to the action it triggers"],
  avoid: ["Inline code: use <code>"],
  parts: [
    { name: "Kbd", slot: "kbd", description: "One key." },
    { name: "KbdGroup", slot: "kbd-group", description: "A chord of keys." },
  ],
  variants: [],
  props: [],
  states: [],
  tokens: ["card", "foreground", "input"],
  motion: [],
  accessibility: { keyboard: [], notes: ["Write the key name for screen readers when the glyph is ambiguous: <Kbd aria-label=\"Command\">⌘</Kbd>."] },
  registryDependencies: ["utils", "icon"],
  dependencies: [],
  example: `<KbdGroup><Kbd aria-label="Command">⌘</Kbd><Kbd>K</Kbd></KbdGroup>`,
});
