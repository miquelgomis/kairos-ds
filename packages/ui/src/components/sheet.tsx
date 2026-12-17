"use client";

import * as React from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { CloseIcon } from "../lib/icons.tsx";

type SheetContextValue = { setOpen: (open: boolean) => void };
const SheetContext = React.createContext<SheetContextValue | null>(null);

/** A panel that slides in from an edge of the screen. Built on Dialog: same props. */
export function Sheet({ open: openProp, defaultOpen = false, onOpenChange, ...props }: React.ComponentProps<typeof DialogPrimitive.Root>) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolled;
  const setOpen = React.useCallback(
    (next: boolean) => {
      if (openProp === undefined) setUncontrolled(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange],
  );
  const ctx = React.useMemo(() => ({ setOpen }), [setOpen]);
  return (
    <SheetContext.Provider value={ctx}>
      <DialogPrimitive.Root open={open} onOpenChange={setOpen} {...props} />
    </SheetContext.Provider>
  );
}

export function SheetTrigger(props: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="sheet-trigger" {...props} />;
}

export function SheetClose(props: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="sheet-close" {...props} />;
}

export const SheetPortal = DialogPrimitive.Portal;

export function SheetOverlay({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="sheet-overlay"
      className={cn(
        "fixed inset-0 z-overlay bg-ink/60",
        "data-[state=open]:animate-scrim-in data-[state=closed]:animate-scrim-out",
        className,
      )}
      {...props}
    />
  );
}

export type SheetSide = "top" | "right" | "bottom" | "left";

export interface SheetContentProps extends React.ComponentProps<typeof DialogPrimitive.Content> {
  side?: SheetSide;
  /** Show the close button in the corner. Default true. */
  showClose?: boolean;
  /** Bottom sheets only: a drag handle that closes the sheet when pulled down. Default true. */
  swipeToClose?: boolean;
  /** Every string, for translation. Defaults in defaultSheetLabels. */
  labels?: Partial<SheetLabels>;
}

export interface SheetLabels {
  /** Name of the close button in the corner. */
  close: string;
}

export const defaultSheetLabels: SheetLabels = { close: "Close" };

/*
 * Motion: the shared enter/exit keyframes translate by `--kairos-enter-y`
 * multiplied by `--kairos-from-x/y`. A large multiplier turns the popover's
 * small nudge into a slide from the edge, and because the base distance is a
 * motion-tier token, reduced and off tiers still collapse it to a fade.
 */
const sideClasses: Record<SheetSide, string> = {
  right:
    "inset-y-0 right-0 h-full w-[min(26rem,calc(100%-3rem))] rounded-l-3xl border-l [--kairos-from-x:20] [--kairos-from-y:0]",
  left:
    "inset-y-0 left-0 h-full w-[min(26rem,calc(100%-3rem))] rounded-r-3xl border-r [--kairos-from-x:-20] [--kairos-from-y:0]",
  top: "inset-x-0 top-0 max-h-[85dvh] rounded-b-3xl border-b [--kairos-from-y:-16]",
  bottom:
    "inset-x-0 bottom-0 max-h-[85dvh] rounded-t-3xl border-t pb-[env(safe-area-inset-bottom)] [--kairos-from-y:16]",
};

export function SheetContent({
  className,
  children,
  side = "right",
  showClose = true,
  swipeToClose = true,
  labels,
  style,
  ...props
}: SheetContentProps) {
  const ctx = React.useContext(SheetContext);
  const [drag, setDrag] = React.useState(0);
  const [dragging, setDragging] = React.useState(false);
  const start = React.useRef<{ y: number; t: number } | null>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);
  const handle = side === "bottom" && swipeToClose;

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    start.current = { y: event.clientY, t: event.timeStamp };
    setDragging(true);
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!start.current) return;
    setDrag(Math.max(0, event.clientY - start.current.y));
  };
  const onPointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!start.current) return;
    const dy = Math.max(0, event.clientY - start.current.y);
    const velocity = dy / Math.max(1, event.timeStamp - start.current.t);
    const height = contentRef.current?.offsetHeight ?? 400;
    start.current = null;
    setDragging(false);
    if (dy > height * 0.3 || velocity > 0.5) ctx?.setOpen(false);
    else setDrag(0);
  };

  return (
    <SheetPortal>
      <SheetOverlay />
      <DialogPrimitive.Content
        ref={contentRef}
        data-slot="sheet-content"
        data-side={side}
        data-dragging={dragging ? "" : undefined}
        className={cn(
          "fixed z-modal flex flex-col gap-4 overflow-y-auto border-border bg-popover text-popover-foreground shadow-lg outline-none",
          "[--kairos-enter-scale:1]",
          "data-[state=open]:animate-enter-overlay data-[state=closed]:animate-exit-overlay",
          "transition-transform motion-layout data-dragging:transition-none",
          sideClasses[side],
          className,
        )}
        style={drag ? { ...style, transform: `translateY(${drag}px)` } : style}
        {...props}
      >
        {handle ? (
          <div
            data-slot="sheet-handle"
            aria-hidden="true"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
            className="sticky top-0 -mb-4 flex h-6 shrink-0 cursor-grab touch-none justify-center pt-2.5 active:cursor-grabbing"
          >
            <span className="h-1.5 w-10 rounded-full bg-foreground/25" />
          </div>
        ) : null}
        {children}
        {showClose ? (
          <DialogPrimitive.Close
            data-slot="sheet-close"
            className={cn(
              "absolute top-4 right-4 grid size-8 place-content-center rounded-full text-muted-foreground",
              "pressable hover:bg-accent hover:text-accent-foreground",
              "focus-ring",
            )}
          >
            <CloseIcon aria-hidden className="size-4" />
            <span className="sr-only">{labels?.close ?? defaultSheetLabels.close}</span>
          </DialogPrimitive.Close>
        ) : null}
      </DialogPrimitive.Content>
    </SheetPortal>
  );
}

export function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sheet-header" className={cn("grid gap-1.5 p-6 pe-14 pb-0", className)} {...props} />;
}

/** Scrollable middle region; header and footer stay put. */
export function SheetBody({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sheet-body" className={cn("grid flex-1 gap-4 px-6", className)} {...props} />;
}

export function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn("mt-auto flex flex-col-reverse gap-2 p-6 pt-0 sm:flex-row sm:justify-end", className)}
      {...props}
    />
  );
}

export function SheetTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return <DialogPrimitive.Title data-slot="sheet-title" className={cn("font-display text-heading-3 text-balance", className)} {...props} />;
}

export function SheetDescription({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-body-sm text-muted-foreground", className)}
      {...props}
    />
  );
}
