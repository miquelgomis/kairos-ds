"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { OctagonAlertIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";

export interface SaveBarProps extends Omit<React.ComponentProps<"div">, "onSubmit"> {
  /** Show the bar: the form has unsaved changes. */
  open: boolean;
  onSave?: () => void;
  onDiscard?: () => void;
  /** Saving in progress: Save shows pending, Discard is disabled. */
  saving?: boolean;
  /** A save error, shown in the bar. */
  error?: React.ReactNode;
  /** Default labels.message, "Unsaved changes". */
  message?: React.ReactNode;
  /** Wins over labels.save. */
  saveLabel?: string;
  /** Wins over labels.discard. */
  discardLabel?: string;
  /**
   * Keep people from losing changes. "unload" asks before closing or
   * reloading the tab; "links" also stops in-page link clicks and draws
   * attention to the bar instead. Default "unload".
   */
  guard?: "none" | "unload" | "links";
  /** ⌘S / Ctrl+S saves while the bar is open. Default true. */
  saveShortcut?: boolean;
  /** "fixed" floats over the page bottom; "sticky" sticks to the bottom of its scroll container. Default "fixed". */
  position?: "fixed" | "sticky";
  /** The id of the <form> the Save button submits, instead of calling onSave. */
  form?: string;
  /** Every string, for translation. Defaults in defaultSaveBarLabels. */
  labels?: Partial<SaveBarLabels>;
}

export interface SaveBarLabels {
  message: string;
  save: string;
  discard: string;
  saving: string;
  /** Announced when the bar opens; `message` is the bar's text. */
  opened: (message: string) => string;
  /** Announced when a link is blocked. */
  leaving: string;
}

export const defaultSaveBarLabels: SaveBarLabels = {
  message: "Unsaved changes",
  save: "Save",
  discard: "Discard",
  saving: "Saving…",
  opened: (message) => `${message}. Save or discard.`,
  leaving: "Save or discard your changes before leaving.",
};

/**
 * The contextual save bar: appears when a form becomes dirty with Discard and
 * Save, guards against leaving with unsaved changes, and shows saving and
 * error states.
 */
