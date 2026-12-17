"use client";

import * as React from "react";
import { Toolbar as ToolbarPrimitive } from "radix-ui";
import { Extension, type Editor, type JSONContent } from "@tiptap/react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { Button } from "./button.tsx";
import { TooltipProvider } from "./tooltip.tsx";
import { EditorToolbarButton } from "./editor-toolbar.tsx";
import type { MentionSource } from "./mention-picker.tsx";
import {
  EditorRoot,
  EditorSurface,
  editorToMarkdown,
  formatShortcut,
  minimalEditorFeatures,
  useEditorSelector,
  useRichTextEditor,
} from "./rich-text-editor.tsx";

export interface CommentValue {
  html: string;
  json: JSONContent;
  markdown: string;
  text: string;
}

export interface CommentComposerLiteLabels {
  /** Default of label: the text box's name. */
  label: string;
  placeholder: string;
  /** Default of submitLabel. */
  submit: string;
  cancel: string;
  formatting: string;
  /** "⌘↵ to post"; the shortcut comes formatted for the platform. */
  shortcutHint: (shortcut: string) => string;
  posted: string;
  notPosted: string;
  postFailed: string;
}

export const defaultCommentComposerLiteLabels: CommentComposerLiteLabels = {
  label: "Comment",
  placeholder: "Add to the discussion",
  submit: "Comment",
  cancel: "Cancel",
  formatting: "Formatting",
  shortcutHint: (shortcut) => `${shortcut} to post`,
  posted: "Comment posted",
  notPosted: "Comment not posted",
  postFailed: "Couldn’t post. Your text is still here.",
};

export interface CommentComposerLiteProps
  extends Omit<React.ComponentProps<"div">, "onSubmit" | "defaultValue"> {
  /** Post the comment. Resolve to clear the box; reject to keep the text and show the error. */
  onSubmit: (value: CommentValue) => Promise<void> | void;
  onCancel?: () => void;
  /** Accessible name of the text box. Default "Comment". */
  label?: string;
  placeholder?: string;
  /** Button text. Default "Comment". */
  submitLabel?: string;
  /** "@" for people (and more triggers if you like). */
  mentions?: readonly MentionSource[];
  characterLimit?: number;
  /** HTML to start from, e.g. when editing a comment. */
  defaultValue?: string;
  /** Leading visual: the writer's avatar. */
  avatar?: React.ReactNode;
  autofocus?: boolean;
  disabled?: boolean;
  /** Grow up to this height before scrolling. Default 16rem. */
  maxHeight?: string;
  /** Every string, for translation. Defaults in defaultCommentComposerLiteLabels. */
  labels?: Partial<CommentComposerLiteLabels>;
}

/**
 * The small editor of comment boxes and replies: bold, italic, link and
 * mentions, Markdown shortcuts, ⌘↵ (Ctrl+Enter) to post, Escape to cancel.
 * Grows with its text.
 */
