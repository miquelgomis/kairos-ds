"use client";

import * as React from "react";
import { Toolbar as ToolbarPrimitive } from "radix-ui";
import {
  Bold,
  Code,
  Heading2,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  ListTodo,
  SquareCode,
  Strikethrough,
  TextQuote,
} from "lucide-react";
import { cn } from "../lib/cn.ts";
import { Kbd } from "./kbd.tsx";
import { Markdown } from "./markdown.tsx";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "./segmented-control.tsx";
import { toggleVariants } from "./toggle.tsx";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "./tooltip.tsx";
import { WordCount, type WordCountLabels } from "./word-count.tsx";
import { formatShortcut } from "../lib/editor-context.ts";

export interface MarkdownAction {
  id: string;
  label: string;
  icon?: React.ReactNode;
  shortcut?: readonly string[];
  /** Text before and after the selection, or a prefix for every selected line. */
  apply:
    | { wrap: [string, string]; placeholder?: string }
    | { prefix: string | ((index: number) => string) }
    | { block: [string, string]; placeholder?: string };
}

const ico = (
  Icon: React.ComponentType<{ "aria-hidden"?: boolean; strokeWidth?: number }>
) => <Icon aria-hidden strokeWidth={1.75} />;

/** The built-in actions, in toolbar order. */
export const markdownActions: readonly MarkdownAction[] = [
  {
    id: "heading",
    label: "Heading",
    icon: ico(Heading2),
    apply: { prefix: "## " },
  },
  {
    id: "bold",
    label: "Bold",
    icon: ico(Bold),
    shortcut: ["Mod", "B"],
    apply: { wrap: ["**", "**"], placeholder: "bold text" },
  },
  {
    id: "italic",
    label: "Italic",
    icon: ico(Italic),
    shortcut: ["Mod", "I"],
    apply: { wrap: ["_", "_"], placeholder: "italic text" },
  },
  {
    id: "strike",
    label: "Strikethrough",
    icon: ico(Strikethrough),
    shortcut: ["Mod", "Shift", "X"],
    apply: { wrap: ["~~", "~~"], placeholder: "struck text" },
  },
  {
    id: "link",
    label: "Link",
    icon: ico(LinkIcon),
    shortcut: ["Mod", "K"],
    apply: { wrap: ["[", "](https://)"], placeholder: "link text" },
  },
  {
    id: "code",
    label: "Inline code",
    icon: ico(Code),
    shortcut: ["Mod", "E"],
    apply: { wrap: ["`", "`"], placeholder: "code" },
  },
  {
    id: "quote",
    label: "Quote",
    icon: ico(TextQuote),
    shortcut: ["Mod", "Shift", "."],
    apply: { prefix: "> " },
  },
  {
    id: "bulletList",
    label: "Bulleted list",
    icon: ico(List),
    shortcut: ["Mod", "Shift", "8"],
    apply: { prefix: "- " },
  },
  {
    id: "orderedList",
    label: "Numbered list",
    icon: ico(ListOrdered),
    shortcut: ["Mod", "Shift", "7"],
    apply: { prefix: (i) => `${i + 1}. ` },
  },
  {
    id: "taskList",
    label: "Checklist",
    icon: ico(ListTodo),
    shortcut: ["Mod", "Shift", "9"],
    apply: { prefix: "- [ ] " },
  },
  {
    id: "codeBlock",
    label: "Code block",
    icon: ico(SquareCode),
    apply: { block: ["```\n", "\n```"], placeholder: "code" },
  },
];

function ariaKeys(keys?: readonly string[]) {
  if (!keys) return undefined;
  return `${keys.map((k) => (k === "Mod" ? "Control" : k)).join("+")} ${keys
    .map((k) => (k === "Mod" ? "Meta" : k))
    .join("+")}`;
}

