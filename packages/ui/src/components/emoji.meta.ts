import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Emoji",
  slug: "emoji",
  kind: "core",
  group: "Data display",
  summary:
    "One emoji drawn the same way everywhere, with a text alternative when it means something; also the shared base of the emoji picker, reactions and shortcode autocomplete (provider, data loading, preferences).",
  use: [
    "An emoji that carries meaning in running text or a status (role img with a label)",
    "An emoji avatar for a channel, a workspace or a bot (variant tile)",
    "Setting an image set, a version cap, custom emoji or localised data once for every emoji component (EmojiProvider)",
  ],
  avoid: [
    "Icons for actions or navigation: use an icon (lucide or your set)",
    "People: use Avatar",
  ],
  parts: [
    { name: "Emoji", slot: "emoji", description: "The glyph or image; data-variant plain | tile, data-size, data-image when drawn from an image." },
    { name: "(internal)", slot: "emoji-image", description: "The <img> when an image set or a custom emoji is used." },
    { name: "EmojiProvider", slot: "(none)", description: "Context: data, imageUrl, maxVersion, storageKey, custom. Renders no element." },
  ],
  variants: [
    { name: "variant", values: ["plain", "tile"], default: "plain", description: "tile puts the glyph on the round raised disc avatars use." },
    { name: "size", values: ["inherit", "sm", "md", "lg", "xl"], default: "inherit", description: "inherit follows the surrounding text; sm to xl come from the type scale (tile: 24, 32, 40, 56px)." },
  ],
  props: [
    { name: "emoji", type: "string", description: "The glyph, e.g. \"🎉\"." },
    { name: "label", type: "string", description: "Text alternative. Without it the emoji is decorative (aria-hidden)." },
    { name: "src", type: "string", description: "An image instead of a glyph (custom emoji)." },
    { name: "imageUrl", type: "string | (native) => string", description: "Image set template, \"{code}\" becomes \"1f389\". No default: nothing is hotlinked unless you pass one. Falls back to the glyph if the image fails." },
    { name: "asChild", type: "boolean", default: "false", description: "Render your own element with the emoji's props." },
    { name: "EmojiProvider data", type: "EmojiData | () => Promise<EmojiData>", description: "Replace the built-in data (localised CLDR names via fromEmojibase, or fromEmojiMart)." },
    { name: "EmojiProvider maxVersion", type: "number", default: "15", description: "Hide emoji newer than this Emoji version, which older systems draw as boxes." },
    { name: "EmojiProvider storageKey", type: "string", default: "\"kairos-emoji\"", description: "localStorage key for recent, frequent and skin tone." },
    { name: "EmojiProvider custom", type: "CustomEmoji[]", description: "Image emoji ({ id, name, src, keywords }) offered by every picker and autocomplete inside." },
  ],
  states: ["data-variant", "data-size", "data-image"],
  tokens: ["raised", "foreground"],
  motion: [],
  accessibility: {
    role: "img (with label) / none (decorative)",
    keyboard: [],
    notes: [
      "With label: role=\"img\" and aria-label. Without: aria-hidden, so screen readers do not read \"party popper\" in the middle of a sentence.",
      "Glyphs use the platform colour emoji font first (Apple, Segoe UI, Noto), overridable with --font-kairos-emoji.",
      "Data: Unicode emoji-test.txt (Emoji 18.0) and CLDR English annotations, Unicode License v3 (https://www.unicode.org/license.txt). ~1,900 emoji, about 36 kB gzipped, loaded by dynamic import only when a picker or autocomplete needs it.",
      "A data loader that rejects ends in an error state (useEmojiDataState: status, error, retry) instead of loading forever; a failed built-in import is not cached, so the next picker tries again.",
      "Recent, frequent and skin tone are read with useSyncExternalStore: the server renders defaults, the client reads localStorage after hydration.",
    ],
  },
  registryDependencies: ["utils", "slot", "emoji-core"],
  dependencies: ["class-variance-authority"],
  example: `<p>Shipped <Emoji emoji="🚀" label="rocket" /> on Friday.</p>\n<Emoji emoji="🎉" size="lg" label="Party popper" />\n<Emoji emoji="🛠️" variant="tile" size="lg" label="Tools channel" />\n\n<EmojiProvider maxVersion={15.1} custom={[{ id: "acme", name: "Acme", src: "/emoji/acme.png" }]}>\n  {children}\n</EmojiProvider>`,
});
