import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Embed block",
  slug: "embed-block",
  kind: "core",
  group: "Editor",
  summary:
    "A YouTube, Vimeo or X post, or any link as a bookmark card, from a URL; third-party frames wait behind a consent placeholder and load sandboxed with privacy-enhanced URLs.",
  use: [
    "Videos and posts inside an article",
    "Bookmark cards for links, with titles your server resolves (oEmbed or Open Graph)",
  ],
  avoid: [
    "Your own videos or a playlist of them: use Video",
    "Arbitrary embed HTML: Kairos never renders third-party HTML, only iframe URLs",
  ],
  parts: [
    {
      name: "EmbedBlock",
      slot: "embed-block",
      description:
        "data-provider youtube|vimeo|x|link, data-state empty|consent|loaded|bookmark|loading.",
    },
    {
      name: "(consent)",
      slot: "embed-block-consent",
      description: "What loads and from whom, Load button, remember checkbox.",
    },
    {
      name: "EmbedExtension",
      slot: "(extension)",
      description:
        "Tiptap node `embed`; a pasted provider link on an empty line becomes an embed.",
    },
  ],
  variants: [],
  props: [
    {
      name: "url",
      type: "string | null",
      description: "Empty shows a URL field when editable.",
    },
    {
      name: "metadata",
      type: "EmbedMetadata",
      description:
        "title, description, thumbnail, siteName, favicon, embedUrl, aspectRatio.",
    },
    {
      name: "consent",
      type: '"ask" | "granted"',
      default: '"ask"',
      description:
        "Ask first, or load at once (when the reader already agreed site-wide).",
    },
    {
      name: "onConsent",
      type: "(provider, remember) => void",
      description: "Persist the reader's choice.",
    },
    {
      name: "parseEmbedUrl",
      type: "(url) => ParsedEmbed",
      description: "Provider, privacy-enhanced iframe URL, aspect ratio.",
    },
    {
      name: "resolve (extension option)",
      type: "EmbedResolver",
      description: "Your server lookup for link previews.",
    },
    { name: "labels", type: "Partial<EmbedBlockLabels>", description: "Every string, for translation: link form, remove, frameTitle(provider, title), consent(provider, kind), load(kind), alwaysLoad(provider), loaded announcement, loading preview. Also an option of EmbedExtension. Defaults in defaultEmbedBlockLabels." },
  ],
  states: ["data-provider", "data-state", "aria-busy"],
  tokens: [
    "ink",
    "ink-foreground",
    "card",
    "border",
    "foreground",
    "muted-foreground",
    "ring",
    "radius-2xl",
  ],
  motion: ["hover", "press"],
  accessibility: {
    keyboard: [
      {
        keys: "Tab",
        action:
          "Reaches Load, the remember checkbox, the source link and Remove",
      },
      {
        keys: "Enter",
        action: "Embeds the pasted URL (empty state)",
      },
    ],
    notes: [
      'Iframes get a title ("YouTube: …") and lazy loading.',
      "Sandbox: allow-scripts allow-same-origin allow-presentation allow-popups.",
      "The source link is always shown under the frame.",
    ],
  },
  registryDependencies: ["utils", "announce", "button", "checkbox", "input"],
  dependencies: ["@tiptap/react", "@tiptap/pm", "lucide-react"],
  example:
    '<EmbedBlock url="https://www.youtube.com/watch?v=dQw4w9WgXcQ" metadata={{ title: "Launch talk" }} />',
});
