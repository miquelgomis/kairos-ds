"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { PaperclipIcon } from "../lib/icons.tsx";
import { checkFiles, describeAcceptedTypes, hasFiles, previewDrag, readDroppedFiles, type FileRejection, type FileRules } from "./dropzone.tsx";
import { useLocale } from "./locale-provider.tsx";

export interface FileDropOverlayProps extends Omit<React.ComponentProps<"div">, "children" | "title">, FileRules {
  /**
   * Where dragging files shows the overlay. "window" (default): anywhere on
   * the page, the overlay covers the viewport. A ref: only that element,
   * which must be positioned (relative); the overlay covers it.
   */
  target?: "window" | React.RefObject<HTMLElement | null>;
  onFilesAccepted?: (files: File[]) => void;
  onFilesRejected?: (rejections: FileRejection[]) => void;
  disabled?: boolean;
  /** Main line. Default "Drop to attach". */
  title?: React.ReactNode;
  /** Second line. Default: the accepted types. */
  hint?: React.ReactNode;
  /** Replace the paperclip with any icon (lucide, an icon font span, an img). Sized to 24px. */
  icon?: React.ReactNode;
  children?: React.ReactNode;
}

const noopSubscribe = () => () => {};

/**
 * The "drop anywhere" layer of a chat or an inbox: it appears only while
 * files are dragged over the window (or a region), says what will happen,
 * and catches the drop so the browser never navigates to the file. It is a
 * pointer shortcut: keep an attach button for keyboard and touch.
 */
export function FileDropOverlay({
  target = "window",
  onFilesAccepted,
  onFilesRejected,
  disabled = false,
  title = "Drop to attach",
  hint,
  icon,
  accept,
  maxSize,
  minSize,
  maxFiles,
  count,
  multiple = true,
  className,
  children,
  ...props
}: FileDropOverlayProps) {
  const { locale } = useLocale();
  const [state, setState] = React.useState<"hidden" | "accept" | "reject" | "partial">("hidden");
  // The portal needs document.body, so nothing renders on the server or while hydrating.
  const mounted = React.useSyncExternalStore(noopSubscribe, () => true, () => false);
  const rules = React.useMemo(() => ({ accept, maxSize, minSize, maxFiles, count, multiple }), [accept, maxSize, minSize, maxFiles, count, multiple]);
  const latest = React.useRef({ onFilesAccepted, onFilesRejected, rules, locale, disabled });
  React.useLayoutEffect(() => {
    latest.current = { onFilesAccepted, onFilesRejected, rules, locale, disabled };
  });


  React.useEffect(() => {
    const el: EventTarget | null = target === "window" ? window : target.current;
    if (!el) return;
    let depth = 0;
    const enter = (event: Event) => {
      const e = event as DragEvent;
      if (latest.current.disabled || !hasFiles(e.dataTransfer)) return;
      e.preventDefault();
      depth++;
      const preview = previewDrag(e.dataTransfer, latest.current.rules);
      const rejected = preview.filter((p) => p.status === "reject").length;
      setState(preview.length > 0 && rejected === preview.length ? "reject" : rejected ? "partial" : "accept");
    };
    const over = (event: Event) => {
      const e = event as DragEvent;
      if (latest.current.disabled || !hasFiles(e.dataTransfer)) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
    };
    const leave = (event: Event) => {
      const e = event as DragEvent;
      if (!hasFiles(e.dataTransfer)) return;
      depth = Math.max(0, depth - 1);
      // Leaving the window reports a null relatedTarget: hide at once.
      if (depth === 0 || (target === "window" && !e.relatedTarget)) {
        depth = 0;
        setState("hidden");
      }
    };
    const drop = (event: Event) => {
      const e = event as DragEvent;
      if (!hasFiles(e.dataTransfer)) return;
      e.preventDefault();
      depth = 0;
      setState("hidden");
      if (latest.current.disabled || !e.dataTransfer) return;
      void readDroppedFiles(e.dataTransfer).then((files) => {
        const { rules: r, locale: l } = latest.current;
        const { accepted, rejected } = checkFiles(files, r, l);
        if (accepted.length) latest.current.onFilesAccepted?.(accepted);
        if (rejected.length) latest.current.onFilesRejected?.(rejected);
        announce(
          [
            accepted.length ? `${accepted.length} ${accepted.length === 1 ? "file" : "files"} attached.` : "",
            rejected.length ? `${rejected.length} not attached. ${rejected[0]!.message}` : "",
          ]
            .filter(Boolean)
            .join(" "),
        );
      });
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        depth = 0;
        setState("hidden");
      }
    };
    el.addEventListener("dragenter", enter);
    el.addEventListener("dragover", over);
    el.addEventListener("dragleave", leave);
    el.addEventListener("drop", drop);
    window.addEventListener("keydown", escape);
    return () => {
      el.removeEventListener("dragenter", enter);
      el.removeEventListener("dragover", over);
      el.removeEventListener("dragleave", leave);
      el.removeEventListener("drop", drop);
      window.removeEventListener("keydown", escape);
    };
  }, [target]);

  if (!mounted || state === "hidden") return null;

  const line =
    state === "reject" ? "These files can't be attached" : state === "partial" ? "Some of these files can't be attached" : title;
  const sub = hint ?? (accept ? describeAcceptedTypes(accept, locale) : null);

  const overlay = (
    <div
      data-slot="file-drop-overlay"
      data-state={state}
      aria-hidden="true"
      className={cn(
        target === "window" ? "fixed inset-0 z-overlay" : "absolute inset-0 z-20",
        "pointer-events-none grid place-items-center bg-background/80 p-4 animate-fade-in",
        className,
      )}
      {...props}
    >
      {children ?? (
        <div
          className={cn(
            "grid size-full max-h-full place-content-center justify-items-center gap-2 rounded-3xl border-2 border-dashed p-4 text-center animate-snap-in",
            state === "reject" ? "border-destructive text-destructive" : state === "partial" ? "border-warning" : "border-foreground",
          )}
        >
          <span
            className={cn(
              "mb-1 grid size-14 place-content-center rounded-full",
              "[&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-6 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-6 [&_img]:size-6",
              state === "reject" ? "bg-destructive text-destructive-foreground" : state === "partial" ? "bg-warning text-warning-foreground" : "bg-foreground text-background",
            )}
          >
            {icon ?? <PaperclipIcon />}
          </span>
          <p className="font-display text-heading-3 text-balance text-foreground">{line}</p>
          {sub && <p className="text-body-sm text-pretty text-muted-foreground">{sub}</p>}
        </div>
      )}
    </div>
  );

  return target === "window" ? createPortal(overlay, document.body) : overlay;
}
