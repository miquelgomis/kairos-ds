"use client";

import { matchesAccept, RASTER_IMAGE_TYPES } from "../lib/files.ts";
import * as React from "react";
import {
  Editor,
  EditorContent,
  Extension,
  type AnyExtension,
  type EditorOptions,
  type FocusPosition,
  type JSONContent,
} from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { CharacterCount, Placeholder } from "@tiptap/extensions";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import {
  Table,
  TableCell,
  TableHeader,
  TableRow,
} from "@tiptap/extension-table";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import {
  Bold,
  Clapperboard,
  Code,
  Heading1,
  Heading2,
  Heading3,
  Heading4,
  ImagePlus,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  ListTodo,
  Minus,
  Pilcrow,
  Redo2,
  SquareCode,
  Strikethrough,
  Table as TableIcon,
  TextQuote,
  Underline,
  Undo2,
} from "lucide-react";
import { sanitizeImageSrc, sanitizeUrl } from "../lib/url.ts";
import { cn } from "../lib/cn.ts";
import { EditorContext, formatShortcut, useEditorFromContext, useEditorSelector as useEditorSelectorBase } from "../lib/editor-context.ts";
import { proseVariants } from "./prose.tsx";
import { EditorToolbar } from "./editor-toolbar.tsx";
import { EditorBubbleMenu } from "./editor-bubble-menu.tsx";
import { EditorLinkPopover } from "./link-editor.tsx";
import {
  SlashCommand,
  defaultSlashCommandItems,
  type SlashCommandItem,
} from "./slash-command-menu.tsx";
import {
  createMentionExtension,
  type MentionSource,
} from "./mention-picker.tsx";
import {
  ImageBlockExtension,
  type EditorImageBlockLabels,
  type ImageUploadHandler,
} from "./editor-image-block.tsx";
import {
  EmbedExtension,
  parseEmbedUrl,
  type EmbedBlockLabels,
  type EmbedResolver,
} from "./embed-block.tsx";
import { WordCount, countCharacters, type WordCountLabels } from "./word-count.tsx";
import { useFieldControl } from "./field.tsx";

export type { Editor, JSONContent } from "@tiptap/react";

/* -------------------------------------------------------------------------------------------------
 * Features
 * -----------------------------------------------------------------------------------------------*/

export type EditorHeadingLevel = 1 | 2 | 3 | 4;

/** What the writing surface allows. Everything is on by default; turn off what a field should not offer. */
export interface EditorFeatures {
  /** Heading levels offered. `false` for none. Default [2, 3, 4]: the title is H1. */
  headings: readonly EditorHeadingLevel[] | false;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  code: boolean;
  link: boolean;
  bulletList: boolean;
  orderedList: boolean;
  taskList: boolean;
  blockquote: boolean;
  codeBlock: boolean;
  horizontalRule: boolean;
  image: boolean;
  embed: boolean;
  table: boolean;
  /** Typing `# `, `- `, `1. `, `> `, ``` and `**bold**` converts to formatting. */
  markdownShortcuts: boolean;
  /** Plain-text paste that looks like Markdown is converted. */
  markdownPaste: boolean;
}

export const defaultEditorFeatures: EditorFeatures = {
  headings: [2, 3, 4],
  bold: true,
  italic: true,
  underline: true,
  strike: true,
  code: true,
  link: true,
  bulletList: true,
  orderedList: true,
  taskList: true,
  blockquote: true,
  codeBlock: true,
  horizontalRule: true,
  image: true,
  embed: true,
  table: true,
  markdownShortcuts: true,
  markdownPaste: true,
};

/** Bold, italic, link and lists: what a comment or a short description needs. */
export const minimalEditorFeatures: EditorFeatures = {
  ...defaultEditorFeatures,
  headings: false,
  underline: false,
  taskList: false,
  codeBlock: false,
  horizontalRule: false,
  image: false,
  embed: false,
  table: false,
};

export function resolveFeatures(
  features?: Partial<EditorFeatures>
): EditorFeatures {
  return { ...defaultEditorFeatures, ...features };
}

/* -------------------------------------------------------------------------------------------------
 * Per-editor handlers (link popover, image picker), reachable from commands and shortcuts
 * -----------------------------------------------------------------------------------------------*/

export interface EditorHandlers {
  openLinkEditor?: () => void;
  pickImage?: () => void;
}

const handlers = new WeakMap<Editor, EditorHandlers>();

/** Handlers the surrounding EditorRoot registered for this editor. */
export function getEditorHandlers(editor: Editor): EditorHandlers {
  let h = handlers.get(editor);
  if (!h) {
    h = {};
    handlers.set(editor, h);
  }
  return h;
}

/* -------------------------------------------------------------------------------------------------
 * Commands: one registry shared by the toolbar, the bubble menu and the slash menu
 * -----------------------------------------------------------------------------------------------*/

export type EditorCommandId =
  | "paragraph"
  | "heading1"
  | "heading2"
  | "heading3"
  | "heading4"
  | "bold"
  | "italic"
  | "underline"
  | "strike"
  | "code"
  | "link"
  | "bulletList"
  | "orderedList"
  | "taskList"
  | "blockquote"
  | "codeBlock"
  | "horizontalRule"
  | "image"
  | "embed"
  | "table"
  | "undo"
  | "redo";

export interface EditorCommand {
  id: string;
  label: string;
  /** One line for the slash menu. */
  description?: string;
  /** Any icon: lucide, an inline SVG, an icon-font span, an <img>. */
  icon?: React.ReactNode;
  /** Keys as written on a keyboard: ["Mod", "B"]. Mod is ⌘ on Apple, Ctrl elsewhere. */
  shortcut?: readonly string[];
  /** The Markdown a writer can type instead, shown in the slash menu. */
  markdown?: string;
  /** Extra words the slash menu matches. */
  keywords?: readonly string[];
  isActive?: (editor: Editor) => boolean;
  isDisabled?: (editor: Editor) => boolean;
  run: (editor: Editor) => void;
}

/** English names and slash-menu descriptions of the built-in commands; RichTextEditor `labels.commands` translates them. */
export const defaultEditorCommandLabels: Record<EditorCommandId, { label: string; description?: string }> = {
  paragraph: { label: "Text", description: "Plain paragraph" },
  heading1: { label: "Heading 1", description: "Page title size" },
  heading2: { label: "Heading 2", description: "Section heading" },
  heading3: { label: "Heading 3", description: "Subsection heading" },
  heading4: { label: "Heading 4", description: "Small group heading" },
  bold: { label: "Bold" },
  italic: { label: "Italic" },
  underline: { label: "Underline" },
  strike: { label: "Strikethrough" },
  code: { label: "Inline code" },
  link: { label: "Link", description: "Add a web address" },
  bulletList: { label: "Bulleted list", description: "A simple list" },
  orderedList: { label: "Numbered list", description: "Steps in order" },
  taskList: { label: "Checklist", description: "Tasks with checkboxes" },
  blockquote: { label: "Quote", description: "Set a passage apart" },
  codeBlock: { label: "Code block", description: "Monospaced, keeps spacing" },
  horizontalRule: { label: "Divider", description: "A break between sections" },
  image: { label: "Image", description: "Upload or link a picture" },
  embed: { label: "Embed", description: "YouTube, Vimeo, X or any link" },
  table: { label: "Table", description: "Rows and columns" },
  undo: { label: "Undo" },
  redo: { label: "Redo" },
};

const ico = (
  Icon: React.ComponentType<{ "aria-hidden"?: boolean; strokeWidth?: number }>
) => <Icon aria-hidden strokeWidth={1.75} />;

const headingCommand = (
  level: EditorHeadingLevel,
  icon: React.ReactNode
): EditorCommand => ({
  id: `heading${level}`,
  label: defaultEditorCommandLabels[`heading${level}`].label,
  description: defaultEditorCommandLabels[`heading${level}`].description,
  icon,
  shortcut: ["Mod", "Alt", String(level)],
  markdown: `${"#".repeat(level)} `,
  keywords: ["title", "h" + level],
  isActive: (e) => e.isActive("heading", { level }),
  run: (e) => e.chain().focus().toggleHeading({ level }).run(),
});

