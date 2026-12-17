"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { PencilIcon } from "../lib/icons.tsx";
import { controlClasses } from "./input.tsx";

export interface InlineEditProps extends Omit<React.ComponentProps<"div">, "onChange" | "defaultValue"> {
  value: string;
  /** Save the new value. Throw (or reject) with a message to show an error and restore the old value. */
  onSave: (value: string) => void | Promise<unknown>;
  /** Accessible name: "Project name". */
  label: string;
  /** Shown when the value is empty. */
  placeholder?: string;
  /** Multi-line editing (Enter adds a line, ⌘/Ctrl+Enter saves). Default false. */
  multiline?: boolean;
  /** Return an error message to block saving. */
  validate?: (value: string) => string | null | undefined;
  /** Save when focus leaves the field. Default true. */
  submitOnBlur?: boolean;
  /** Type scale of the read view. Default "body". */
  size?: "body" | "heading";
  disabled?: boolean;
  /** Message spoken after a save. Default labels.saved ("Saved"). */
  savedMessage?: string;
  /** Every string, for translation: placeholder, edit name, key hints, saved and error messages. placeholder and savedMessage win. Defaults in defaultInlineEditLabels. */
  labels?: Partial<InlineEditLabels>;
}

export interface InlineEditLabels {
  placeholder: string;
  saved: string;
  /** Shown when onSave fails without a message. */
  saveFailed: string;
  /** Screen reader prefix of the read view, before the value (keep the trailing separator). */
  edit: (label: string) => string;
  hint: string;
  hintMultiline: string;
}

export const defaultInlineEditLabels: InlineEditLabels = {
  placeholder: "Add a value",
  saved: "Saved",
  saveFailed: "Could not save. Try again.",
  edit: (label) => `Edit ${label.charAt(0).toLowerCase()}${label.slice(1)}: `,
  hint: "Enter to save · Esc to cancel",
  hintMultiline: "⌘ or Ctrl + Enter to save · Esc to cancel",
};

/**
 * Click-to-edit text on a detail page: a read view that looks like text,
 * an edit view on click or Enter, Enter to save, Escape to cancel, with
 * saving and error states. The new value shows at once and rolls back on error.
 */
export function InlineEdit({
  value,
  onSave,
  label,
  placeholder: placeholderProp,
  multiline = false,
  validate,
  submitOnBlur = true,
  size = "body",
  disabled = false,
  savedMessage: savedMessageProp,
  labels,
  className,
  ...props
}: InlineEditProps) {
  const t: InlineEditLabels = { ...defaultInlineEditLabels, ...labels };
  const placeholder = placeholderProp ?? t.placeholder;
  const savedMessage = savedMessageProp ?? t.saved;
  const id = React.useId();
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(value);
  const [optimistic, setOptimistic] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const viewRef = React.useRef<HTMLButtonElement>(null);
  const fieldRef = React.useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const shown = optimistic ?? value;
  // Set when the edit view closes on purpose, so the blur that follows doesn't save again.
  const closing = React.useRef(false);

  React.useEffect(() => {
    if (editing) {
      fieldRef.current?.focus();
      fieldRef.current?.select();
    }
  }, [editing]);

  const start = () => {
    if (disabled || saving) return;
    closing.current = false;
    setDraft(shown);
    setError(null);
    setEditing(true);
  };
  const cancel = () => {
    closing.current = true;
    setEditing(false);
    setError(null);
    requestAnimationFrame(() => viewRef.current?.focus());
  };
  const save = async () => {
    const next = multiline ? draft : draft.trim();
    const problem = validate?.(next);
    if (problem) {
      setError(problem);
      return;
    }
    closing.current = true;
    setEditing(false);
    requestAnimationFrame(() => viewRef.current?.focus());
    if (next === value) return;
    setOptimistic(next);
    setSaving(true);
    setError(null);
    try {
      await onSave(next);
      announce(savedMessage);
    } catch (err) {
      const message = err instanceof Error ? err.message : typeof err === "string" ? err : t.saveFailed;
      setError(message);
      announce(message, "assertive");
    } finally {
      setSaving(false);
      setOptimistic(null);
    }
  };

  const text = size === "heading" ? "font-display text-heading-3" : "text-body";
  const Field = multiline ? "textarea" : "input";

  return (
    <div data-slot="inline-edit" data-state={editing ? "editing" : saving ? "saving" : error ? "error" : "idle"} className={cn("grid w-full min-w-0 gap-1", className)} {...props}>
      {editing ? (
        <Field
          ref={fieldRef}
          data-slot="inline-edit-field"
          aria-label={label}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : `${id}-hint`}
          value={draft}
          placeholder={placeholder}
          rows={multiline ? 3 : undefined}
          onChange={(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
            setDraft(e.target.value);
            if (error) setError(null);
          }}
          onKeyDown={(e: React.KeyboardEvent) => {
            // Enter and Escape during an IME composition belong to the IME (Safari ends one with keyCode 229).
            if (e.nativeEvent.isComposing || e.keyCode === 229) return;
            if (e.key === "Escape") {
              e.preventDefault();
              cancel();
            } else if (e.key === "Enter" && (!multiline || e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              void save();
            }
          }}
          onBlur={() => {
            if (submitOnBlur && !closing.current) void save();
          }}
          className={cn(controlClasses, "-mx-2 w-[calc(100%+1rem)] px-2", text, multiline ? "min-h-20 py-1.5 field-sizing-content" : size === "heading" ? "h-11" : "h-9")}
        />
      ) : (
        <button
          ref={viewRef}
          type="button"
          data-slot="inline-edit-view"
          disabled={disabled}
          aria-busy={saving || undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          onClick={start}
          className={cn(
            "group/edit -mx-2 flex w-[calc(100%+1rem)] min-w-0 items-start gap-2 rounded-lg px-2 py-1 text-start",
            "transition-colors motion-hover hover:bg-accent focus-ring disabled:pointer-events-none",
            saving && "opacity-70",
            text,
          )}
        >
          <span className="sr-only">{t.edit(label)}</span>
          <span data-slot="inline-edit-value" className={cn("min-w-0 flex-1 break-words", multiline && "whitespace-pre-wrap", !shown && "text-muted-foreground")}>
            {shown || placeholder}
          </span>
          <PencilIcon
            aria-hidden="true"
            className={cn("mt-[0.3em] size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity motion-hover group-hover/edit:opacity-100 group-focus-visible/edit:opacity-100", saving && "opacity-100")}
          />
        </button>
      )}
      {editing ? (
        <p id={`${id}-hint`} className="text-caption text-muted-foreground">
          {multiline ? t.hintMultiline : t.hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} data-slot="inline-edit-error" className="flex items-center gap-1.5 text-body-sm font-medium text-destructive animate-enter-content before:size-1.5 before:shrink-0 before:rounded-full before:bg-destructive before:content-['']">
          {error}
        </p>
      ) : null}
    </div>
  );
}
