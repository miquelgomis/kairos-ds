"use client";

import * as React from "react";
import { Direction, Toast as ToastPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { iconHost } from "./icon.tsx";
import { CloseIcon } from "../lib/icons.tsx";

export type ToastTone = "neutral" | "success" | "danger" | "ai";

export interface ToastOptions {
  description?: React.ReactNode;
  tone?: ToastTone;
  /** Icon before the title, from any source; replaces the tone dot. Decorative. */
  icon?: React.ReactNode;
  /**
   * ms before it closes. Pauses while hovered, focused, or the window is
   * blurred. Default 5000; Infinity keeps it until dismissed. NaN, 0 or a
   * negative value uses the default.
   */
  duration?: number;
  /** One action. `altText` says how to do it without the toast, for screen-reader users. */
  action?: { label: string; altText: string; onClick: () => void };
  /** "foreground" interrupts screen readers; use only for results the user just asked for. */
  priority?: "foreground" | "background";
}

interface ToastRecord extends ToastOptions {
  id: number;
  title: React.ReactNode;
  open: boolean;
}

let records: ToastRecord[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

function setOpen(id: number, open: boolean) {
  records = records.map((r) => (r.id === id ? { ...r, open } : r));
  emit();
}

/** Toasts kept at once. Past it the oldest is dropped: a closing one first, then one without an action. */
const MAX_TOASTS = 5;

function trim(list: ToastRecord[]): ToastRecord[] {
  const out = [...list];
  while (out.length > MAX_TOASTS) {
    // A toast with an action is never dropped unseen: it stays until it closes.
    let i = out.findIndex((r) => !r.open);
    if (i === -1) i = out.findIndex((r) => !r.action);
    if (i === -1) break;
    out.splice(i, 1);
  }
  return out;
}

/** A usable duration: Infinity stays (never closes); NaN, 0 or negative is the default. */
function toastDuration(duration: number | undefined): number {
  if (duration === Infinity) return Infinity;
  return typeof duration === "number" && Number.isFinite(duration) && duration > 0 ? duration : 5000;
}

/**
 * Show a toast. Returns a function that dismisses it. At most five show at
 * once: a sixth drops the oldest toast without an action (toasts with an
 * action stay until they close).
 */
export function toast(title: React.ReactNode, options: ToastOptions = {}): () => void {
  const id = nextId++;
  records = trim([...records, { id, title, open: true, ...options }]);
  emit();
  return () => setOpen(id, false);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const toneClasses: Record<ToastTone, string> = {
  neutral: "[--toast-tone:transparent] [&_[data-slot=toast-title]]:before:hidden",
  success: "[--toast-tone:var(--success)]",
  danger: "[--toast-tone:var(--destructive)]",
  ai: "[--toast-tone:var(--ai)]",
};

export interface ToasterLabels {
  /** Name of the region; {hotkey} is replaced with the shortcut. */
  region: string;
  /** Name of each toast's close button. */
  dismiss: string;
}

export const defaultToasterLabels: ToasterLabels = {
  region: "Notifications ({hotkey})",
  dismiss: "Dismiss",
};

/**
 * Mount once, near the root. Toasts stack in the bottom end corner (bottom-right,
 * bottom-left in right-to-left; bottom on small screens) and swipe away
 * towards that edge. The direction comes from the nearest LocaleProvider.
 */
export function Toaster({
  label,
  labels: labelsProp,
  ...props
}: React.ComponentProps<typeof ToastPrimitive.Viewport> & {
  /** Every string, for translation (label wins). Defaults in defaultToasterLabels. */
  labels?: Partial<ToasterLabels>;
}) {
  const labels = { ...defaultToasterLabels, ...labelsProp };
  const list = React.useSyncExternalStore(subscribe, () => records, () => records);
  const dir = Direction.useDirection();
  return (
    <ToastPrimitive.Provider swipeDirection={dir === "rtl" ? "left" : "right"}>
      {list.map((t) => (
        <ToastPrimitive.Root
          key={t.id}
          data-slot="toast"
          data-tone={t.tone ?? "neutral"}
          open={t.open}
          duration={toastDuration(t.duration)}
          type={t.priority ?? "background"}
          onOpenChange={(open) => {
            setOpen(t.id, open);
            if (!open) setTimeout(() => { records = records.filter((r) => r.id !== t.id); emit(); }, 400);
          }}
          className={cn(
            "group pointer-events-auto relative grid grid-cols-[1fr_auto] items-start gap-x-3 gap-y-1 overflow-hidden rounded-2xl border border-border bg-popover p-4 pe-10 text-popover-foreground shadow-lg",
            toneClasses[t.tone ?? "neutral"],
            "data-[state=open]:animate-enter-toast data-[state=closed]:animate-exit-toast",
            "data-[swipe=move]:translate-x-(--radix-toast-swipe-move-x) data-[swipe=cancel]:translate-x-0 data-[swipe=cancel]:transition-transform data-[swipe=end]:animate-exit-toast",
          )}
        >
          <ToastPrimitive.Title
            data-slot="toast-title"
            className={cn(
              "flex items-center gap-2 text-label",
              t.icon == null && "before:size-2.5 before:shrink-0 before:rounded-full before:bg-(--toast-tone) before:content-['']",
              iconHost,
            )}
          >
            {t.icon != null ? (
              <span data-slot="toast-icon" aria-hidden="true" className="inline-flex shrink-0 items-center text-(--toast-tone) group-data-[tone=neutral]:text-muted-foreground">
                {t.icon}
              </span>
            ) : null}
            {t.title}
          </ToastPrimitive.Title>
          {/* Time left before it closes, as a hairline that runs down. It holds while hovered or focused. */}
          {toastDuration(t.duration) !== Infinity ? (
            <span
              aria-hidden="true"
              data-slot="toast-timer"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 origin-left bg-primary/60 animate-draw-x group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused] rtl:origin-right"
              style={{ animationDuration: `${toastDuration(t.duration)}ms`, animationTimingFunction: "linear", animationDirection: "reverse", animationFillMode: "both" }}
            />
          ) : null}
          {t.description ? (
            <ToastPrimitive.Description data-slot="toast-description" className="col-start-1 text-body-sm text-muted-foreground">
              {t.description}
            </ToastPrimitive.Description>
          ) : null}
          {t.action ? (
            <ToastPrimitive.Action
              data-slot="toast-action"
              altText={t.action.altText}
              onClick={t.action.onClick}
              className={cn(
                "col-start-2 row-span-2 row-start-1 self-center rounded-full border border-input px-3 py-1 text-label",
                "pressable hover:bg-accent focus-ring",
              )}
            >
              {t.action.label}
            </ToastPrimitive.Action>
          ) : null}
          <ToastPrimitive.Close
            data-slot="toast-close"
            aria-label={labels.dismiss}
            className="absolute top-3 end-3 grid size-7 place-content-center rounded-full text-muted-foreground pressable hover:bg-accent hover:text-foreground focus-ring"
          >
            <CloseIcon className="size-3.5" />
          </ToastPrimitive.Close>
        </ToastPrimitive.Root>
      ))}
      <ToastPrimitive.Viewport
        data-slot="toast-viewport"
        label={label ?? labels.region}
        className="fixed end-0 bottom-0 z-toast flex max-h-dvh w-full flex-col gap-2 p-4 outline-none sm:max-w-sm"
        {...props}
      />
    </ToastPrimitive.Provider>
  );
}