export function SaveBar({
  open,
  onSave,
  onDiscard,
  saving = false,
  error,
  message: messageProp,
  saveLabel: saveLabelProp,
  discardLabel: discardLabelProp,
  guard = "unload",
  saveShortcut = true,
  position = "fixed",
  form,
  labels: labelsProp,
  className,
  onFocus,
  ...props
}: SaveBarProps) {
  const l = { ...defaultSaveBarLabels, ...labelsProp };
  const message = messageProp ?? l.message;
  const saveLabel = saveLabelProp ?? l.save;
  const discardLabel = discardLabelProp ?? l.discard;
  const barRef = React.useRef<HTMLDivElement>(null);
  const [nudge, setNudge] = React.useState(0);
  // Strings, so a new labels object each render doesn't announce again.
  const openedText = l.opened(typeof message === "string" ? message : l.message);
  const leavingText = l.leaving;

  // Announced when the bar appears, once: a message that changes while it is open ("Unsaved changes (2 fields)")
  // is not news. The text is read through a ref so the effect depends on `open` alone.
  const openedRef = React.useRef(openedText);
  React.useLayoutEffect(() => {
    openedRef.current = openedText;
  });
  React.useEffect(() => {
    if (open) announce(openedRef.current);
  }, [open]);

  // Focus inside the bar when it closes (Save or Discard pressed, then open turns false) would fall to
  // <body>. It goes back to where it came from, else the form the bar saves, else <main>, else the
  // bar's own container, the page's <h1> or its first focusable element (a bar open from mount on a
  // bare page), so focus is never left on <body>.
  const cameFrom = React.useRef<HTMLElement | null>(null);
  const formIdRef = React.useRef(form);
  React.useLayoutEffect(() => {
    formIdRef.current = form;
  });
  const attachBar = React.useCallback(
    (node: HTMLDivElement | null) => {
      barRef.current = node;
      if (!node) return;
      const container = node.parentElement;
      return () => {
        barRef.current = null;
        if (typeof document === "undefined" || !node.contains(document.activeElement)) return;
        const origin = cameFrom.current;
        cameFrom.current = null;
        const formId = formIdRef.current;
        const firstFocusable = [
          ...document.querySelectorAll<HTMLElement>("a[href], button, input, select, textarea, [tabindex]:not([tabindex='-1'])"),
        ].find((el) => !node.contains(el) && !el.matches(":disabled"));
        const target = [
          origin,
          formId ? document.getElementById(formId) : null,
          document.querySelector<HTMLElement>("main"),
          container && container !== document.body ? container : null,
          document.querySelector<HTMLElement>("h1"),
          firstFocusable ?? null,
        ].find(
          (el): el is HTMLElement => !!el && el.isConnected && !node.contains(el) && !el.matches(":disabled"),
        );
        if (!target) return;
        if (target !== origin && !target.matches("a[href], button, input, select, textarea, [tabindex]")) {
          // A form or <main> takes focus for this once, then drops the tabindex again.
          target.setAttribute("tabindex", "-1");
          target.addEventListener("blur", () => target.removeAttribute("tabindex"), { once: true });
        }
        target.focus({ preventScroll: true });
      };
    },
    [],
  );

  React.useEffect(() => {
    if (!open || guard === "none") return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    const onClick = (event: MouseEvent) => {
      if (guard !== "links" || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
      const anchor = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor || barRef.current?.contains(anchor) || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin || (url.pathname === window.location.pathname && url.hash)) return;
      event.preventDefault();
      event.stopPropagation();
      setNudge((n) => n + 1);
      announce(leavingText, "assertive");
      barRef.current?.querySelector<HTMLElement>("[data-slot=save-bar-save]")?.focus();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [open, guard, leavingText]);

  React.useEffect(() => {
    if (!open || !saveShortcut || (!onSave && !form)) return;
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (saving) return;
        if (form) (document.getElementById(form) as HTMLFormElement | null)?.requestSubmit();
        else onSave?.();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, saveShortcut, onSave, form, saving]);

  if (!open) return null;
  return (
    <div
      ref={attachBar}
      onFocus={(event) => {
        onFocus?.(event);
        const from = event.relatedTarget as HTMLElement | null;
        if (from && !event.currentTarget.contains(from)) cameFrom.current = from;
      }}
      role="region"
      aria-label={typeof message === "string" ? message : l.message}
      data-slot="save-bar"
      data-state={saving ? "saving" : error ? "error" : "dirty"}
      className={cn(
        "z-header flex justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]",
        position === "fixed" ? "pointer-events-none fixed inset-x-0 bottom-0" : "sticky bottom-0",
        className,
      )}
      {...props}
    >
      <div
        key={nudge}
        data-slot="save-bar-surface"
        className={cn(
          "pointer-events-auto flex w-full max-w-2xl flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-border bg-popover p-2 ps-4 text-popover-foreground shadow-lg",
          // re-keyed on a blocked navigation, so it enters again and draws the eye
          "animate-enter-toast",
        )}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2 text-label">
          {error ? (
            <>
              <OctagonAlertIcon className="size-4 shrink-0 text-destructive" />
              <span data-slot="save-bar-error" role="alert" className="min-w-0 text-body-sm font-medium text-destructive">
                {error}
              </span>
            </>
          ) : (
            <>
              <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-warning" />
              <span data-slot="save-bar-message" className="truncate">{message}</span>
            </>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2 max-sm:w-full max-sm:[&>*]:flex-1">
          <Button data-slot="save-bar-discard" type="button" variant="ghost" size="sm" disabled={saving} onClick={onDiscard}>
            {discardLabel}
          </Button>
          <Button
            data-slot="save-bar-save"
            type={form ? "submit" : "button"}
            form={form}
            size="sm"
            pending={saving}
            onClick={form ? undefined : onSave}
          >
            {saving ? l.saving : saveLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
