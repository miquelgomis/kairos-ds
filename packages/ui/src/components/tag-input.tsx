"use client";

import * as React from "react";
import { logicalKey } from "../lib/direction.ts";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { useFormReset } from "../lib/form-reset.ts";
import { CloseIcon } from "../lib/icons.tsx";
import { useFieldControl } from "./field.tsx";

export interface TagInputProps
  extends Omit<React.ComponentProps<"input">, "value" | "defaultValue" | "onChange" | "size"> {
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** Keys or characters that turn the text into a tag. Default Enter and comma. Pasted text is split on these too. */
  delimiters?: readonly string[];
  /** Most tags allowed. */
  maxTags?: number;
  /** Allow the same tag twice. Default false. */
  allowDuplicates?: boolean;
  /** Clean a tag before it is added (trim is always applied). */
  transform?: (tag: string) => string;
  /** Return a message to refuse a tag; it is announced and the text stays for correction. */
  validate?: (tag: string, tags: readonly string[]) => string | null | undefined;
  /** Tag typeface: mono for machine values (domains, stop sequences), sans for human labels. */
  variant?: "mono" | "sans";
  size?: "sm" | "md";
  /** A leading icon in each tag, decorative. Any source: svg, icon font in a data-icon span, img. Pass a function to vary it per tag. */
  tagIcon?: React.ReactNode | ((tag: string) => React.ReactNode);
  /** Class for the outer box (the text input gets `className`). */
  groupClassName?: string;
  /** Every string, for translation: the list name, remove buttons and announcements. Defaults in defaultTagInputLabels. */
  labels?: Partial<TagInputLabels>;
}

export interface TagInputLabels {
  limitReached: (max: number) => string;
  duplicate: (tag: string) => string;
  added: (tag: string) => string;
  addedMany: (count: number) => string;
  removed: (tag: string) => string;
  list: string;
  remove: (tag: string) => string;
  /** First Backspace on an empty field. */
  armed: (tag: string) => string;
}

export const defaultTagInputLabels: TagInputLabels = {
  limitReached: (max) => `Limit of ${max} reached.`,
  duplicate: (tag) => `${tag} is already added.`,
  added: (tag) => `${tag} added.`,
  addedMany: (count) => `${count} tags added.`,
  removed: (tag) => `${tag} removed.`,
  list: "Tags",
  remove: (tag) => `Remove ${tag}`,
  armed: (tag) => `${tag} selected. Press Backspace again to remove.`,
};

/**
 * Free-form values as chips. Type and press Enter or comma; paste a list;
 * Backspace on an empty field marks the last tag, a second press removes it.
 */
