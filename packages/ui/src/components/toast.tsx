"use client";

import * as React from "react";
import { Toast as ToastPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { CloseIcon } from "../lib/icons.tsx";

export type ToastTone = "neutral" | "success" | "danger" | "ai";

export interface ToastOptions {
  description?: React.ReactNode;
  tone?: ToastTone;
  /** ms before it closes. Pauses while hovered, focused, or the window is blurred. Default 5000. */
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

/** Show a toast. Returns a function that dismisses it. */
export function toast(title: React.ReactNode, options: ToastOptions = {}): () => void {
  const id = nextId++;
  records = [...records, { id, title, open: true, ...options }].slice(-5);
  emit();
  return () => setOpen(id, false);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const toneClasses: Record<ToastTone, string> = {
  neutral: "",
  success: "border-l-success",
  danger: "border-l-destructive",
  ai: "border-l-ai",
};

/** Mount once, near the root. Toasts stack in the bottom-right corner (bottom on small screens). */
export function Toaster({ label = "Notifications ({hotkey})", ...props }: React.ComponentProps<typeof ToastPrimitive.Viewport>) {
  const list = React.useSyncExternalStore(subscribe, () => records, () => records);
  return (
    <ToastPrimitive.Provider swipeDirection="right">
      {list.map((t) => (
        <ToastPrimitive.Root
          key={t.id}
          data-slot="toast"
          data-tone={t.tone ?? "neutral"}
          open={t.open}
          duration={t.duration ?? 5000}
          type={t.priority ?? "background"}
          onOpenChange={(open) => {
            setOpen(t.id, open);
            if (!open) setTimeout(() => { records = records.filter((r) => r.id !== t.id); emit(); }, 400);
          }}
          className={cn(
            "group pointer-events-auto relative grid grid-cols-[1fr_auto] items-start gap-x-3 gap-y-1 rounded-lg border border-border border-l-2 bg-popover p-4 pr-10 text-popover-foreground shadow-lg",
            toneClasses[t.tone ?? "neutral"],
            "data-[state=open]:animate-enter-toast data-[state=closed]:animate-exit-toast",
            "data-[swipe=move]:translate-x-(--radix-toast-swipe-move-x) data-[swipe=cancel]:translate-x-0 data-[swipe=cancel]:transition-transform data-[swipe=end]:animate-exit-toast",
          )}
        >
          <ToastPrimitive.Title data-slot="toast-title" className="text-label">{t.title}</ToastPrimitive.Title>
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
                "col-start-2 row-span-2 row-start-1 self-center rounded-md border border-border px-2.5 py-1 text-label",
                "transition-colors motion-hover hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring",
              )}
            >
              {t.action.label}
            </ToastPrimitive.Action>
          ) : null}
          <ToastPrimitive.Close
            data-slot="toast-close"
            aria-label="Dismiss"
            className="absolute top-3 right-3 grid size-6 place-content-center rounded-sm text-muted-foreground transition-colors motion-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            <CloseIcon className="size-3.5" />
          </ToastPrimitive.Close>
        </ToastPrimitive.Root>
      ))}
      <ToastPrimitive.Viewport
        data-slot="toast-viewport"
        label={label}
        className="fixed right-0 bottom-0 z-[100] flex max-h-dvh w-full flex-col gap-2 p-4 outline-none sm:max-w-sm"
        {...props}
      />
    </ToastPrimitive.Provider>
  );
}