export function CommentComposerLite({
  onSubmit,
  onCancel,
  label: labelProp,
  placeholder: placeholderProp,
  submitLabel: submitLabelProp,
  mentions,
  characterLimit,
  defaultValue,
  avatar,
  autofocus = false,
  disabled = false,
  maxHeight = "16rem",
  labels: labelsProp,
  className,
  ...props
}: CommentComposerLiteProps) {
  const t = { ...defaultCommentComposerLiteLabels, ...labelsProp };
  const label = labelProp ?? t.label;
  const placeholder = placeholderProp ?? t.placeholder;
  const submitLabel = submitLabelProp ?? t.submit;
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const submitRef = React.useRef<() => void>(() => {});
  const cancelRef = React.useRef(onCancel);
  // Escape cancels like the Cancel button, so it is off while posting, as that button is.
  const pendingRef = React.useRef(false);
  React.useLayoutEffect(() => {
    cancelRef.current = onCancel;
    pendingRef.current = pending;
  });
  const keys = React.useMemo(
    () =>
      Extension.create({
        name: "commentComposerKeys",
        addKeyboardShortcuts() {
          return {
            "Mod-Enter": () => {
              submitRef.current();
              return true;
            },
            Escape: () => {
              if (!cancelRef.current) return false;
              if (pendingRef.current) return true;
              cancelRef.current();
              return true;
            },
          };
        },
      }),
    []
  );
  const editor = useRichTextEditor({
    defaultValue,
    placeholder,
    label,
    autofocus: autofocus ? "end" : false,
    readOnly: disabled,
    characterLimit,
    features: minimalEditorFeatures,
    slashCommands: false,
    mentions,
    extensions: [keys],
    editorClassName: "text-body-sm [&>*+*]:mt-[0.6em]",
  });
  const empty = useEditorSelector(
    editor,
    (e) => e.isEmpty || !e.getText().trim(),
    true
  );

  const submit = async (e: Editor | null = editor) => {
    if (!e || pending || disabled || !e.getText().trim()) return;
    setPending(true);
    pendingRef.current = true;
    setError(null);
    // Read-only while posting: what is cleared on success is exactly what was sent, nothing typed meanwhile.
    e.setEditable(false);
    try {
      await onSubmit({
        html: e.getHTML(),
        json: e.getJSON(),
        markdown: editorToMarkdown(e),
        text: e.getText(),
      });
      e.commands.clearContent(true);
      announce(t.posted);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : t.postFailed
      );
      announce(t.notPosted, "assertive");
    } finally {
      pendingRef.current = false;
      if (!e.isDestroyed) e.setEditable(!disabled);
      setPending(false);
    }
  };
  React.useLayoutEffect(() => {
    submitRef.current = () => void submit();
  });

  return (
    <EditorRoot
      editor={editor}
      features={minimalEditorFeatures}
      readOnly={disabled}
    >
      <div
        data-slot="comment-composer-lite"
        data-disabled={disabled || undefined}
        className={cn("flex min-w-0 gap-3", className)}
        {...props}
      >
        {avatar ? <div className="shrink-0 pt-1">{avatar}</div> : null}
        <div className="grid min-w-0 flex-1 gap-1.5">
          <div
            className={cn(
              "grid min-w-0 rounded-lg border border-input bg-card shadow-xs transition-[border-color] motion-hover",
              "has-[[data-slot=rich-text-editor-surface]:focus-visible]:border-ring has-[[data-slot=rich-text-editor-surface]:focus-visible]:outline-2 has-[[data-slot=rich-text-editor-surface]:focus-visible]:outline-offset-2 has-[[data-slot=rich-text-editor-surface]:focus-visible]:outline-ring",
              disabled && "opacity-50"
            )}
          >
            <div
              className="min-h-10 cursor-text overflow-y-auto px-3 py-2"
              style={{ maxHeight }}
              onMouseDown={(event) => {
                if (editor && event.target === event.currentTarget) {
                  event.preventDefault();
                  editor.commands.focus("end");
                }
              }}
            >
              <EditorSurface editor={editor} />
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-1 px-1.5 pb-1.5">
              <TooltipProvider delayDuration={400}>
                <ToolbarPrimitive.Root
                  aria-label={t.formatting}
                  className="flex items-center gap-0.5"
                >
                  <EditorToolbarButton command="bold" editor={editor} />
                  <EditorToolbarButton command="italic" editor={editor} />
                  <EditorToolbarButton command="link" editor={editor} />
                </ToolbarPrimitive.Root>
              </TooltipProvider>
              <span className="flex-1" />
              <span
                aria-hidden="true"
                className="me-1 text-caption text-muted-foreground max-sm:hidden"
                suppressHydrationWarning
              >
                {t.shortcutHint(formatShortcut(["Mod", "Enter"]))}
              </span>
              {onCancel ? (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={onCancel}
                  disabled={pending}
                >
                  {t.cancel}
                </Button>
              ) : null}
              <Button
                type="button"
                size="sm"
                pending={pending}
                disabled={disabled || empty}
                aria-keyshortcuts="Control+Enter Meta+Enter"
                onClick={() => void submit()}
              >
                {submitLabel}
              </Button>
            </div>
          </div>
          {error ? (
            <p role="alert" className="text-body-sm text-destructive">
              {error}
            </p>
          ) : null}
        </div>
      </div>
    </EditorRoot>
  );
}