export function TagInput({
  value: valueProp,
  defaultValue = [],
  onValueChange,
  delimiters = ["Enter", ","],
  maxTags,
  allowDuplicates = false,
  transform,
  validate,
  variant = "mono",
  size = "md",
  tagIcon,
  className,
  groupClassName,
  placeholder,
  disabled,
  name,
  onKeyDown,
  onPaste,
  onBlur,
  labels,
  ...props
}: TagInputProps) {
  const t: TagInputLabels = { ...defaultTagInputLabels, ...labels };
  const field = useFieldControl(props);
  const [internal, setInternal] = React.useState(defaultValue);
  const tags = valueProp ?? internal;
  const [text, setText] = React.useState("");
  const [armed, setArmed] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const listRef = React.useRef<HTMLUListElement>(null);
  const full = maxTags !== undefined && tags.length >= maxTags;

  // A form reset brings uncontrolled tags back to defaultValue.
  const resetRef = useFormReset(() => {
    if (valueProp === undefined) setInternal(defaultValue);
  });

  const setTags = (next: string[]) => {
    if (valueProp === undefined) setInternal(next);
    onValueChange?.(next);
  };

  /** Adds what it can; returns the text that could not be added. */
  const add = (raw: string[]): string => {
    const next = [...tags];
    const added: string[] = [];
    const left: string[] = [];
    for (const piece of raw) {
      const tag = (transform ? transform(piece.trim()) : piece).trim();
      if (!tag) continue;
      if (maxTags !== undefined && next.length >= maxTags) {
        announce(t.limitReached(maxTags));
        left.push(piece);
        continue;
      }
      if (!allowDuplicates && next.includes(tag)) {
        announce(t.duplicate(tag));
        continue;
      }
      const problem = validate?.(tag, next);
      if (problem) {
        announce(problem);
        left.push(piece);
        continue;
      }
      next.push(tag);
      added.push(tag);
    }
    if (added.length) {
      setTags(next);
      announce(added.length === 1 ? t.added(added[0]!) : t.addedMany(added.length));
    }
    return left.join(", ");
  };

  const removeAt = (index: number, focusAfter: "input" | "neighbour") => {
    const tag = tags[index];
    if (tag === undefined) return;
    setTags(tags.filter((_, i) => i !== index));
    setArmed(false);
    announce(t.removed(tag));
    if (focusAfter === "input") {
      inputRef.current?.focus();
      return;
    }
    requestAnimationFrame(() => {
      const buttons = listRef.current?.querySelectorAll<HTMLElement>("[data-slot=tag-input-remove]");
      const target = buttons?.[Math.min(index, (buttons?.length ?? 1) - 1)];
      (target ?? inputRef.current)?.focus();
    });
  };

  const focusTag = (index: number) => {
    listRef.current?.querySelectorAll<HTMLElement>("[data-slot=tag-input-remove]")[index]?.focus();
  };

  const charDelimiters = delimiters.filter((d) => d.length === 1);
  const splitter = charDelimiters.length
    ? new RegExp(`[${charDelimiters.map((d) => d.replace(/[\\\]^-]/g, "\\$&")).join("")}\\n\\t]`)
    : /[\n\t]/;

  return (
    <div
      data-slot="tag-input"
      data-disabled={disabled || undefined}
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) {
          event.preventDefault();
          inputRef.current?.focus();
        }
      }}
      className={cn(
        "flex w-full min-w-0 cursor-text flex-wrap items-center gap-1 rounded-lg border border-input bg-card px-1.5 py-1 shadow-xs",
        "transition-[border-color,box-shadow] motion-hover hover:border-foreground",
        // the group carries the focus ring of its text input; remove buttons ring themselves
        "has-[input:focus-visible]:border-ring has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring",
        "has-aria-invalid:border-destructive has-aria-invalid:has-[input:focus-visible]:outline-destructive data-disabled:cursor-not-allowed data-disabled:opacity-50",
        size === "sm" ? "min-h-8" : "min-h-9",
        groupClassName,
      )}
    >
      {tags.length > 0 && (
        <ul ref={listRef} data-slot="tag-input-list" aria-label={t.list} className="contents">
          {tags.map((tag, index) => {
            const isArmed = armed && index === tags.length - 1;
            return (
              <li
                key={`${tag}-${index}`}
                data-slot="tag-input-tag"
                data-state={isArmed ? "armed" : "idle"}
                className={cn(
                  "inline-flex h-6 max-w-full items-center gap-1 rounded-full bg-secondary ps-2.5 pe-0.5 text-secondary-foreground animate-snap-in",
                  "transition-[background-color,color] motion-hover",
                  // marked for removal by the first Backspace: inverted, so the next press is no surprise
                  "data-[state=armed]:bg-foreground data-[state=armed]:text-background",
                  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-3.5",
                  variant === "mono" ? "font-mono text-caption" : "text-caption font-semibold",
                )}
              >
                {tagIcon ? (
                  <span data-slot="tag-input-tag-icon" aria-hidden className="-ms-1 flex">
                    {typeof tagIcon === "function" ? tagIcon(tag) : tagIcon}
                  </span>
                ) : null}
                <span className="truncate">{tag}</span>
                <button
                  type="button"
                  data-slot="tag-input-remove"
                  aria-label={t.remove(tag)}
                  disabled={disabled}
                  onClick={() => removeAt(index, "input")}
                  onKeyDown={(event) => {
                    if (event.key === "Backspace" || event.key === "Delete") {
                      event.preventDefault();
                      removeAt(index, "neighbour");
                    } else if (logicalKey(event) === "ArrowLeft") {
                      event.preventDefault();
                      focusTag(Math.max(0, index - 1));
                    } else if (logicalKey(event) === "ArrowRight") {
                      event.preventDefault();
                      if (index === tags.length - 1) inputRef.current?.focus();
                      else focusTag(index + 1);
                    } else if (event.key === "Escape") {
                      inputRef.current?.focus();
                    }
                  }}
                  className="grid size-5 place-content-center rounded-full opacity-70 pressable hover:bg-foreground/10 hover:opacity-100 focus-visible:opacity-100 focus-ring"
                >
                  <CloseIcon aria-hidden className="size-3" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <input
        ref={(el) => {
          inputRef.current = el;
          resetRef(el);
        }}
        data-slot="tag-input-input"
        type="text"
        value={text}
        disabled={disabled}
        placeholder={full ? undefined : placeholder}
        aria-readonly={full || undefined}
        enterKeyHint="enter"
        autoComplete="off"
        onChange={(event) => {
          setArmed(false);
          const value = event.target.value;
          if (splitter.test(value)) {
            const parts = value.split(splitter);
            const rest = parts.pop() ?? "";
            const left = add(parts);
            setText(left ? `${left}${rest}` : rest);
          } else {
            setText(value);
          }
        }}
        onPaste={(event) => {
          onPaste?.(event);
          const pasted = event.clipboardData.getData("text");
          if (!splitter.test(pasted)) return;
          event.preventDefault();
          setText(add(pasted.split(splitter)));
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || event.nativeEvent.isComposing) return;
          if (delimiters.includes(event.key) && event.key.length > 1) {
            if (text.trim()) {
              event.preventDefault();
              setText(add([text]));
            }
            return;
          }
          if (event.key === "Backspace" && text === "" && tags.length > 0) {
            event.preventDefault();
            if (armed) removeAt(tags.length - 1, "input");
            else {
              setArmed(true);
              announce(t.armed(tags[tags.length - 1]!));
            }
            return;
          }
          if (logicalKey(event) === "ArrowLeft" && event.currentTarget.selectionStart === 0 && event.currentTarget.selectionEnd === 0 && tags.length) {
            event.preventDefault();
            focusTag(tags.length - 1);
            return;
          }
          if (event.key === "Escape") setArmed(false);
        }}
        onBlur={(event) => {
          setArmed(false);
          onBlur?.(event);
        }}
        className={cn(
          "h-6 min-w-24 flex-1 bg-transparent px-1 text-body-sm text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed",
          className,
        )}
        {...props}
        {...field}
      />
      {name && tags.map((tag, i) => <input key={i} type="hidden" name={name} value={tag} disabled={disabled} />)}
    </div>
  );
}
