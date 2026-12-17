import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Emoji shortcode autocomplete",
  slug: "emoji-shortcode-autocomplete",
  kind: "core",
  group: "Inputs",
  summary:
    "Type \":smi\" in any input or textarea and pick an emoji from a list at the caret; a complete \":tada:\" turns into 🎉 by itself. A component that wraps your field, and a hook for your own list.",
  use: ["Chat and comment composers", "The prompt input of an agent", "Any plain text field where people type Slack-style shortcodes"],
  avoid: ["Rich text editors with their own suggestion system: use its extension (Tiptap)", "Browsing emoji visually: use EmojiPicker"],
  parts: [
    { name: "EmojiShortcodeAutocomplete", slot: "(your field)", description: "Wraps one input or textarea (Slot); adds the handlers and ARIA, and data-emoji-shortcodes open | closed." },
    { name: "EmojiShortcodeList", slot: "emoji-shortcode-list", description: "The listbox, fixed at the caret in a portal; data-side bottom | top." },
    { name: "(internal)", slot: "emoji-shortcode-option", description: "One suggestion: glyph, name, :shortcode:; data-highlighted." },
    { name: "useEmojiShortcodes", slot: "(hook)", description: "State and field props, for a custom list." },
  ],
  variants: [],
  props: [
    { name: "children", type: "ReactElement", description: "One input or textarea: Input, Textarea, PromptInputTextarea or your own. It keeps its ref and onChange." },
    { name: "minChars", type: "number", default: "2", description: "Characters after \":\" before the list opens." },
    { name: "limit", type: "number", default: "8", description: "Suggestions shown." },
    { name: "insert", type: "\"emoji\" | \"shortcode\"", default: "\"emoji\"", description: "Insert the glyph, or keep \":shortcode:\" text (for Markdown that renders it later)." },
    { name: "autoReplace", type: "boolean", default: "true", description: "Turn a complete \":name:\" into its glyph as the closing colon is typed." },
    { name: "skinTone", type: "0–5", description: "Tone of inserted glyphs. Default: the stored picker preference." },
    { name: "custom", type: "CustomEmoji[]", description: "Custom emoji appear in suggestions and insert as \":id:\"." },
    { name: "data / maxVersion / noHistory", type: "…", description: "As in EmojiPicker. The built-in data loads when the field first gets focus." },
    { name: "onInsert", type: "({ item, text }) => void", description: "After every insert." },
    { name: "listLabel / listClassName", type: "string", description: "Name and class of the list." },
    { name: "labels", type: "Partial<EmojiShortcodeLabels>", description: "Every string, for translation: the list name (listLabel wins) and the suggestions / inserted announcements. Also an option of useEmojiShortcodes. Defaults in defaultEmojiShortcodeLabels." },
  ],
  states: ["data-emoji-shortcodes (open | closed)", "data-highlighted", "data-side"],
  tokens: ["popover", "popover-foreground", "border", "accent", "accent-foreground", "muted-foreground", "z-popover"],
  motion: ["popover enter"],
  accessibility: {
    role: "textbox with aria-autocomplete=list controlling a listbox",
    keyboard: [
      { keys: ":", action: "Start a shortcode; the list opens after two more characters" },
      { keys: "ArrowDown / ArrowUp", action: "Move through suggestions (wraps)" },
      { keys: "Enter / Tab", action: "Insert the highlighted emoji" },
      { keys: "Escape", action: "Dismiss the list for this shortcode (does not close a surrounding dialog)" },
    ],
    notes: [
      "The field keeps focus; aria-activedescendant points at the highlighted option and aria-controls at the list.",
      "The count of suggestions and every insert are announced.",
      "Inserts go through setRangeText and an input event, so React onChange, controlled values and native undo keep working.",
      "It ignores times and URLs (\"10:30\", \"https://\"): a shortcode starts at the beginning of the text or after a space or bracket.",
    ],
  },
  registryDependencies: ["utils", "announce", "slot", "surface", "emoji", "emoji-core"],
  dependencies: [],
  example: `<EmojiShortcodeAutocomplete>\n  <Textarea placeholder="Write a comment. Try :tada" />\n</EmojiShortcodeAutocomplete>\n\n<PromptInput onSubmit={send}>\n  <EmojiShortcodeAutocomplete>\n    <PromptInputTextarea />\n  </EmojiShortcodeAutocomplete>\n</PromptInput>`,
});