/** Every built-in command, keyed by id. Reuse them in your own toolbars and menus. */
export const editorCommands: Record<EditorCommandId, EditorCommand> = {
  paragraph: {
    id: "paragraph",
    label: defaultEditorCommandLabels.paragraph.label,
    description: defaultEditorCommandLabels.paragraph.description,
    icon: ico(Pilcrow),
    shortcut: ["Mod", "Alt", "0"],
    keywords: ["paragraph", "body", "normal"],
    isActive: (e) => e.isActive("paragraph"),
    run: (e) => e.chain().focus().setParagraph().run(),
  },
  heading1: headingCommand(1, ico(Heading1)),
  heading2: headingCommand(2, ico(Heading2)),
  heading3: headingCommand(3, ico(Heading3)),
  heading4: headingCommand(4, ico(Heading4)),
  bold: {
    id: "bold",
    label: defaultEditorCommandLabels.bold.label,
    icon: ico(Bold),
    shortcut: ["Mod", "B"],
    markdown: "**text**",
    isActive: (e) => e.isActive("bold"),
    isDisabled: (e) => !e.can().chain().focus().toggleBold().run(),
    run: (e) => e.chain().focus().toggleBold().run(),
  },
  italic: {
    id: "italic",
    label: defaultEditorCommandLabels.italic.label,
    icon: ico(Italic),
    shortcut: ["Mod", "I"],
    markdown: "_text_",
    isActive: (e) => e.isActive("italic"),
    isDisabled: (e) => !e.can().chain().focus().toggleItalic().run(),
    run: (e) => e.chain().focus().toggleItalic().run(),
  },
  underline: {
    id: "underline",
    label: defaultEditorCommandLabels.underline.label,
    icon: ico(Underline),
    shortcut: ["Mod", "U"],
    isActive: (e) => e.isActive("underline"),
    isDisabled: (e) => !e.can().chain().focus().toggleUnderline().run(),
    run: (e) => e.chain().focus().toggleUnderline().run(),
  },
  strike: {
    id: "strike",
    label: defaultEditorCommandLabels.strike.label,
    icon: ico(Strikethrough),
    shortcut: ["Mod", "Shift", "S"],
    markdown: "~~text~~",
    isActive: (e) => e.isActive("strike"),
    isDisabled: (e) => !e.can().chain().focus().toggleStrike().run(),
    run: (e) => e.chain().focus().toggleStrike().run(),
  },
  code: {
    id: "code",
    label: defaultEditorCommandLabels.code.label,
    icon: ico(Code),
    shortcut: ["Mod", "E"],
    markdown: "`code`",
    isActive: (e) => e.isActive("code"),
    isDisabled: (e) => !e.can().chain().focus().toggleCode().run(),
    run: (e) => e.chain().focus().toggleCode().run(),
  },
  link: {
    id: "link",
    label: defaultEditorCommandLabels.link.label,
    description: defaultEditorCommandLabels.link.description,
    icon: ico(LinkIcon),
    shortcut: ["Mod", "K"],
    keywords: ["url", "href", "anchor"],
    isActive: (e) => e.isActive("link"),
    run: (e) => {
      const open = getEditorHandlers(e).openLinkEditor;
      if (open) open();
      else {
        const url =
          typeof window !== "undefined"
            ? window.prompt(
                getEditorLabels(e).linkPrompt,
                e.getAttributes("link").href ?? "https://"
              )
            : null;
        if (url)
          e.chain()
            .focus()
            .extendMarkRange("link")
            .setLink({ href: url })
            .run();
      }
    },
  },
  bulletList: {
    id: "bulletList",
    label: defaultEditorCommandLabels.bulletList.label,
    description: defaultEditorCommandLabels.bulletList.description,
    icon: ico(List),
    shortcut: ["Mod", "Shift", "8"],
    markdown: "- ",
    keywords: ["unordered", "bullets", "ul"],
    isActive: (e) => e.isActive("bulletList"),
    run: (e) => e.chain().focus().toggleBulletList().run(),
  },
  orderedList: {
    id: "orderedList",
    label: defaultEditorCommandLabels.orderedList.label,
    description: defaultEditorCommandLabels.orderedList.description,
    icon: ico(ListOrdered),
    shortcut: ["Mod", "Shift", "7"],
    markdown: "1. ",
    keywords: ["ordered", "numbers", "ol"],
    isActive: (e) => e.isActive("orderedList"),
    run: (e) => e.chain().focus().toggleOrderedList().run(),
  },
  taskList: {
    id: "taskList",
    label: defaultEditorCommandLabels.taskList.label,
    description: defaultEditorCommandLabels.taskList.description,
    icon: ico(ListTodo),
    shortcut: ["Mod", "Shift", "9"],
    markdown: "[ ] ",
    keywords: ["todo", "task", "checkbox"],
    isActive: (e) => e.isActive("taskList"),
    run: (e) => e.chain().focus().toggleTaskList().run(),
  },
  blockquote: {
    id: "blockquote",
    label: defaultEditorCommandLabels.blockquote.label,
    description: defaultEditorCommandLabels.blockquote.description,
    icon: ico(TextQuote),
    shortcut: ["Mod", "Shift", "B"],
    markdown: "> ",
    keywords: ["blockquote", "citation"],
    isActive: (e) => e.isActive("blockquote"),
    run: (e) => e.chain().focus().toggleBlockquote().run(),
  },
  codeBlock: {
    id: "codeBlock",
    label: defaultEditorCommandLabels.codeBlock.label,
    description: defaultEditorCommandLabels.codeBlock.description,
    icon: ico(SquareCode),
    shortcut: ["Mod", "Alt", "C"],
    markdown: "```",
    keywords: ["snippet", "pre", "fence"],
    isActive: (e) => e.isActive("codeBlock"),
    run: (e) => e.chain().focus().toggleCodeBlock().run(),
  },
  horizontalRule: {
    id: "horizontalRule",
    label: defaultEditorCommandLabels.horizontalRule.label,
    description: defaultEditorCommandLabels.horizontalRule.description,
    icon: ico(Minus),
    markdown: "---",
    keywords: ["hr", "separator", "line", "break"],
    run: (e) => e.chain().focus().setHorizontalRule().run(),
  },
  image: {
    id: "image",
    label: defaultEditorCommandLabels.image.label,
    description: defaultEditorCommandLabels.image.description,
    icon: ico(ImagePlus),
    keywords: ["picture", "photo", "upload", "media"],
    run: (e) => {
      const pick = getEditorHandlers(e).pickImage;
      if (pick) pick();
      else
        e.chain()
          .focus()
          .insertContent({ type: "imageBlock", attrs: { src: null } })
          .run();
    },
  },
  embed: {
    id: "embed",
    label: defaultEditorCommandLabels.embed.label,
    description: defaultEditorCommandLabels.embed.description,
    icon: ico(Clapperboard),
    keywords: ["video", "youtube", "vimeo", "tweet", "x", "bookmark", "oembed"],
    run: (e) =>
      e
        .chain()
        .focus()
        .insertContent({ type: "embed", attrs: { url: null } })
        .run(),
  },
  table: {
    id: "table",
    label: defaultEditorCommandLabels.table.label,
    description: defaultEditorCommandLabels.table.description,
    icon: ico(TableIcon),
    keywords: ["grid", "rows", "columns"],
    isActive: (e) => e.isActive("table"),
    isDisabled: (e) => e.isActive("table"),
    run: (e) =>
      e
        .chain()
        .focus()
        .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
        .run(),
  },
  undo: {
    id: "undo",
    label: defaultEditorCommandLabels.undo.label,
    icon: ico(Undo2),
    shortcut: ["Mod", "Z"],
    isDisabled: (e) => !e.can().undo(),
    run: (e) => e.chain().focus().undo().run(),
  },
  redo: {
    id: "redo",
    label: defaultEditorCommandLabels.redo.label,
    icon: ico(Redo2),
    shortcut: ["Mod", "Shift", "Z"],
    isDisabled: (e) => !e.can().redo(),
    run: (e) => e.chain().focus().redo().run(),
  },
};

/* -------------------------------------------------------------------------------------------------
 * Labels: every English string of the editor, for translation
 * -----------------------------------------------------------------------------------------------*/

export type EditorToolbarGroupId = "marks" | "link" | "lists" | "blocks" | "insert" | "history";
export type SlashCommandGroupId = "basic" | "media" | "advanced";

export interface RichTextEditorLabels {
  /** Accessible name of the writing surface when no `label`, `aria-label` or FieldLabel names it. */
  editor: string;
  /** Placeholder of an empty heading. */
  headingPlaceholder: (level: number) => string;
  /** Placeholder of an empty line after the first, when the slash menu is on. */
  slashHint: string;
  /** Asked by the link command when no link editor is mounted. */
  linkPrompt: string;
  /** Accessible name of the toolbar. */
  toolbar: string;
  /** Toolbar groups: their accessible names and headings in the overflow menu. */
  toolbarGroups: Record<EditorToolbarGroupId, string>;
  /** The overflow button of the toolbar. */
  moreFormatting: string;
  /** Name of the block type menu, with the current block: "Block type: Text". */
  blockType: (current: string) => string;
  /** Heading of the block type menu. */
  turnInto: string;
  /** Accessible name of the bubble menu over a selection. */
  selectionFormatting: string;
  /** Accessible name of the slash menu. */
  insertBlock: string;
  /** Slash menu headings. */
  slashGroups: Record<SlashCommandGroupId, string>;
  /** Shown when the slash query matches nothing. */
  noBlocks: (query: string) => string;
  /** Announced as the slash menu filters: "4 blocks", or none left. */
  blocksFound: (count: number) => string;
  /** Names (toolbar buttons, tooltips, menus) and slash menu descriptions of the built-in commands, by id. */
  commands: Partial<Record<EditorCommandId, { label?: string; description?: string }>>;
  /** Passed to the footer's WordCount. */
  wordCount: Partial<WordCountLabels>;
  /** Hidden text that sizes the block type button: the longest block name. */
  longestBlockType: string;
  /** EditorTableMenu, in the bubble menu inside a table. */
  table: EditorTableMenuLabels;
  /** The image block node view (ImageBlockExtension's own `labels` option wins). */
  imageBlock: Partial<EditorImageBlockLabels>;
  /** The embed block node view (EmbedExtension's own `labels` option wins). */
  embedBlock: Partial<EmbedBlockLabels>;
}

