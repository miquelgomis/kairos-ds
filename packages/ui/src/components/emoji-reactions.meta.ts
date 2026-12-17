import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Emoji reactions",
  slug: "emoji-reactions",
  kind: "core",
  group: "Actions",
  summary:
    "Slack- and GitHub-style reaction pills under a message or comment: counts, your reactions in pink, a tooltip naming who reacted, optimistic toggles with rollback, an overflow and an add button that opens the emoji picker.",
  use: ["Reactions on chat messages, comments, posts and agent answers", "Lightweight acknowledgement in back-office threads (\"👀 looking\", \"✅ done\")"],
  avoid: ["Rating an answer: use Feedback (thumbs) or Rating variant emoji", "A single like: use a toggle or ConfettiButton"],
  parts: [
    { name: "EmojiReactions", slot: "emoji-reactions", description: "Root; role group; data-size." },
    { name: "(internal)", slot: "emoji-reactions-pill", description: "One reaction: a toggle button (aria-pressed); data-state on | off." },
    { name: "(internal)", slot: "emoji-reactions-more", description: "\"+n\": opens the hidden reactions." },
    { name: "(internal)", slot: "emoji-reactions-overflow", description: "Popover with the hidden pills." },
    { name: "(internal)", slot: "emoji-reactions-add", description: "Add-reaction button; opens EmojiPickerPopover." },
  ],
  variants: [{ name: "size", values: ["sm", "md"], default: "md" }],
  props: [
    { name: "reactions / defaultReactions", type: "Reaction[]", description: "{ emoji, count, reacted?, users?, src?, label? }. Controlled or not." },
    { name: "onReactionsChange", type: "(reactions) => void", description: "The next list on every change, optimistic ones included." },
    { name: "onToggle", type: "(emoji, reacted, reaction) => void | Promise", description: "Persist a toggle. The pill updates at once; a rejected promise rolls it back and announces it." },
    { name: "currentUser", type: "string", default: "\"You\"", description: "Name added to users when the person reacts." },
    { name: "max", type: "number", default: "8", description: "Pills before the \"+n\" overflow." },
    { name: "namesShown", type: "number", default: "3", description: "Names in the tooltip before \"and n others\"." },
    { name: "addable / addIcon", type: "boolean / ReactNode", default: "true", description: "The add button and its icon (any source; default lucide SmilePlus)." },
    { name: "pickerProps", type: "EmojiPickerProps", description: "Passed to the picker (custom emoji, categories, labels)." },
    { name: "burst", type: "boolean", default: "false", description: "A small burst of the emoji (confetti with a text shape) when someone reacts. Follows motion tiers: off draws nothing." },
    { name: "disabled", type: "boolean", description: "Read-only reactions." },
    { name: "labels", type: "Partial<EmojiReactionsLabels>", description: "Every string, including the tooltip sentence (gets names, others and the locale)." },
  ],
  states: ["data-state (on | off)", "aria-pressed", "data-size"],
  tokens: ["card", "border", "foreground", "accent", "highlight", "highlight-foreground", "input", "muted-foreground", "popover", "ring", "z-popover"],
  motion: ["press", "hover", "popover enter/exit", "confetti pop (optional)"],
  accessibility: {
    role: "group of toggle buttons",
    keyboard: [
      { keys: "Tab", action: "Move between reactions, the overflow and the add button" },
      { keys: "Enter / Space", action: "Toggle your reaction; on the add button, open the picker" },
      { keys: "Escape", action: "Close the picker or the overflow; focus returns to its button" },
    ],
    notes: [
      "Each pill is named \"thumbs up: 4 reactions, including you\" and exposes aria-pressed.",
      "The tooltip (\"Ana, Leo, and 3 others reacted with thumbs up\") is built with Intl.ListFormat and Intl.PluralRules in the LocaleProvider locale; counts use compact notation (1.2K).",
      "Every change is announced (\"Reacted with thumbs up\", \"Removed thumbs up reaction\"), and a failed save says it was undone.",
      "Your own reactions use the highlight pill: a reaction is something a person does.",
    ],
  },
  registryDependencies: ["utils", "announce", "format", "surface", "confetti", "emoji", "emoji-picker", "locale-provider", "tooltip"],
  dependencies: ["radix-ui", "lucide-react"],
  example: `<EmojiReactions\n  defaultReactions={[\n    { emoji: "👍", count: 4, reacted: true, users: ["You", "Ana", "Leo"], label: "thumbs up" },\n    { emoji: "🎉", count: 2, users: ["Marta", "Joan"], label: "party popper" },\n  ]}\n  onToggle={(emoji, reacted) => api.react(messageId, emoji, reacted)}\n/>`,
});