/** Replace the textarea's selection keeping the browser's undo history where it can. */
function replaceSelection(
  el: HTMLTextAreaElement,
  text: string,
  selectFrom: number,
  selectTo: number
) {
  el.focus();
  const ok =
    typeof document.execCommand === "function" &&
    document.queryCommandSupported?.("insertText") &&
    document.execCommand("insertText", false, text);
  if (!ok) el.setRangeText(text, el.selectionStart, el.selectionEnd, "end");
  el.setSelectionRange(selectFrom, selectTo);
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

/** Apply an action to a textarea's current selection. */
export function applyMarkdownAction(
  el: HTMLTextAreaElement,
  action: MarkdownAction
) {
  const { selectionStart: s, selectionEnd: e, value } = el;
  const selected = value.slice(s, e);
  const a = action.apply;
  if ("wrap" in a) {
    const [before, after] = a.wrap;
    if (
      selected.startsWith(before) &&
      selected.endsWith(after) &&
      selected.length >= before.length + after.length
    ) {
      const inner = selected.slice(
        before.length,
        selected.length - after.length
      );
      replaceSelection(el, inner, s, s + inner.length);
      return;
    }
    const inner = selected || a.placeholder || "";
    replaceSelection(
      el,
      before + inner + after,
      s + before.length,
      s + before.length + inner.length
    );
    if (action.id === "link" && selected)
      el.setSelectionRange(
        s + before.length + inner.length + 2,
        s + before.length + inner.length + after.length - 1
      );
    return;
  }
  if ("block" in a) {
    const lead = s > 0 && value[s - 1] !== "\n" ? "\n" : "";
    const inner = selected || a.placeholder || "";
    replaceSelection(
      el,
      `${lead}${a.block[0]}${inner}${a.block[1]}`,
      s + lead.length + a.block[0].length,
      s + lead.length + a.block[0].length + inner.length
    );
    return;
  }
  const lineStart = value.lastIndexOf("\n", s - 1) + 1;
  const lineEnd =
    value.indexOf("\n", e) === -1 ? value.length : value.indexOf("\n", e);
  el.setSelectionRange(lineStart, lineEnd);
  const lines = value.slice(lineStart, lineEnd).split("\n");
  const prefixOf = (i: number) =>
    typeof a.prefix === "function" ? a.prefix(i) : a.prefix;
  const all = lines.every((l, i) => l.startsWith(prefixOf(i)));
  const next = lines
    .map((l, i) =>
      all
        ? l.slice(prefixOf(i).length)
        : prefixOf(i) + l.replace(/^(#{1,6} |> |- \[[ x]\] |- |\d+\. )/, "")
    )
    .join("\n");
  replaceSelection(el, next, lineStart, lineStart + next.length);
}

export interface MarkdownEditorLabels {
  placeholder: string;
  /** Accessible name of the text area. */
  label: string;
  toolbar: string;
  view: string;
  write: string;
  preview: string;
  split: string;
  emptyPreview: string;
  supported: string;
  /** Rename toolbar actions by id ("bold", "link"…). */
  actions: Partial<Record<string, string>>;
  /** Text inserted when an action runs on an empty selection, by id ("bold text"). */
  insert: Partial<Record<string, string>>;
  /** Passed to the footer's WordCount. */
  wordCount: Partial<WordCountLabels>;
}

export const defaultMarkdownEditorLabels: MarkdownEditorLabels = {
  placeholder: "Write in Markdown…",
  label: "Markdown",
  toolbar: "Markdown formatting",
  view: "View",
  write: "Write",
  preview: "Preview",
  split: "Split",
  emptyPreview: "Nothing to preview yet.",
  supported: "Markdown supported",
  actions: {},
  insert: {},
  wordCount: {},
};

export interface MarkdownEditorProps
  extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  /** Accessible name of the text area. */
  label?: string;
  /** "write", "preview" or "split" (side by side from md up; stacked tabs below). */
  view?: "write" | "preview" | "split";
  defaultView?: "write" | "preview" | "split";
  onViewChange?: (view: "write" | "preview" | "split") => void;
  /** Offer the split view. Default true. */
  allowSplit?: boolean;
  /** Toolbar actions. Default `markdownActions`. */
  actions?: readonly MarkdownAction[];
  /** Character limit, shown in the footer. */
  characterLimit?: number;
  /** Footer with word count. Default true. */
  footer?: boolean | React.ReactNode;
  minHeight?: number | string;
  maxHeight?: number | string;
  readOnly?: boolean;
  disabled?: boolean;
  name?: string;
  textareaProps?: Omit<
    React.ComponentProps<"textarea">,
    "value" | "defaultValue" | "onChange"
  >;
  /** Every string, for translation. placeholder and label win over theirs. */
  labels?: Partial<MarkdownEditorLabels>;
}

/**
 * Plain Markdown in a textarea with a formatting toolbar, shortcuts, list
 * continuation on Enter, and a live preview (or both side by side) rendered
 * by Markdown. For people who prefer the source.
 */
export function MarkdownEditor({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  placeholder: placeholderProp,
  label: labelProp,
  labels: labelsProp,
  view: viewProp,
  defaultView = "write",
  onViewChange,
  allowSplit = true,
  actions: actionsProp = markdownActions,
  characterLimit,
  footer = true,
  minHeight = "12rem",
  maxHeight,
  readOnly,
  disabled,
  name,
  textareaProps,
  className,
  ...props
}: MarkdownEditorProps) {
  const labels = { ...defaultMarkdownEditorLabels, ...labelsProp };
  const placeholder = placeholderProp ?? labels.placeholder;
  const label = labelProp ?? labels.label;
  const actions = actionsProp.map((a) => {
    const name = labels.actions[a.id];
    const insert = labels.insert[a.id];
    if (!name && !insert) return a;
    return {
      ...a,
      label: name ?? a.label,
      apply: insert && !("prefix" in a.apply) ? { ...a.apply, placeholder: insert } : a.apply,
    };
  });
  const [internal, setInternal] = React.useState(defaultValue);
  const value = valueProp ?? internal;
  const [viewState, setViewState] = React.useState(defaultView);
  const view = viewProp ?? viewState;
  const setView = (v: "write" | "preview" | "split") => {
    setViewState(v);
    onViewChange?.(v);
  };
  const ref = React.useRef<HTMLTextAreaElement>(null);
  const {
    onKeyDown: textareaKeyDown,
    className: textareaClassName,
    ...textareaRest
  } = textareaProps ?? {};
  const previewId = React.useId();
  const set = (next: string) => {
    if (valueProp === undefined) setInternal(next);
    onValueChange?.(next);
  };
  const run = (action: MarkdownAction) => {
    if (ref.current && !readOnly && !disabled)
      applyMarkdownAction(ref.current, action);
  };
  const css = (v: number | string | undefined) =>
    typeof v === "number" ? `${v}px` : v;
  const showWrite = view !== "preview";
  const showPreview = view !== "write";

  return (
    <TooltipProvider delayDuration={400}>
      <div
        data-slot="markdown-editor"
        data-view={view}
        className={cn(
          "flex min-w-0 flex-col rounded-lg border border-input bg-card shadow-xs",
          "has-[textarea:focus-visible]:border-ring has-[textarea:focus-visible]:outline-2 has-[textarea:focus-visible]:outline-offset-2 has-[textarea:focus-visible]:outline-ring",
          className
        )}
        {...props}
      >
        <div className="flex min-w-0 flex-wrap items-center gap-1 border-b border-border px-1.5 py-1.5">
          <ToolbarPrimitive.Root
            aria-label={labels.toolbar}
            className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto [scrollbar-width:none]"
          >
            {actions.map((action) => (
              <Tooltip key={action.id}>
                <TooltipTrigger asChild>
                  <ToolbarPrimitive.Button
                    type="button"
                    data-slot="markdown-editor-action"
                    aria-label={action.label}
                    aria-keyshortcuts={ariaKeys(action.shortcut)}
                    disabled={view === "preview" || readOnly || disabled}
                    className={cn(
                      toggleVariants({ size: "sm" }),
                      "w-8 shrink-0 px-0"
                    )}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => run(action)}
                  >
                    {action.icon}
                  </ToolbarPrimitive.Button>
                </TooltipTrigger>
                <TooltipContent
                  side="bottom"
                  className="flex items-center gap-2"
                >
                  {action.label}
                  {action.shortcut ? (
                    <Kbd className="border-background/30 bg-transparent text-background">
                      {formatShortcut(action.shortcut)}
                    </Kbd>
                  ) : null}
                </TooltipContent>
              </Tooltip>
            ))}
          </ToolbarPrimitive.Root>
          <SegmentedControl
            size="sm"
            value={view}
            onValueChange={(v) => setView(v as typeof view)}
            aria-label={labels.view}
          >
            <SegmentedControlItem value="write">{labels.write}</SegmentedControlItem>
            <SegmentedControlItem value="preview">{labels.preview}</SegmentedControlItem>
            {allowSplit ? (
              <SegmentedControlItem value="split" className="max-md:hidden">
                {labels.split}
              </SegmentedControlItem>
            ) : null}
          </SegmentedControl>
        </div>
        <div
          className={cn(
            "grid min-h-0 min-w-0 flex-1",
            view === "split" && "md:grid-cols-2"
          )}
          style={{ minHeight: css(minHeight) }}
        >
          {showWrite ? (
            <textarea
              ref={ref}
              data-slot="markdown-editor-textarea"
              aria-label={label}
              aria-controls={showPreview ? previewId : undefined}
              value={value}
              name={name}
              placeholder={placeholder}
              readOnly={readOnly}
              disabled={disabled}
              spellCheck
              {...textareaRest}
              className={cn(
                "block size-full min-h-[inherit] resize-none bg-transparent px-4 py-3 font-mono text-code text-foreground outline-none placeholder:text-muted-foreground",
                view === "split" && "md:border-e md:border-border",
                textareaClassName
              )}
              style={{ maxHeight: css(maxHeight) }}
              onChange={(event) => set(event.target.value)}
              onKeyDown={(event) => {
                // Read-only or disabled: keys may move and select, never change the text.
                if (readOnly || disabled) {
                  textareaKeyDown?.(event);
                  return;
                }
                const mod = event.metaKey || event.ctrlKey;
                if (mod) {
                  const key = event.key.toLowerCase();
                  const hit = actions.find((a) => {
                    const sc = a.shortcut;
                    if (!sc) return false;
                    const k = sc[sc.length - 1]!.toLowerCase();
                    const wantsShift = sc.includes("Shift");
                    return (
                      wantsShift === event.shiftKey &&
                      (k === key ||
                        (wantsShift && event.code === `Digit${k}`) ||
                        (k === "." && event.code === "Period"))
                    );
                  });
                  if (hit) {
                    event.preventDefault();
                    run(hit);
                    return;
                  }
                }
                if (
                  event.key === "Enter" &&
                  !event.shiftKey &&
                  !mod &&
                  !event.nativeEvent.isComposing
                ) {
                  const el = event.currentTarget;
                  const s = el.selectionStart;
                  const lineStart = el.value.lastIndexOf("\n", s - 1) + 1;
                  const line = el.value.slice(lineStart, s);
                  const m = /^(\s*)(- \[[ x]\] |[-*+] |(\d+)([.)]) |> )/.exec(
                    line
                  );
                  if (m && el.selectionStart === el.selectionEnd) {
                    event.preventDefault();
                    if (line.trim() === m[0].trim()) {
                      el.setSelectionRange(lineStart, s);
                      replaceSelection(el, "", lineStart, lineStart);
                      return;
                    }
                    const marker = m[3]
                      ? `${Number(m[3]) + 1}${m[4]} `
                      : m[2]!.startsWith("- [")
                      ? "- [ ] "
                      : m[2]!;
                    const insert = `\n${m[1]}${marker}`;
                    replaceSelection(
                      el,
                      insert,
                      s + insert.length,
                      s + insert.length
                    );
                  }
                }
                textareaKeyDown?.(event);
              }}
            />
          ) : null}
          {showPreview ? (
            <div
              id={previewId}
              data-slot="markdown-editor-preview"
              aria-label={labels.preview}
              role="region"
              className={cn(
                "min-w-0 overflow-y-auto px-4 py-3",
                view === "split" && "max-md:hidden"
              )}
              style={{ maxHeight: css(maxHeight) }}
            >
              {value.trim() ? (
                <Markdown>{value}</Markdown>
              ) : (
                <p className="text-body-sm text-muted-foreground">
                  {labels.emptyPreview}
                </p>
              )}
            </div>
          ) : null}
        </div>
        {footer ? (
          <div
            data-slot="markdown-editor-footer"
            className="flex min-h-9 flex-wrap items-center justify-between gap-2 border-t border-border px-3 py-1.5"
          >
            {footer === true ? (
              <>
                <WordCount text={value} limit={characterLimit} labels={labels.wordCount} />
                <span className="text-caption text-muted-foreground max-sm:hidden">
                  {labels.supported}
                </span>
              </>
            ) : (
              footer
            )}
          </div>
        ) : null}
      </div>
    </TooltipProvider>
  );
}