export interface EditorTableMenuLabels {
  table: string;
  addRowAbove: string;
  addRowBelow: string;
  addColumnLeft: string;
  addColumnRight: string;
  toggleHeaderRow: string;
  deleteRow: string;
  deleteColumn: string;
  deleteTable: string;
}

/** Labels as props take them: any subset, groups included. */
export type RichTextEditorLabelsInput = Partial<Omit<RichTextEditorLabels, "toolbarGroups" | "slashGroups" | "table">> & {
  table?: Partial<EditorTableMenuLabels>;
  toolbarGroups?: Partial<Record<EditorToolbarGroupId, string>>;
  slashGroups?: Partial<Record<SlashCommandGroupId, string>>;
};

export const defaultRichTextEditorLabels: RichTextEditorLabels = {
  editor: "Editor",
  headingPlaceholder: (level) => `Heading ${level}`,
  slashHint: "Type / for blocks",
  linkPrompt: "Link address",
  toolbar: "Formatting",
  toolbarGroups: { marks: "Text style", link: "Link", lists: "Lists", blocks: "Blocks", insert: "Insert", history: "History" },
  moreFormatting: "More formatting",
  blockType: (current) => `Block type: ${current}`,
  turnInto: "Turn into",
  selectionFormatting: "Selection formatting",
  insertBlock: "Insert block",
  slashGroups: { basic: "Basic blocks", media: "Media", advanced: "Advanced" },
  noBlocks: (query) => `No blocks match “${query}”.`,
  blocksFound: (count) => (count ? `${count} block${count === 1 ? "" : "s"}` : "No blocks match"),
  commands: {},
  wordCount: {},
  longestBlockType: "Heading 2",
  table: {
    table: "Table",
    addRowAbove: "Add row above",
    addRowBelow: "Add row below",
    addColumnLeft: "Add column left",
    addColumnRight: "Add column right",
    toggleHeaderRow: "Toggle header row",
    deleteRow: "Delete row",
    deleteColumn: "Delete column",
    deleteTable: "Delete table",
  },
  imageBlock: {},
  embedBlock: {},
};

/** Defaults with `labels` over them, groups merged key by key. */
export function resolveRichTextEditorLabels(labels?: RichTextEditorLabelsInput): RichTextEditorLabels {
  if (!labels) return defaultRichTextEditorLabels;
  const d = defaultRichTextEditorLabels;
  return {
    ...d,
    ...labels,
    toolbarGroups: { ...d.toolbarGroups, ...labels.toolbarGroups },
    slashGroups: { ...d.slashGroups, ...labels.slashGroups },
    commands: { ...d.commands, ...labels.commands },
    wordCount: { ...d.wordCount, ...labels.wordCount },
    table: { ...d.table, ...labels.table },
    imageBlock: { ...d.imageBlock, ...labels.imageBlock },
    embedBlock: { ...d.embedBlock, ...labels.embedBlock },
  };
}

/** A built-in command with its label and description from `labels.commands`. */
export function localizeCommand(command: EditorCommand, labels: Pick<RichTextEditorLabels, "commands">): EditorCommand {
  const own = labels.commands[command.id as EditorCommandId];
  if (!own) return command;
  return { ...command, label: own.label ?? command.label, description: own.description ?? command.description };
}

const slashGroupIds: Record<string, SlashCommandGroupId> = { "Basic blocks": "basic", Media: "media", Advanced: "advanced" };

/** Slash menu items with the built-in names, descriptions and group headings from `labels`. */
export function localizeSlashItems(items: readonly SlashCommandItem[], labels: RichTextEditorLabels): SlashCommandItem[] {
  return items.map((item) => {
    const own = labels.commands[item.id as EditorCommandId];
    const group = slashGroupIds[item.group];
    if (!own && !group) return item;
    return {
      ...item,
      label: own?.label ?? item.label,
      description: own?.description ?? item.description,
      group: group ? labels.slashGroups[group] : item.group,
    };
  });
}

const editorLabels = new WeakMap<Editor, RichTextEditorLabels>();

/** The labels the surrounding EditorRoot set for this editor (defaults without one). */
export function getEditorLabels(editor: Editor): RichTextEditorLabels {
  return editorLabels.get(editor) ?? defaultRichTextEditorLabels;
}

/** Is this command allowed by the editor's features? */
export function commandAllowed(id: string, f: EditorFeatures): boolean {
  if (id.startsWith("heading"))
    return (
      f.headings !== false &&
      f.headings.includes(Number(id.slice(7)) as EditorHeadingLevel)
    );
  const key = id as keyof EditorFeatures;
  return key in f ? Boolean(f[key]) : true;
}

export { formatShortcut };

/* -------------------------------------------------------------------------------------------------
 * Markdown in and out (no extra dependency)
 * -----------------------------------------------------------------------------------------------*/

const escapeHtml = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** Allows http(s), mailto, tel, relative and fragment URLs; refuses javascript: and friends (lib/url). */
export { sanitizeUrl };

/** A code span's content, CommonMark style: line ends become spaces; one space is stripped from each side when both have one. */
function codeSpanText(code: string): string {
  const c = code.replace(/\n/g, " ");
  return /^ [\s\S]* $/.test(c) && c.trim() ? c.slice(1, -1) : c;
}

