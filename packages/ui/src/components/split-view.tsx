"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";
import { ChevronLeftIcon } from "../lib/icons.tsx";

type SplitBreakpoint = "md" | "lg";
const query: Record<SplitBreakpoint, string> = { md: "(max-width: 47.99rem)", lg: "(max-width: 63.99rem)" };

interface SplitViewContextValue {
  detailOpen: boolean;
  setDetailOpen: (open: boolean) => void;
  breakpoint: SplitBreakpoint;
  listRef: React.RefObject<HTMLDivElement | null>;
  detailRef: React.RefObject<HTMLDivElement | null>;
}

const SplitViewContext = React.createContext<SplitViewContextValue | null>(null);

function useSplitView(part: string) {
  const ctx = React.useContext(SplitViewContext);
  if (!ctx) throw new Error(`<${part}> must be used inside <SplitView>.`);
  return ctx;
}

export interface SplitViewProps extends React.ComponentProps<"div"> {
  /** Whether the detail is showing. On narrow screens only one pane shows at a time. */
  detailOpen?: boolean;
  defaultDetailOpen?: boolean;
  onDetailOpenChange?: (open: boolean) => void;
  /** Below this breakpoint the panes stack: list first, detail when opened. Default "md". */
  breakpoint?: SplitBreakpoint;
  /** List pane width on wide screens. Default "20rem". */
  listWidth?: string;
}

/**
 * Master–detail: a list beside the selected item (inbox, runs, orders). Side
 * by side on wide screens; one pane at a time on narrow ones, with a back
 * button and focus moved to the pane that appears.
 */
export function SplitView({
  detailOpen: openProp,
  defaultDetailOpen = false,
  onDetailOpenChange,
  breakpoint = "md",
  listWidth = "20rem",
  className,
  style,
  ...props
}: SplitViewProps) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultDetailOpen);
  const detailOpen = openProp ?? uncontrolled;
  const listRef = React.useRef<HTMLDivElement | null>(null);
  const detailRef = React.useRef<HTMLDivElement | null>(null);
  const returnFocus = React.useRef<HTMLElement | null>(null);
  const previous = React.useRef(detailOpen);

  const setDetailOpen = React.useCallback(
    (open: boolean) => {
      if (openProp === undefined) setUncontrolled(open);
      onDetailOpenChange?.(open);
    },
    [openProp, onDetailOpenChange],
  );

  // On narrow screens the pane that was showing disappears, so focus follows the user to the new one.
  React.useEffect(() => {
    if (previous.current === detailOpen) return;
    previous.current = detailOpen;
    if (typeof window === "undefined" || !window.matchMedia(query[breakpoint]).matches) return;
    if (detailOpen) {
      const active = document.activeElement;
      returnFocus.current = active instanceof HTMLElement && listRef.current?.contains(active) ? active : null;
      detailRef.current?.focus({ preventScroll: true });
    } else {
      (returnFocus.current?.isConnected ? returnFocus.current : listRef.current)?.focus({ preventScroll: true });
    }
  }, [detailOpen, breakpoint]);

  const ctx = React.useMemo(() => ({ detailOpen, setDetailOpen, breakpoint, listRef, detailRef }), [detailOpen, setDetailOpen, breakpoint]);

  return (
    <SplitViewContext.Provider value={ctx}>
      <div
        data-slot="split-view"
        data-state={detailOpen ? "detail" : "list"}
        data-breakpoint={breakpoint}
        className={cn(
          "grid min-h-0 min-w-0 grid-cols-[minmax(0,1fr)]",
          breakpoint === "md" ? "md:grid-cols-[var(--split-view-list-width)_minmax(0,1fr)]" : "lg:grid-cols-[var(--split-view-list-width)_minmax(0,1fr)]",
          className,
        )}
        style={{ "--split-view-list-width": listWidth, ...style } as React.CSSProperties}
        {...props}
      />
    </SplitViewContext.Provider>
  );
}

const hiddenWhenNarrow: Record<SplitBreakpoint, string> = { md: "max-md:hidden", lg: "max-lg:hidden" };

export interface SplitViewPaneProps extends React.ComponentProps<"div"> {
  asChild?: boolean;
}

/** The list pane. Put the selectable items here; selecting one should call onDetailOpenChange(true). */
export function SplitViewList({ asChild = false, className, ref, ...props }: SplitViewPaneProps) {
  const { detailOpen, breakpoint, listRef } = useSplitView("SplitViewList");
  const mergedRef = React.useMemo(() => mergeRefs(listRef, ref), [listRef, ref]);
  const Comp = asChild ? Slot : "div";
  return (
    <Comp
      data-slot="split-view-list"
      data-state={detailOpen ? "inactive" : "active"}
      ref={mergedRef}
      tabIndex={-1}
      className={cn(
        "flex min-h-0 min-w-0 flex-col overflow-y-auto outline-none",
        breakpoint === "md" ? "md:border-e md:border-border" : "lg:border-e lg:border-border",
        detailOpen && hiddenWhenNarrow[breakpoint],
        className,
      )}
      {...props}
    />
  );
}

/** The detail pane: the selected item. Receives focus when it replaces the list on narrow screens. */
export function SplitViewDetail({ asChild = false, className, ref, ...props }: SplitViewPaneProps) {
  const { detailOpen, breakpoint, detailRef } = useSplitView("SplitViewDetail");
  const mergedRef = React.useMemo(() => mergeRefs(detailRef, ref), [detailRef, ref]);
  const Comp = asChild ? Slot : "div";
  return (
    <Comp
      data-slot="split-view-detail"
      data-state={detailOpen ? "active" : "inactive"}
      ref={mergedRef}
      tabIndex={-1}
      className={cn("flex min-h-0 min-w-0 flex-col overflow-y-auto outline-none", !detailOpen && hiddenWhenNarrow[breakpoint], className)}
      {...props}
    />
  );
}

/** "Back to list": only visible on narrow screens, where it closes the detail. */
export function SplitViewBack({ className, children = "Back", onClick, ...props }: React.ComponentProps<"button">) {
  const { setDetailOpen, breakpoint } = useSplitView("SplitViewBack");
  return (
    <button
      type="button"
      data-slot="split-view-back"
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) setDetailOpen(false);
      }}
      className={cn(
        "inline-flex h-8 w-fit items-center gap-1 rounded-full pe-3 ps-2 text-body-sm font-medium text-muted-foreground",
        "pressable hover:bg-accent hover:text-foreground focus-ring",
        breakpoint === "md" ? "md:hidden" : "lg:hidden",
        className,
      )}
      {...props}
    >
      <ChevronLeftIcon className="size-4 rtl:-scale-x-100" />
      {children}
    </button>
  );
}

function mergeRefs<T>(...refs: (React.Ref<T> | undefined)[]): React.RefCallback<T> {
  return (node) => {
    for (const ref of refs) {
      if (typeof ref === "function") ref(node);
      else if (ref) (ref as React.RefObject<T | null>).current = node;
    }
  };
}
