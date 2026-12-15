import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Word count",
  slug: "word-count",
  kind: "core",
  group: "Editor",
  summary:
    "Words, characters and reading time for a draft or an editor, with an optional character limit that warns before it is reached; counts any script through Intl.Segmenter.",
  use: [
    "The footer of an editor",
    "Meta descriptions, excerpts, essays with a limit",
    "A detailed stats block in a post sidebar",
  ],
  avoid: ["Numeric input limits: use maxLength with Field"],
  parts: [
    {
      name: "WordCount",
      slot: "word-count",
      description:
        "data-variant inline|detailed, data-status none|ok|near|over.",
    },
    {
      name: "(meter)",
      slot: "word-count-meter",
      description: "role=meter for characters used.",
    },
  ],
  variants: [
    {
      name: "variant",
      values: ["inline", "detailed"],
      default: "inline",
    },
  ],
  props: [
    {
      name: "editor",
      type: "Editor | null",
      description: "Live counts from an editor (or the one in context).",
    },
    {
      name: "text",
      type: "string",
      description: "Or count this text.",
    },
    {
      name: "limit",
      type: "number",
      description: "Character limit.",
    },
    {
      name: "warnAt",
      type: "number",
      default: "0.9",
      description: "Fraction where the warning starts.",
    },
    {
      name: "wordsPerMinute",
      type: "number",
      default: "238",
      description: "Reading speed.",
    },
    {
      name: "show",
      type: '("words" | "characters" | "readingTime")[]',
      default: "all",
      description: "What to show.",
    },
    {
      name: "countWords / countCharacters / readingMinutes",
      type: "functions",
      description: "The same maths for your own UI.",
    },
    { name: "labels", type: "Partial<WordCountLabels>", description: "Every string, for translation and plurals: words, characters, readingTime and the announcements get (count, formatted); numbers follow the locale." },
  ],
  states: ["data-status", "data-variant"],
  tokens: [
    "muted-foreground",
    "foreground",
    "warning",
    "destructive",
    "radius-full",
  ],
  motion: ["layout"],
  accessibility: {
    role: "meter (limit)",
    keyboard: [],
    notes: [
      'Crossing the warning and the limit is announced ("20 characters left").',
      "Numbers use the locale's digits and separators.",
    ],
  },
  registryDependencies: [
    "utils",
    "announce",
    "format",
    "locale-provider",
    "editor-context",
  ],
  dependencies: [],
  example:
    '<WordCount text={excerpt} limit={300} />\n<WordCount editor={editor} variant="detailed" />',
});