/** `text` as a Markdown code span: the fence is longer than any backtick run inside, padded when the text starts or ends with one. */
function mdCodeSpan(text: string): string {
  const longest = Math.max(0, ...(text.match(/`+/g) ?? []).map((run) => run.length));
  const fence = "`".repeat(longest + 1);
  const pad = /^`|`$/.test(text) || /^ [\s\S]* $/.test(text) ? " " : "";
  return `${fence}${pad}${text}${pad}${fence}`;
}

function inlineMarkdownToHtml(text: string, inCell = false): string {
  const slots: string[] = [];
  const keep = (html: string) => `\u0000${slots.push(html) - 1}\u0000`;
  // Escapes and code spans in one pass, left to right: a backslash inside a code span is literal.
  let s = text.replace(
    /\\([\\`*_{}[\]()#+\-.!~|<>])|(`+)([\s\S]*?[^`])\2(?!`)/g,
    (_, c: string | undefined, _t: string | undefined, code: string | undefined) =>
      keep(c !== undefined ? escapeHtml(c) : `<code>${escapeHtml(codeSpanText(code ?? ""))}</code>`)
  );
  s = escapeHtml(s);
  // A table row is one line: its line breaks are written as <br>.
  if (inCell) s = s.replace(/&lt;br\s*\/?&gt;/gi, keep("<br>"));
  s = s.replace(
    /!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g,
    (_, alt: string, src: string, title?: string) => {
      // Images read back with the image rules (data:image is allowed), the same ones that wrote them.
      const safe = sanitizeImageSrc(src);
      return safe
        ? keep(
            `<img src="${safe}" alt="${alt}"${
              title ? ` title="${title}"` : ""
            }>`
          )
        : alt;
    }
  );
  s = s.replace(
    /\[([^\]]+)\]\(([^)\s]+)\)/g,
    (_, label: string, href: string) => {
      const safe = sanitizeUrl(href);
      return safe ? `<a href="${safe}">${label}</a>` : label;
    }
  );
  s = s.replace(
    /(^|[\s(])(https?:\/\/[^\s<]+[^\s<.,:;"')\]])/g,
    (_, pre: string, url: string) => `${pre}<a href="${url}">${url}</a>`
  );
  s = s.replace(
    /\*\*(?=\S)([\s\S]*?\S)\*\*|__(?=\S)([\s\S]*?\S)__/g,
    (_, a?: string, b?: string) => `<strong>${a ?? b}</strong>`
  );
  s = s.replace(
    /\*(?=\S)([\s\S]*?\S)\*|(^|[^\w])_(?=\S)([\s\S]*?\S)_(?!\w)/g,
    (_, a?: string, pre?: string, b?: string) =>
      a !== undefined ? `<em>${a}</em>` : `${pre}<em>${b}</em>`
  );
  s = s.replace(/~~(?=\S)([\s\S]*?\S)~~/g, "<s>$1</s>");
  s = s.replace(/ {2,}\n|\\\n/g, "<br>").replace(/\n/g, " ");
  return s.replace(
    /\u0000(\d+)\u0000/g,
    (_, i: string) => slots[Number(i)] ?? ""
  );
}

const LIST_ITEM = /^(\s*)([-*+]|\d{1,9}[.)])\s+(.*)$/;
const FENCE = /^\s*(`{3,}|~{3,})\s*([\w+-]*)/;
const TABLE_SEP = /^\s*\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)*\|?\s*$/;

function splitRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split(/(?<!\\)\|/)
    .map((c) => c.trim());
}

function isBlockStart(line: string): boolean {
  return (
    /^\s*(#{1,6}\s|>|```|~~~)/.test(line) ||
    LIST_ITEM.test(line) ||
    /^\s*(\*{3,}|-{3,}|_{3,})\s*$/.test(line)
  );
}

function blocksToHtml(lines: string[]): string {
  const out: string[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i]!;
    if (!line.trim()) {
      i++;
      continue;
    }
    const fence = FENCE.exec(line);
    if (fence) {
      const body: string[] = [];
      i++;
      // Only a fence of the same character, at least as long, with nothing after it closes the block.
      const closes = (l: string) => {
        const close = /^(`+|~+)$/.exec(l.trim());
        return !!close && close[1]![0] === fence[1]![0] && close[1]!.length >= fence[1]!.length;
      };
      while (i < lines.length && !closes(lines[i]!)) body.push(lines[i++]!);
      i++;
      out.push(
        `<pre><code${
          fence[2]! ? ` class="language-${escapeHtml(fence[2]!)}"` : ""
        }>${escapeHtml(body.join("\n"))}</code></pre>`
      );
      continue;
    }
    // a closing # run counts only after a space (CommonMark), so "C#" keeps its #
    const heading = /^\s*(#{1,6})\s+(.*?)(?:\s+#+)?\s*$/.exec(line);
    if (heading) {
      const level = Math.min(heading[1]!.length, 6);
      out.push(`<h${level}>${inlineMarkdownToHtml(heading[2]!)}</h${level}>`);
      i++;
      continue;
    }
    if (/^\s*(\*{3,}|-{3,}|_{3,})\s*$/.test(line)) {
      out.push("<hr>");
      i++;
      continue;
    }
    if (/^\s*>/.test(line)) {
      const body: string[] = [];
      while (i < lines.length && lines[i]!.trim() && /^\s*>/.test(lines[i]!))
        body.push(lines[i++]!.replace(/^\s*> ?/, ""));
      out.push(`<blockquote>${blocksToHtml(body)}</blockquote>`);
      continue;
    }
    const item = LIST_ITEM.exec(line);
    if (item) {
      const base = item[1]!.length;
      const ordered = /\d/.test(item[2]!);
      const items: { checked: boolean | null; lines: string[] }[] = [];
      while (i < lines.length) {
        const m = LIST_ITEM.exec(lines[i]!);
        if (m && m[1]!.length === base && /\d/.test(m[2]!) === ordered) {
          const task = /^\[([ xX])\]\s+(.*)$/.exec(m[3]!);
          items.push({
            checked: task ? task[1]! !== " " : null,
            lines: [task ? task[2]! : m[3]!],
          });
          i++;
          continue;
        }
        if (
          lines[i]!.trim() &&
          (lines[i]!.search(/\S/) > base ||
            (!m && !isBlockStart(lines[i]!) && items.length))
        ) {
          items[items.length - 1]!.lines.push(
            lines[i]!.slice(Math.min(lines[i]!.search(/\S/), base + 2))
          );
          i++;
          continue;
        }
        if (
          !lines[i]!.trim() &&
          items.length &&
          i + 1 < lines.length &&
          lines[i + 1]!.search(/\S/) > base
        ) {
          // A blank line inside an item separates its blocks (a loose item keeps its paragraphs).
          items[items.length - 1]!.lines.push("");
          i++;
          continue;
        }
        break;
      }
      // A list that mixes tasks and plain items becomes consecutive lists:
      // the editor's schema can't hold both kinds in one.
      let start = ordered ? Number.parseInt(item[2]!, 10) : 1;
      for (let r = 0; r < items.length; ) {
        const task = items[r]!.checked !== null;
        const run: typeof items = [];
        while (r < items.length && (items[r]!.checked !== null) === task)
          run.push(items[r++]!);
        const tag = ordered && !task ? "ol" : "ul";
        const open = task
          ? `<ul data-type="taskList">`
          : tag === "ol" && start !== 1
          ? `<ol start="${start}">`
          : `<${tag}>`;
        const body = run
          .map((it) => {
            const inner = blocksToHtml(it.lines) || "<p></p>";
            return task
              ? `<li data-type="taskItem" data-checked="${
                  it.checked ? "true" : "false"
                }">${inner}</li>`
              : `<li>${inner}</li>`;
          })
          .join("");
        out.push(`${open}${body}</${tag}>`);
        start += run.length;
      }
      continue;
    }
    if (
      line.includes("|") &&
      i + 1 < lines.length &&
      TABLE_SEP.test(lines[i + 1]!)
    ) {
      const head = splitRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i]!.includes("|") && lines[i]!.trim())
        rows.push(splitRow(lines[i++]!));
      const th = head
        .map((c) => `<th><p>${inlineMarkdownToHtml(c, true)}</p></th>`)
        .join("");
      const tr = rows
        .map(
          (r) =>
            `<tr>${head
              .map(
                (_, k) => `<td><p>${inlineMarkdownToHtml(r[k] ?? "", true)}</p></td>`
              )
              .join("")}</tr>`
        )
        .join("");
      out.push(`<table><tbody><tr>${th}</tr>${tr}</tbody></table>`);
      continue;
    }
    const bare = /^\s*(https?:\/\/\S+)\s*$/.exec(line);
    if (bare && parseEmbedUrl(bare[1]!).provider !== "link") {
      out.push(
        `<div data-type="embed" data-url="${escapeHtml(bare[1]!)}"></div>`
      );
      i++;
      continue;
    }
    const image = /^\s*!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)\s*$/.exec(
      line
    );
    if (image) {
      const src = sanitizeImageSrc(image[2]!);
      if (src) {
        out.push(
          `<figure data-type="image-block"><img src="${escapeHtml(
            src
          )}" alt="${escapeHtml(image[1]!)}">${
            image[3]! ? `<figcaption>${escapeHtml(image[3]!)}</figcaption>` : ""
          }</figure>`
        );
        i++;
        continue;
      }
    }
    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i]!.trim() &&
      (para.length === 0 || !isBlockStart(lines[i]!))
    ) {
      if (
        lines[i]!.includes("|") &&
        i + 1 < lines.length &&
        TABLE_SEP.test(lines[i + 1]!)
      )
        break;
      para.push(lines[i++]!);
    }
    out.push(`<p>${inlineMarkdownToHtml(para.join("\n"))}</p>`);
  }
  return out.join("");
}

/** CommonMark-ish Markdown (GFM tables, task lists, strikethrough) to HTML the editor understands. Raw HTML is escaped. */
export function markdownToHtml(markdown: string): string {
  return blocksToHtml(markdown.replace(/\r\n?/g, "\n").split("\n"));
}

