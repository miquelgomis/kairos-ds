"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { CheckIcon, CopyIcon } from "../lib/icons.tsx";
import { Button, type ButtonProps } from "./button.tsx";
import { controlClasses } from "./input.tsx";

export type CopyState = "idle" | "copied" | "error";

/** Write text to the clipboard, falling back to a hidden textarea when the Clipboard API is missing or denied. */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the legacy path
  }
  if (typeof document === "undefined") return false;
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  Object.assign(area.style, { position: "fixed", top: "0", left: "0", opacity: "0", pointerEvents: "none" });
  const active = document.activeElement as HTMLElement | null;
  document.body.append(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  area.remove();
  active?.focus?.();
  return ok;
}

export interface UseCopyOptions {
  /** ms the confirmed state lasts. Default 2000. */
  timeout?: number;
  /** Spoken on success. Default "Copied to clipboard". */
  copiedMessage?: string;
  /** Spoken on failure. Default "Could not copy. Select the text and copy it manually." */
  errorMessage?: string;
  onCopy?: (value: string) => void;
  onError?: () => void;
}

/** Copy with a confirmed state and one screen-reader announcement. */
export function useCopy({ timeout = 2000, copiedMessage = "Copied to clipboard", errorMessage = "Could not copy. Select the text and copy it manually.", onCopy, onError }: UseCopyOptions = {}) {
  const [state, setState] = React.useState<CopyState>("idle");
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  const copy = React.useCallback(
    async (value: string | (() => string | Promise<string>)) => {
      // A value function that throws or rejects is a failed copy, like a denied clipboard.
      let text: string | undefined;
      try {
        text = typeof value === "function" ? await value() : value;
      } catch {
        text = undefined;
      }
      const ok = text !== undefined && (await copyText(text));
      clearTimeout(timer.current);
      setState(ok ? "copied" : "error");
      announce(ok ? copiedMessage : errorMessage, ok ? "polite" : "assertive");
      if (ok && text !== undefined) onCopy?.(text);
      else onError?.();
      timer.current = setTimeout(() => setState("idle"), timeout);
      return ok;
    },
    [timeout, copiedMessage, errorMessage, onCopy, onError],
  );
  return { state, copy };
}

export interface CopyButtonLabels {
  /** Name and visible label. The label prop wins. */
  copy: string;
  /** While confirmed. The copiedLabel prop wins. */
  copied: string;
  failed: string;
  /** Spoken on success. The copiedMessage prop wins. */
  copiedMessage: string;
  /** Spoken on failure. The errorMessage prop wins. */
  errorMessage: string;
  /** CopyField's button: "Copy webhook URL". */
  copyField: (label: string) => string;
}

export const defaultCopyButtonLabels: CopyButtonLabels = {
  copy: "Copy",
  copied: "Copied",
  failed: "Copy failed",
  copiedMessage: "Copied to clipboard",
  errorMessage: "Could not copy. Select the text and copy it manually.",
  copyField: (label) => `Copy ${label.charAt(0).toLowerCase()}${label.slice(1)}`,
};

export interface CopyButtonProps extends Omit<ButtonProps, "value" | "onCopy" | "onError">, UseCopyOptions {
  /** What to copy: a string, or a function that returns it (read at click time). */
  value: string | (() => string | Promise<string>);
  /** Accessible name / visible label. Default "Copy". */
  label?: string;
  /** Label while confirmed. Default "Copied". */
  copiedLabel?: string;
  /** Show the label next to the icon. Default false (icon-only, named by label). */
  showLabel?: boolean;
  /** Replace the copy glyph, from any icon source. */
  icon?: React.ReactNode;
  /** Every string, for translation; label, copiedLabel, copiedMessage and errorMessage still win. Defaults in defaultCopyButtonLabels. */
  labels?: Partial<CopyButtonLabels>;
}

/** Copies a value, confirms with a check and a polite announcement, and falls back when the Clipboard API is denied. */
export function CopyButton({
  value,
  label: labelProp,
  copiedLabel: copiedLabelProp,
  showLabel = false,
  icon,
  timeout,
  copiedMessage,
  errorMessage,
  onCopy,
  onError,
  variant = "ghost",
  size,
  className,
  onClick,
  children,
  labels,
  ...props
}: CopyButtonProps) {
  const t = { ...defaultCopyButtonLabels, ...labels };
  const label = labelProp ?? t.copy;
  const copiedLabel = copiedLabelProp ?? t.copied;
  const { state, copy } = useCopy({
    timeout,
    copiedMessage: copiedMessage ?? t.copiedMessage,
    errorMessage: errorMessage ?? t.errorMessage,
    onCopy,
    onError,
  });
  const glyph =
    state === "copied" ? (
      <CheckIcon key="done" className="animate-snap-in" />
    ) : (
      <span key="idle" className="inline-flex">{icon ?? <CopyIcon />}</span>
    );
  const text = state === "copied" ? copiedLabel : state === "error" ? t.failed : label;
  const iconOnly = !showLabel && children == null;
  return (
    <Button
      data-slot="copy-button"
      data-state={state}
      type="button"
      variant={variant}
      size={size ?? (iconOnly ? "icon-sm" : "sm")}
      aria-label={iconOnly ? text : undefined}
      title={iconOnly ? label : undefined}
      className={cn("data-[state=copied]:text-foreground", className)}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) void copy(value);
      }}
      {...props}
    >
      <span aria-hidden="true" className="inline-flex">{glyph}</span>
      {children ?? (showLabel ? <span>{text}</span> : null)}
    </Button>
  );
}

export interface CopyFieldProps extends Omit<React.ComponentProps<"div">, "onCopy"> {
  /** The value shown read-only and copied. */
  value: string;
  /** Accessible name of the field, e.g. "Webhook URL". */
  label: string;
  /** Machine text (IDs, URLs, keys) is mono. Default true. */
  mono?: boolean;
  onCopy?: (value: string) => void;
  /** Strings of the copy button. Defaults in defaultCopyButtonLabels. */
  labels?: Partial<CopyButtonLabels>;
}

/** A read-only value with a copy button attached: IDs, URLs, webhook endpoints. Selecting the field selects the whole value. */
export function CopyField({ value, label, mono = true, onCopy, labels, className, ...props }: CopyFieldProps) {
  const copyField = labels?.copyField ?? defaultCopyButtonLabels.copyField;
  return (
    <div data-slot="copy-field" className={cn("flex w-full min-w-0 items-center gap-1", className)} {...props}>
      <input
        data-slot="copy-field-input"
        readOnly
        value={value}
        aria-label={label}
        onFocus={(e) => e.currentTarget.select()}
        className={cn(controlClasses, "h-9 flex-1 px-3 read-only:bg-card", mono && "font-mono text-code")}
      />
      <CopyButton value={value} label={copyField(label)} labels={labels} variant="outline" size="icon" onCopy={onCopy} />

    </div>
  );
}
