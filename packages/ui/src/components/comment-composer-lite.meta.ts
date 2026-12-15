import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Comment composer lite",
  slug: "comment-composer-lite",
  kind: "core",
  group: "Editor",
  summary:
    "The small editor of comment boxes and replies: bold, italic, link and mentions, Markdown shortcuts, Mod+Enter to post, Escape to cancel; grows with its text.",
  use: [
    "Comments, replies, reviews and chat-like threads with light formatting",
    "It is the comment composer: there is no separate heavier CommentComposer. It ships in the @kairos-ds/ui/editor entry because it runs on the RichTextEditor (Tiptap) engine",
  ],
  avoid: [
    "Long-form writing: use RichTextEditor",
    "Plain text without formatting, or no Tiptap in the bundle: use Textarea",
    "Reviews with a star rating: use ReviewComposer; replies from a business to a review: use ReviewReply",
  ],
  parts: [
    {
      name: "CommentComposerLite",
      slot: "comment-composer-lite",
      description: "Avatar, editor box, small toolbar and submit.",
    },
  ],
  variants: [],
  props: [
    { name: "labels", type: "Partial<CommentComposerLiteLabels>", description: "Every string, for translation: label, placeholder and submit (the props of those names still win), cancel, formatting, shortcutHint(shortcut), and the posted/not posted messages. Defaults in defaultCommentComposerLiteLabels." },
    {
      name: "onSubmit",
      type: "({ html, json, markdown, text }) => Promise<void> | void",
      description:
        "Resolve to clear; reject to keep the text and show the error.",
    },
    {
      name: "onCancel",
      type: "() => void",
      description: "Cancel button and Escape.",
    },
    {
      name: "mentions",
      type: "MentionSource[]",
      description: '"@" people.',
    },
    {
      name: "placeholder / label / submitLabel",
      type: "string",
      description: "Copy.",
    },
    {
      name: "characterLimit",
      type: "number",
      description: "Hard limit.",
    },
    {
      name: "avatar",
      type: "ReactNode",
      description: "The writer.",
    },
    {
      name: "defaultValue",
      type: "string (HTML)",
      description: "For editing an existing comment.",
    },
  ],
  states: ["data-disabled", "aria-busy (submit)"],
  tokens: [
    "card",
    "input",
    "ring",
    "foreground",
    "muted-foreground",
    "primary",
    "destructive",
    "radius-lg",
  ],
  motion: ["press"],
  accessibility: {
    role: "textbox",
    keyboard: [
      {
        keys: "Mod+Enter",
        action: "Posts",
      },
      {
        keys: "Escape",
        action: "Cancels (when onCancel is set)",
      },
      {
        keys: "Mod+B / Mod+I / Mod+K",
        action: "Bold, italic, link",
      },
      {
        keys: "@",
        action: "Mentions",
      },
    ],
    notes: [
      "The submit button has aria-keyshortcuts; the hint is visible from sm up.",
      "Posting and failures are announced.",
    ],
  },
  registryDependencies: [
    "utils",
    "announce",
    "button",
    "tooltip",
    "editor-toolbar",
    "mention-picker",
    "rich-text-editor",
  ],
  dependencies: ["radix-ui", "@tiptap/react", "lucide-react"],
  example:
    '<CommentComposerLite\n  avatar={<Avatar><AvatarFallback>AL</AvatarFallback></Avatar>}\n  mentions={[{ char: "@", label: "People", items: searchPeople }]}\n  onSubmit={(c) => api.comment(c.html)}\n/>',
});