// "<" too: Markdown renderers outside Kairos may pass raw HTML through.
const escapeMd = (s: string) => s.replace(/([\\`*_[\]~<])/g, "\\$1");
/** One line of plain text for alt, labels and titles: escaped, no line breaks. */
const mdInline = (s: unknown) => escapeMd(String(s ?? "").replace(/[\r\n]+/g, " "));
/** A link destination: only safe schemes, with the characters that would end it percent-encoded. */
const mdDestination = (url: unknown): string | null => {
  const safe = sanitizeUrl(typeof url === "string" ? url : null);
  return safe ? safe.replace(/[\s()<>]/g, (c) => encodeURIComponent(c)) : null;
};

/** `br` is how a hard break is written: a Markdown line break, or <br> inside a table row. */
function marksToMarkdown(node: JSONContent, br = "  \n"): string {
  if (node.type === "hardBreak") return br;
  if (node.type === "mention")
    return `${mdInline(node.attrs?.mentionSuggestionChar ?? "@")}${mdInline(
      node.attrs?.label ?? node.attrs?.id ?? ""
    )}`;
  if (node.type !== "text") return inlineToMarkdown(node.content, br);
  const marks = node.marks ?? [];
  const raw = node.text ?? "";
  if (marks.some((m) => m.type === "code")) {
    let code = mdCodeSpan(raw);
    for (const m of marks) {
      if (m.type === "bold") code = `**${code}**`;
      else if (m.type === "italic") code = `_${code}_`;
      else if (m.type === "strike") code = `~~${code}~~`;
    }
    const codeLink = marks.find((m) => m.type === "link");
    const codeHref = codeLink ? mdDestination(codeLink.attrs?.href) : null;
    return codeHref ? `[${code}](${codeHref})` : code;
  }
  // "**bold **" isn't read back as bold: the spaces go outside the delimiters.
  const [, lead = "", core = "", trail = ""] = /^(\s*)([\s\S]*?)(\s*)$/.exec(raw) ?? [];
  if (!core) return escapeMd(raw);
  let text = escapeMd(core);
  for (const m of marks) {
    if (m.type === "bold") text = `**${text}**`;
    else if (m.type === "italic") text = `_${text}_`;
    else if (m.type === "strike") text = `~~${text}~~`;
  }
  const link = marks.find((m) => m.type === "link");
  const href = link ? mdDestination(link.attrs?.href) : null;
  if (href) text = `[${text}](${href})`;
  return `${escapeMd(lead)}${text}${escapeMd(trail)}`;
}

function inlineToMarkdown(content: JSONContent[] | undefined, br = "  \n"): string {
  return (content ?? []).map((n) => marksToMarkdown(n, br)).join("");
}

/** A paragraph line that would read back as a heading, list item or quote gets its marker escaped. */
const escapeBlockStart = (line: string) =>
  line
    .replace(/^(\s*)([#>+-])/, "$1\\$2")
    .replace(/^(\s*\d{1,9})([.)])/, "$1\\$2");

function blockToMarkdown(node: JSONContent, indent = ""): string {
  const kids = node.content ?? [];
  switch (node.type) {
    case "doc":
      return kids
        .map((n) => blockToMarkdown(n))
        .filter((s) => s !== "")
        .join("\n\n");
    case "paragraph":
      return indent + inlineToMarkdown(kids).split("\n").map(escapeBlockStart).join("\n");
    case "heading":
      // a trailing " #" run would be read back as a closing sequence: escape it
      return `${"#".repeat(Number(node.attrs?.level ?? 2))} ${inlineToMarkdown(kids).replace(/(^|\s)(#+)$/, "$1\\$2")}`;
    case "blockquote":
      return kids
        .map((n) => blockToMarkdown(n))
        .join("\n\n")
        .split("\n")
        .map((l) => (l ? `> ${l}` : ">"))
        .join("\n");
    case "codeBlock": {
      const code = kids.map((t) => t.text ?? "").join("");
      // The fence is longer than any run of backticks in the code, so a ``` line inside doesn't close it.
      const fence = "`".repeat(Math.max(2, ...(code.match(/`+/g) ?? []).map((run) => run.length)) + 1);
      // The info string is one word (a language name); anything else could break out of the fence.
      return `${fence}${/^[\w#+.-]*$/.test(String(node.attrs?.language ?? "")) ? node.attrs?.language ?? "" : ""}\n${code}\n${fence}`;
    }
    case "horizontalRule":
      return "---";
    case "bulletList":
    case "orderedList":
    case "taskList": {
      const start = Number(node.attrs?.start ?? 1);
      return kids
        .map((item, k) => {
          const marker =
            node.type === "orderedList"
              ? `${start + k}. `
              : node.type === "taskList"
              ? `- [${item.attrs?.checked ? "x" : " "}] `
              : "- ";
          const pad = " ".repeat(marker.length);
          // Blocks of one item are apart by a blank line, so two paragraphs stay two; a nested list follows directly.
          const body = (item.content ?? [])
            .map((n, j) =>
              (j === 0 ? "" : /List$/.test(n.type ?? "") ? "\n" : "\n\n") + blockToMarkdown(n)
            )
            .join("")
            .split("\n");
          return [
            indent + marker + body[0],
            ...body.slice(1).map((l) => (l ? indent + pad + l : l)),
          ].join("\n");
        })
        .join("\n");
    }
    case "imageBlock":
    case "image": {
      const { alt, caption } = node.attrs ?? {};
      const src = sanitizeImageSrc(node.attrs?.src)?.replace(/[\s()<>]/g, (c) => encodeURIComponent(c));
      return src
        ? `![${mdInline(alt)}](${src}${
            caption ? ` "${String(caption).replace(/[\r\n]+/g, " ").replace(/"/g, "'")}"` : ""
          })`
        : "";
    }
    case "embed": {
      // A bare URL on its own line: only http(s), one line.
      const url = mdDestination(node.attrs?.url);
      return url && /^https?:\/\//i.test(url) ? url : "";
    }
    case "table": {
      const rows = kids.map((row) =>
        (row.content ?? []).map((cell) =>
          (cell.content ?? [])
            .map((p) => inlineToMarkdown(p.content, "<br>"))
            .join(" ")
            .replace(/\|/g, "\\|")
        )
      );
      if (!rows.length) return "";
      const width = Math.max(...rows.map((r) => r.length));
      const fmt = (r: string[]) =>
        `| ${Array.from({ length: width }, (_, k) => r[k] ?? "").join(
          " | "
        )} |`;
      return [
        fmt(rows[0]!),
        `| ${Array.from({ length: width }, () => "---").join(" | ")} |`,
        ...rows.slice(1).map(fmt),
      ].join("\n");
    }
    default:
      return kids.length
        ? kids.map((n) => blockToMarkdown(n, indent)).join("\n\n")
        : "";
  }
}

/** Serialise editor JSON (or an editor) to GitHub-flavoured Markdown. Underline has no Markdown form and is dropped. */
export function editorToMarkdown(source: Editor | JSONContent): string {
  const json =
    "getJSON" in source && typeof source.getJSON === "function"
      ? source.getJSON()
      : (source as JSONContent);
  return blockToMarkdown(json)
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Text of a JSON document, block by block, for counts and diffs. */
export function editorJsonToText(json: JSONContent): string {
  const walk = (n: JSONContent): string => {
    if (n.type === "text") return n.text ?? "";
    if (n.type === "mention") return `@${n.attrs?.label ?? n.attrs?.id ?? ""}`;
    if (n.type === "hardBreak") return "\n";
    const inner = (n.content ?? []).map(walk);
    const block = [
      "paragraph",
      "heading",
      "codeBlock",
      "listItem",
      "taskItem",
      "tableRow",
      "blockquote",
    ].includes(n.type ?? "");
    return block
      ? inner.join(n.type === "tableRow" ? "\t" : "") + "\n"
      : inner.join("");
  };
  return walk(json)
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/* -------------------------------------------------------------------------------------------------
 * Extensions
 * -----------------------------------------------------------------------------------------------*/

const looksLikeMarkdown = (text: string) =>
  /^(#{1,6}\s|[-*+]\s|\d+[.)]\s|>\s|```|\|.*\|)/m.test(text) ||
  /\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\)|^---$/m.test(text);

/** Plain-text paste that looks like Markdown is converted; HTML paste is left to ProseMirror. */
const MarkdownPaste = Extension.create({
  name: "kairosMarkdownPaste",
  addProseMirrorPlugins() {
    const editor = this.editor;
    return [
      new Plugin({
        key: new PluginKey("kairosMarkdownPaste"),
        props: {
          handlePaste(_view, event) {
            const data = event.clipboardData;
            if (!data || data.types.includes("text/html") || data.files.length)
              return false;
            const text = data.getData("text/plain");
            if (
              !text ||
              editor.isActive("codeBlock") ||
              !looksLikeMarkdown(text)
            )
              return false;
            editor.chain().focus().insertContent(markdownToHtml(text)).run();
            return true;
          },
        },
      }),
    ];
  },
});

/** Mod-K opens the link editor; Escape leaves the editor so the page's Tab order continues. */
const KairosKeys = Extension.create({
  name: "kairosKeys",
  addKeyboardShortcuts() {
    return {
      "Mod-k": () => {
        const open = getEditorHandlers(this.editor).openLinkEditor;
        if (!open) return false;
        open();
        return true;
      },
    };
  },
});

export interface CreateEditorExtensionsOptions {
  features?: Partial<EditorFeatures>;
  placeholder?: string;
  characterLimit?: number;
  slashCommands?: boolean | readonly SlashCommandItem[];
  mentions?: readonly MentionSource[];
  onImageUpload?: ImageUploadHandler;
  resolveEmbed?: EmbedResolver;
}

/** The Kairos extension set, configured from features. Pass the result to your own `useEditor` if you need full control. */
export function createEditorExtensions(
  options: CreateEditorExtensionsOptions = {}
): AnyExtension[] {
  const f = resolveFeatures(options.features);
  const list: AnyExtension[] = [
    StarterKit.configure({
      heading: f.headings === false ? false : { levels: [...f.headings] },
      bold: f.bold ? {} : false,
      italic: f.italic ? {} : false,
      underline: f.underline ? {} : false,
      strike: f.strike ? {} : false,
      code: f.code ? {} : false,
      bulletList: f.bulletList ? {} : false,
      orderedList: f.orderedList ? {} : false,
      blockquote: f.blockquote ? {} : false,
      codeBlock: f.codeBlock
        ? { HTMLAttributes: { spellcheck: "false" } }
        : false,
      horizontalRule: f.horizontalRule ? {} : false,
      dropcursor: { color: false, width: 2, class: "kairos-dropcursor" },
      link: f.link
        ? {
            openOnClick: false,
            autolink: true,
            linkOnPaste: true,
            defaultProtocol: "https",
            isAllowedUri: (url, ctx) =>
              ctx.defaultValidate(url) && sanitizeUrl(url) !== null,
            HTMLAttributes: {
              rel: "noopener noreferrer nofollow",
              target: null,
            },
          }
        : false,
    }),
    Placeholder.configure({
      // Read when the placeholders are drawn, so they follow the EditorRoot's labels.
      placeholder: ({ editor, node, pos }) => {
        const labels = getEditorLabels(editor as Editor);
        if (node.type.name === "heading") return labels.headingPlaceholder(Number(node.attrs.level));
        return pos === 0
          ? options.placeholder ?? ""
          : (options.slashCommands ?? true) !== false
          ? labels.slashHint
          : "";
      },
      showOnlyCurrent: true,
      includeChildren: false,
    }),
    // Characters as people count them (an emoji is one), the same count WordCount shows. Initial
    // content over the limit is kept whole and shown as over, never cut in silence; typing can't add more.
    CharacterCount.configure({
      limit: options.characterLimit ?? null,
      textCounter: countCharacters,
      autoTrim: false,
    }),
    KairosKeys,
  ];
  if (f.taskList) list.push(TaskList, TaskItem.configure({ nested: true }));
  if (f.table)
    list.push(
      Table.configure({
        resizable: false,
        HTMLAttributes: { class: "kairos-table" },
      }),
      TableRow,
      TableHeader,
      TableCell
    );
  if (f.image)
    list.push(
      ImageBlockExtension.configure({ upload: options.onImageUpload ?? null })
    );
  if (f.embed)
    list.push(
      EmbedExtension.configure({ resolve: options.resolveEmbed ?? null })
    );
  if (f.markdownPaste) list.push(MarkdownPaste);
  if (options.slashCommands !== false) {
    const items = Array.isArray(options.slashCommands)
      ? options.slashCommands
      : defaultSlashCommandItems(f);
    list.push(SlashCommand.configure({ items }));
  }
  if (options.mentions?.length)
    list.push(createMentionExtension(options.mentions));
  return list;
}

/* -------------------------------------------------------------------------------------------------
 * The hook
 * -----------------------------------------------------------------------------------------------*/

export type EditorValueFormat = "html" | "json" | "markdown";
export type EditorValue = string | JSONContent;

export interface UseRichTextEditorOptions
  extends CreateEditorExtensionsOptions {
  /** Controlled value in `format`. */
  value?: EditorValue;
  defaultValue?: EditorValue;
  /** Called on every change with the value in `format`. */
  onValueChange?: (value: EditorValue, editor: Editor) => void;
  /** Shape of `value`, `defaultValue` and `onValueChange`. Default "html". */
  format?: EditorValueFormat;
  readOnly?: boolean;
  autofocus?: FocusPosition;
  /** Accessible name of the writing surface. */
  label?: string;
  /** Id of the element that names the surface (a visible label). Wins over `label`. */
  labelledBy?: string;
  /** Id of the element that describes the surface (help text, error). */
  describedBy?: string;
  /** Sets aria-invalid on the surface. */
  invalid?: boolean;
  /** Id of the contenteditable surface (a Field's label points at it). */
  id?: string;
  /** Extra Tiptap extensions, appended. */
  extensions?: readonly AnyExtension[];
  /** Class on the contenteditable element. */
  editorClassName?: string;
  onFocus?: (editor: Editor) => void;
  onBlur?: (editor: Editor) => void;
}

/**
 * JSON documents get the same URL rules as HTML and Markdown, both read in and handed out: a link's
 * href goes through sanitizeUrl, an image src through sanitizeImageSrc, an embed url must be http(s).
 * What an app stores is then safe to render outside Kairos too. An unsafe value is dropped.
 */
function sanitizeJsonContent(node: JSONContent): JSONContent {
  const out: JSONContent = { ...node };
  if (node.attrs) {
    const attrs: Record<string, unknown> = { ...node.attrs };
    if (typeof attrs.href === "string") attrs.href = sanitizeUrl(attrs.href);
    if (typeof attrs.src === "string") attrs.src = sanitizeImageSrc(attrs.src);
    if (typeof attrs.url === "string") {
      const safe = sanitizeUrl(attrs.url);
      attrs.url = safe && /^https?:\/\//i.test(safe) ? safe : null;
    }
    out.attrs = attrs;
  }
  if (node.marks) {
    out.marks = node.marks.flatMap((mark) => {
      if (mark.type !== "link") return [mark];
      const href = sanitizeUrl(typeof mark.attrs?.href === "string" ? mark.attrs.href : null);
      return href ? [{ ...mark, attrs: { ...mark.attrs, href } }] : [];
    });
  }
  if (node.content) out.content = node.content.map(sanitizeJsonContent);
  return out;
}

function parseValue(
  value: EditorValue | undefined,
  format: EditorValueFormat
): string | JSONContent {
  if (value === undefined || value === "") return "";
  if (format === "markdown" && typeof value === "string")
    return markdownToHtml(value);
  if (typeof value === "object" && value !== null) return sanitizeJsonContent(value);
  return value;
}

function serialize(editor: Editor, format: EditorValueFormat): EditorValue {
  if (format === "json") return sanitizeJsonContent(editor.getJSON());
  if (format === "markdown") return editorToMarkdown(editor);
  return editor.isEmpty ? "" : editor.getHTML();
}

const valueKey = (v: EditorValue | undefined) =>
  v === undefined ? undefined : typeof v === "string" ? v : JSON.stringify(v);

/** Classes for the contenteditable surface: prose rhythm plus editor-only states. */
export const editorSurfaceClasses = cn(
  proseVariants({ measure: false }),
  "min-h-full outline-none [&_:is(h1,h2,h3,h4):not(.not-prose_*)]:font-display [&>:first-child]:mt-0 [&>:last-child]:mb-0",
  // placeholder on the empty block that holds the caret
  "[&_.is-empty]:before:pointer-events-none [&_.is-empty]:before:float-left [&_.is-empty]:before:h-0 [&_.is-empty]:before:text-muted-foreground [&_.is-empty]:before:content-[attr(data-placeholder)]",
  // quotes stay sans (the design language has no serif)
  "[&_blockquote:not(.not-prose_*)]:font-sans [&_blockquote:not(.not-prose_*)]:text-[1.0625em] [&_blockquote:not(.not-prose_*)]:border-foreground/25",
  // code blocks on the ink slab
  "[&_pre:not(.not-prose_*)]:rounded-xl [&_pre:not(.not-prose_*)]:border [&_pre:not(.not-prose_*)]:border-foreground/10 [&_pre:not(.not-prose_*)]:bg-ink [&_pre:not(.not-prose_*)]:text-ink-foreground [&_pre_code]:bg-transparent [&_pre_code]:p-0",
  "[&_:not(pre)>code:not(.not-prose_*)]:bg-foreground/10",
  // task lists
  "[&_ul[data-type=taskList]]:list-none [&_ul[data-type=taskList]]:pl-0",
  "[&_li[data-checked]]:flex [&_li[data-checked]]:items-start [&_li[data-checked]]:gap-2 [&_li[data-checked]]:pl-0",
  "[&_li[data-checked]>label]:mt-[0.3em] [&_li[data-checked]>label]:inline-flex [&_li[data-checked]>label]:shrink-0 [&_li[data-checked]>div]:min-w-0 [&_li[data-checked]>div]:flex-1",
  "[&_li[data-checked]_input]:size-4 [&_li[data-checked]_input]:cursor-pointer [&_li[data-checked]_input]:accent-primary",
  // The task checkbox is a native input inside the editing surface, where Chrome paints no outline: a shadow draws the ring.
  "[&_li[data-checked]_input:focus-visible]:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] forced-colors:[&_li[data-checked]_input:focus-visible]:outline-2 forced-colors:[&_li[data-checked]_input:focus-visible]:outline-solid",
  "[&_li[data-checked=true]>div]:text-muted-foreground [&_li[data-checked=true]>div]:line-through",
  // tables: scroll sideways instead of overflowing a phone
  "[&_.tableWrapper]:my-[1.25em] [&_.tableWrapper]:overflow-x-auto [&_table]:min-w-[28rem] [&_table]:table-fixed",
  "[&_:is(td,th)]:relative [&_:is(td,th)]:border [&_:is(td,th)]:border-border [&_:is(td,th)]:px-2.5 [&_:is(td,th)]:py-1.5 [&_th]:bg-foreground/5 [&_:is(td,th)>p]:m-0",
  "[&_.selectedCell]:after:pointer-events-none [&_.selectedCell]:after:absolute [&_.selectedCell]:after:inset-0 [&_.selectedCell]:after:bg-primary/15 [&_.selectedCell]:after:content-['']",
  // links: clear in the editor even before hover
  "[&_a:not(.not-prose_*)]:decoration-primary [&_a:not(.not-prose_*)]:decoration-2",
  // selected nodes (images, embeds, dividers)
  "[&_.ProseMirror-selectednode]:outline-2 [&_.ProseMirror-selectednode]:outline-offset-2 [&_.ProseMirror-selectednode]:outline-ring [&_hr.ProseMirror-selectednode]:rounded-full",
  "[&_hr]:my-[2em] [&_hr]:border-t-2 [&_hr]:border-foreground/15",
  // mentions as quiet chips (pink is reserved for actions)
  "[&_[data-type=mention]]:rounded-full [&_[data-type=mention]]:bg-foreground/10 [&_[data-type=mention]]:px-1.5 [&_[data-type=mention]]:py-px [&_[data-type=mention]]:font-medium [&_[data-type=mention]]:whitespace-nowrap",
  // the slash and mention query while typing
  "[&_.kairos-suggestion]:rounded-xs [&_.kairos-suggestion]:bg-foreground/10 [&_.kairos-suggestion]:px-0.5",
  "[&_.ProseMirror-gapcursor]:relative [&_.ProseMirror-gapcursor]:after:absolute [&_.ProseMirror-gapcursor]:after:-top-0.5 [&_.ProseMirror-gapcursor]:after:block [&_.ProseMirror-gapcursor]:after:h-5 [&_.ProseMirror-gapcursor]:after:w-px [&_.ProseMirror-gapcursor]:after:bg-foreground [&_.ProseMirror-gapcursor]:after:content-['']"
);

/**
 * The editor, created after mount and rebuilt when `rebuildKey` changes; null before.
 *
 * Tiptap's useEditor builds its instance manager while rendering, and that
 * calls Math.random() even with `immediatelyRender: false`: Next.js
 * (cacheComponents) refuses to prerender a Client Component that does. Here
 * nothing Tiptap runs on the server. The callbacks read the latest options, as
 * useEditor's did.
 */
function useClientEditor(options: Partial<EditorOptions>, rebuildKey: string): Editor | null {
  const latest = React.useRef(options);
  React.useLayoutEffect(() => {
    latest.current = options;
  });
  const [editor, setEditor] = React.useState<Editor | null>(null);
  // The document of the editor being replaced: a rebuild keeps what was typed, not the initial content.
  const carried = React.useRef<string | null>(null);
  React.useEffect(() => {
    const content = carried.current;
    carried.current = null;
    const instance = new Editor({
      ...latest.current,
      // HTML, not JSON: parsing it into the new schema drops what that schema lacks instead of failing.
      ...(content !== null ? { content } : {}),
      onUpdate: (props) => latest.current.onUpdate?.(props),
      onFocus: (props) => latest.current.onFocus?.(props),
      onBlur: (props) => latest.current.onBlur?.(props),
    });
    setEditor(instance);
    return () => {
      if (!instance.isDestroyed) carried.current = instance.getHTML();
      instance.destroy();
      setEditor((current) => (current === instance ? null : current));
    };
    // The options are read when the editor is built; the key says when to rebuild it.
  }, [rebuildKey]);
  return editor;
}

/** The naming and state attributes of the writing surface, the same before and after the editor exists. */
function surfaceAttributes(o: { id?: string; label?: string; labelledBy?: string; describedBy?: string; invalid?: boolean }) {
  const attrs: Record<string, string> = { role: "textbox", "aria-multiline": "true" };
  if (o.id) attrs.id = o.id;
  if (o.labelledBy) attrs["aria-labelledby"] = o.labelledBy;
  else if (o.label) attrs["aria-label"] = o.label;
  if (o.describedBy) attrs["aria-describedby"] = o.describedBy;
  if (o.invalid) attrs["aria-invalid"] = "true";
  return attrs as { role: string; "aria-multiline": "true"; id?: string; "aria-label"?: string; "aria-labelledby"?: string; "aria-describedby"?: string; "aria-invalid"?: "true" };
}

/**
 * Creates a Kairos-configured Tiptap editor: safe to prerender (nothing Tiptap
 * runs on the server, so no Suspense is needed), but the document itself is
 * client-only: the server sends the frame, not the content. Controlled or uncontrolled,
 * in HTML, JSON or Markdown. Returns null until the editor exists on the
 * client, after mount.
 */
export function useRichTextEditor(
  options: UseRichTextEditorOptions = {}
): Editor | null {
  const {
    value,
    defaultValue,
    onValueChange,
    format = "html",
    readOnly = false,
    autofocus = false,
    label,
    labelledBy,
    describedBy,
    invalid,
    id,
    extensions: extra,
    editorClassName,
    onFocus,
    onBlur,
    ...extOptions
  } = options;
  const lastEmitted = React.useRef<string | undefined>(
    valueKey(value ?? defaultValue)
  );
  const onChangeRef = React.useRef(onValueChange);
  React.useLayoutEffect(() => {
    onChangeRef.current = onValueChange;
  });
  const focusRef = React.useRef({ onFocus, onBlur });
  React.useLayoutEffect(() => {
    focusRef.current = { onFocus, onBlur };
  });
  const f = resolveFeatures(extOptions.features);
  const attributes = React.useMemo(
    () => ({
      ...surfaceAttributes({ id, label, labelledBy, describedBy, invalid }),
      "data-slot": "rich-text-editor-surface",
      class: cn(editorSurfaceClasses, editorClassName),
    }),
    [id, label, labelledBy, describedBy, invalid, editorClassName],
  );

  const editor = useClientEditor(
    {
      editable: !readOnly,
      autofocus,
      enableInputRules: f.markdownShortcuts,
      enablePasteRules: f.markdownShortcuts,
      extensions: [...createEditorExtensions(extOptions), ...(extra ?? [])],
      content: parseValue(value ?? defaultValue, format),
      editorProps: { attributes },
      onUpdate: ({ editor: e }) => {
        const next = serialize(e, format);
        lastEmitted.current = valueKey(next);
        onChangeRef.current?.(next, e);
      },
      onFocus: ({ editor: e }) => focusRef.current.onFocus?.(e),
      onBlur: ({ editor: e }) => focusRef.current.onBlur?.(e),
    },
    // Rebuild only when the schema changes.
    JSON.stringify([f, Boolean(extOptions.mentions?.length), extOptions.slashCommands === false])
  );

  // Controlled value: apply outside changes without echoing them back.
  React.useEffect(() => {
    if (!editor || value === undefined) return;
    const key = valueKey(value);
    if (key === lastEmitted.current) return;
    lastEmitted.current = key;
    editor.commands.setContent(parseValue(value, format), {
      emitUpdate: false,
    });
  }, [editor, value, format]);

  // The surface attributes (class, label, description) follow their props once the editor is built.
  React.useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    editor.setOptions({ editorProps: { ...editor.options.editorProps, attributes } });
  }, [editor, attributes]);

  React.useEffect(() => {
    if (!editor) return;
    editor.setEditable(!readOnly, false);
    editor.view.dom.setAttribute("aria-readonly", String(readOnly));
  }, [editor, readOnly]);

  React.useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    const dom = editor.view.dom;
    const next = surfaceAttributes({ id, label, labelledBy, describedBy, invalid });
    for (const name of ["id", "aria-label", "aria-labelledby", "aria-describedby", "aria-invalid"] as const) {
      const value = next[name];
      if (value) dom.setAttribute(name, value);
      else dom.removeAttribute(name);
    }
  }, [editor, id, label, labelledBy, describedBy, invalid]);

  return editor;
}

/* -------------------------------------------------------------------------------------------------
 * Context and root
 * -----------------------------------------------------------------------------------------------*/

export interface RichTextEditorContextValue {
  editor: Editor | null;
  features: EditorFeatures;
  readOnly: boolean;
  linkEditorOpen: boolean;
  setLinkEditorOpen: (open: boolean) => void;
  /** Every string of the editor and its toolbar, bubble menu and slash menu. */
  labels: RichTextEditorLabels;
}

// The context object lives in lib/editor-context.ts so WordCount and
// MarkdownEditor can read it without loading Tiptap; this is its typed view.
const RichTextEditorContext =
  EditorContext as unknown as React.Context<RichTextEditorContextValue | null>;

/** The editor and settings of the nearest EditorRoot (or RichTextEditor). */
export function useRichTextEditorContext(): RichTextEditorContextValue {
  const ctx = React.useContext(RichTextEditorContext);
  if (!ctx)
    return {
      editor: null,
      features: defaultEditorFeatures,
      readOnly: false,
      linkEditorOpen: false,
      setLinkEditorOpen: () => {},
      labels: defaultRichTextEditorLabels,
    };
  return ctx;
}

/** The editor passed as a prop, or the one from context. */
export function useEditorFromProps(editor?: Editor | null): Editor | null {
  return useEditorFromContext<Editor>(editor);
}

/** Re-render when the selection or content changes, returning `selector(editor)`. Safe with a null editor; skips renders when the result is unchanged. */
export function useEditorSelector<T>(
  editor: Editor | null,
  selector: (editor: Editor) => T,
  fallback: T
): T {
  return useEditorSelectorBase(editor, selector, fallback);
}

export interface EditorRootProps {
  editor: Editor | null;
  features?: Partial<EditorFeatures>;
  readOnly?: boolean;
  /** Called with the picked file when the image command runs. Without it, an empty image block asks for a URL. */
  onImageUpload?: ImageUploadHandler;
  /** Every string of the toolbar, bubble menu, slash menu, placeholders and commands, for translation. */
  labels?: RichTextEditorLabelsInput;
  children?: React.ReactNode;
}

/**
 * Shares an editor with its toolbar, bubble menu, link editor and outline,
 * wherever they sit in the layout. Mounts the link popover (Mod+K) and the
 * hidden file picker the image command uses.
 */
export function EditorRoot({
  editor,
  features,
  readOnly = false,
  onImageUpload,
  labels: labelsProp,
  children,
}: EditorRootProps) {
  const [linkEditorOpen, setLinkEditorOpen] = React.useState(false);
  const fileRef = React.useRef<HTMLInputElement>(null);
  const f = React.useMemo(() => resolveFeatures(features), [features]);
  const labels = React.useMemo(() => resolveRichTextEditorLabels(labelsProp), [labelsProp]);

  // Tiptap code (the slash menu filter, placeholders, the link prompt) reads the labels from the editor.
  React.useEffect(() => {
    if (editor) editorLabels.set(editor, labels);
  }, [editor, labels]);
  // Placeholders are drawn by a plugin: redraw them when their text changes.
  const placeholderText = `${labels.headingPlaceholder(2)}\u0000${labels.slashHint}`;
  React.useEffect(() => {
    if (editor && !editor.isDestroyed) editor.view.dispatch(editor.state.tr.setMeta("kairosLabels", placeholderText));
  }, [editor, placeholderText]);

  React.useEffect(() => {
    if (!editor) return;
    const h = getEditorHandlers(editor);
    h.openLinkEditor =
      f.link && !readOnly ? () => setLinkEditorOpen(true) : undefined;
    h.pickImage = onImageUpload ? () => fileRef.current?.click() : undefined;
    return () => {
      h.openLinkEditor = undefined;
      h.pickImage = undefined;
    };
  }, [editor, f.link, readOnly, onImageUpload]);

  const value = React.useMemo(
    () => ({
      editor,
      features: f,
      readOnly,
      linkEditorOpen,
      setLinkEditorOpen,
      labels,
    }),
    [editor, f, readOnly, linkEditorOpen, labels]
  );

  return (
    <RichTextEditorContext.Provider value={value}>
      {children}
      {editor && f.link && !readOnly ? (
        <EditorLinkPopover
          editor={editor}
          open={linkEditorOpen}
          onOpenChange={setLinkEditorOpen}
        />
      ) : null}
      {onImageUpload ? (
        <input
          ref={fileRef}
          type="file"
          accept={RASTER_IMAGE_TYPES}
          hidden
          tabIndex={-1}
          aria-hidden="true"
          data-slot="rich-text-editor-file-input"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file && editor && matchesAccept(file, RASTER_IMAGE_TYPES) === true)
              editor
                .chain()
                .focus()
                .insertContent({
                  type: "imageBlock",
                  attrs: { src: null, uploadId: queueUpload(editor, file) },
                })
                .run();
          }}
        />
      ) : null}
    </RichTextEditorContext.Provider>
  );
}

const pendingFiles = new Map<string, File>();
let uploadSeq = 0;

/** Hands a file to the image block that will upload it. */
export function queueUpload(_editor: Editor, file: File): string {
  const id = `upload-${++uploadSeq}`;
  pendingFiles.set(id, file);
  return id;
}

/** The file queued for an image block, removed from the queue. */
export function takeQueuedUpload(id: string): File | undefined {
  const file = pendingFiles.get(id);
  pendingFiles.delete(id);
  return file;
}

/** The contenteditable area. Height limits come from its scroll container. */
export function EditorSurface({
  editor,
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & { editor?: Editor | null }) {
  const e = useEditorFromProps(editor);
  // EditorContent keys itself with Math.random() while rendering, which Next.js (cacheComponents)
  // cannot prerender. The editor only exists after mount: until then, the same empty div it renders.
  if (!e) return <div data-slot="editor-surface" className={cn("min-h-full", className)} {...props} />;
  return (
    <EditorContent
      data-slot="editor-surface"
      editor={e}
      className={cn("min-h-full", className)}
      {...props}
    />
  );
}

/* -------------------------------------------------------------------------------------------------
 * RichTextEditor: everything wired
 * -----------------------------------------------------------------------------------------------*/

export interface RichTextEditorProps
  extends Omit<
      React.ComponentProps<"div">,
      "defaultValue" | "onChange" | "onFocus" | "onBlur" | "children"
    >,
    UseRichTextEditorOptions {
  /** "outline" is a framed field; "plain" is a borderless writing canvas (post editors). */
  variant?: "outline" | "plain";
  /** Minimum height of the writing area (CSS length or px). Default 10rem. */
  minHeight?: number | string;
  /** Maximum height before the writing area scrolls. */
  maxHeight?: number | string;
  /** `true` for the default toolbar, a node for your own, `false` for none. Default true. */
  toolbar?: boolean | React.ReactNode;
  /** Formatting popup over a selection. Default true. */
  bubbleMenu?: boolean | React.ReactNode;
  /** Word count, character limit and anything you add. `true` for the default counter. Default true when there is a character limit. */
  footer?: boolean | React.ReactNode;
  /** Gets the editor once it exists (null again when it is destroyed). */
  onEditorReady?: (editor: Editor | null) => void;
  /** Rendered inside the editor context, after the frame: outlines, side panels. */
  children?: React.ReactNode;
  /** Every string (toolbar buttons and groups, menus, placeholders, the default name, the word count), for translation. */
  labels?: RichTextEditorLabelsInput;
}

const cssLength = (v: number | string | undefined) =>
  typeof v === "number" ? `${v}px` : v;

/**
 * A WYSIWYG writing surface on Tiptap: headings, marks, lists, checklists,
 * quotes, code, links, images, embeds, tables, Markdown shortcuts and paste,
 * a slash menu, mentions and a character limit. Every pixel is Kairos.
 */
export function RichTextEditor({
  value,
  defaultValue,
  onValueChange,
  format,
  placeholder,
  readOnly = false,
  autofocus,
  label,
  describedBy,
  characterLimit,
  features,
  slashCommands,
  mentions,
  onImageUpload,
  resolveEmbed,
  extensions,
  editorClassName,
  onFocus,
  onBlur,
  variant = "outline",
  minHeight = "10rem",
  maxHeight,
  toolbar = true,
  bubbleMenu = true,
  footer,
  onEditorReady,
  className,
  style,
  children,
  labels: labelsProp,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  ...props
}: RichTextEditorProps) {
  const labels = React.useMemo(() => resolveRichTextEditorLabels(labelsProp), [labelsProp]);
  // Inside a Field the surface takes the Field's id, label, description and invalid state.
  const explicitLabel = label ?? ariaLabel;
  const field = useFieldControl({
    "aria-label": explicitLabel,
    "aria-labelledby": ariaLabelledBy,
    "aria-describedby": describedBy ?? ariaDescribedBy,
    "aria-invalid": ariaInvalid,
  });
  const labelledBy = field["aria-labelledby"] ?? ariaLabelledBy;
  const surface = {
    id: field.id,
    label: labelledBy ? undefined : explicitLabel ?? labels.editor,
    labelledBy,
    describedBy: field["aria-describedby"] ?? describedBy ?? ariaDescribedBy,
    invalid: (field["aria-invalid"] ?? ariaInvalid) === true || (field["aria-invalid"] ?? ariaInvalid) === "true",
  };
  const editor = useRichTextEditor({
    value,
    defaultValue,
    onValueChange,
    format,
    placeholder,
    readOnly,
    autofocus,
    ...surface,
    characterLimit,
    features,
    slashCommands,
    mentions,
    onImageUpload,
    resolveEmbed,
    extensions,
    editorClassName,
    onFocus,
    onBlur,
  });
  const readyRef = React.useRef(onEditorReady);
  React.useLayoutEffect(() => {
    readyRef.current = onEditorReady;
  });
  React.useEffect(() => {
    readyRef.current?.(editor);
    return () => readyRef.current?.(null);
  }, [editor]);

  const showFooter = footer ?? characterLimit !== undefined;
  const plain = variant === "plain";

  return (
    <EditorRoot
      editor={editor}
      features={features}
      readOnly={readOnly}
      onImageUpload={onImageUpload}
      labels={labelsProp}
    >
      <div
        data-slot="rich-text-editor"
        data-variant={variant}
        data-readonly={readOnly || undefined}
        className={cn(
          "group/editor relative flex min-w-0 flex-col text-foreground",
          !plain && [
            "rounded-lg border border-input bg-card shadow-xs transition-[border-color] motion-hover",
            "has-[[data-slot=rich-text-editor-surface]:focus-visible]:border-ring has-[[data-slot=rich-text-editor-surface]:focus-visible]:outline-2 has-[[data-slot=rich-text-editor-surface]:focus-visible]:outline-offset-2 has-[[data-slot=rich-text-editor-surface]:focus-visible]:outline-ring",
            readOnly && "bg-transparent shadow-none",
          ],
          className
        )}
        style={style}
        {...props}
      >
        {toolbar && !readOnly ? (
          toolbar === true ? (
            <EditorToolbar
              editor={editor}
              className={cn(
                "sticky top-0 z-10",
                plain
                  ? "border-b border-border bg-background pb-2"
                  : "rounded-t-lg border-b border-border bg-card px-1.5 py-1.5"
              )}
            />
          ) : (
            toolbar
          )
        ) : null}
        <div
          data-slot="rich-text-editor-content"
          className={cn(
            "min-h-0 flex-1 cursor-text overflow-y-auto",
            plain ? "py-4" : "px-4 py-3"
          )}
          style={{
            minHeight: cssLength(minHeight),
            maxHeight: cssLength(maxHeight),
          }}
          onMouseDown={(event) => {
            // A click in the padding below the text puts the caret at the end.
            if (editor && event.target === event.currentTarget) {
              event.preventDefault();
              editor.commands.focus("end");
            }
          }}
        >
          {editor ? (
            <EditorSurface editor={editor} />
          ) : (
            // Before the editor exists (the server HTML), the same name, description and id, so the
            // Field's label and idrefs resolve.
            <div data-slot="editor-surface" className="min-h-full" {...surfaceAttributes(surface)} aria-readonly={readOnly || undefined} />
          )}
        </div>
        {showFooter ? (
          <div
            data-slot="rich-text-editor-footer"
            className={cn(
              "flex min-h-9 flex-wrap items-center justify-between gap-2 text-caption text-muted-foreground",
              plain ? "pt-2" : "border-t border-border px-3 py-1.5"
            )}
          >
            {showFooter === true ? (
              <WordCount
                editor={editor}
                limit={characterLimit}
                variant="inline"
                labels={labels.wordCount}
              />
            ) : (
              showFooter
            )}
          </div>
        ) : null}
        {bubbleMenu && !readOnly ? (
          bubbleMenu === true ? (
            <EditorBubbleMenu editor={editor} />
          ) : (
            bubbleMenu
          )
        ) : null}
      </div>
      {children}
    </EditorRoot>
  );
}
