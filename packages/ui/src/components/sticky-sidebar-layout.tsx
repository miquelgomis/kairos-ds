"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { SlidersIcon } from "../lib/icons.tsx";
import { spaceValue, stickyTop, type Space, type StickyOffset } from "./box.tsx";
import { Button } from "./button.tsx";
import { Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "./sheet.tsx";

export type StickySidebarCollapse = "above" | "below" | "sheet";
export type StickySidebarBreakpoint = "sm" | "md" | "lg";

interface LayoutContextValue {
  side: "left" | "right";
  collapse: StickySidebarCollapse;
  breakpoint: StickySidebarBreakpoint;
  label: string;
  asideId: string;
}
const LayoutContext = React.createContext<LayoutContextValue | null>(null);

function useLayout(part: string) {
  const context = React.use(LayoutContext);
  if (!context) throw new Error(`${part} must be used within <StickySidebarLayout>`);
  return context;
}

/*
 * The layout switches on its own width (a container), not the viewport's, so
 * it behaves the same full-page, inside an AppShell main column or in a
 * preview. sm = 36rem, md = 48rem, lg = 64rem of container width.
 */
const wide = {
  sm: {
    root: "@xl/aside-layout:grid-cols-(--k-aside-cols) @xl/aside-layout:gap-x-(--k-aside-gap)",
    asideLeft: "@xl/aside-layout:col-start-1 @xl/aside-layout:row-start-1",
    asideRight: "@xl/aside-layout:col-start-2 @xl/aside-layout:row-start-1",
    mainLeft: "@xl/aside-layout:col-start-2 @xl/aside-layout:row-start-1",
    mainRight: "@xl/aside-layout:col-start-1 @xl/aside-layout:row-start-1",
    sticky:
      "@xl/aside-layout:sticky @xl/aside-layout:top-(--k-aside-top) @xl/aside-layout:max-h-[calc(100dvh-var(--k-aside-top))] @xl/aside-layout:overflow-y-auto @xl/aside-layout:overscroll-contain",
    showWide: "hidden @xl/aside-layout:block",
    hideWide: "@xl/aside-layout:hidden",
  },
  md: {
    root: "@3xl/aside-layout:grid-cols-(--k-aside-cols) @3xl/aside-layout:gap-x-(--k-aside-gap)",
    asideLeft: "@3xl/aside-layout:col-start-1 @3xl/aside-layout:row-start-1",
    asideRight: "@3xl/aside-layout:col-start-2 @3xl/aside-layout:row-start-1",
    mainLeft: "@3xl/aside-layout:col-start-2 @3xl/aside-layout:row-start-1",
    mainRight: "@3xl/aside-layout:col-start-1 @3xl/aside-layout:row-start-1",
    sticky:
      "@3xl/aside-layout:sticky @3xl/aside-layout:top-(--k-aside-top) @3xl/aside-layout:max-h-[calc(100dvh-var(--k-aside-top))] @3xl/aside-layout:overflow-y-auto @3xl/aside-layout:overscroll-contain",
    showWide: "hidden @3xl/aside-layout:block",
    hideWide: "@3xl/aside-layout:hidden",
  },
  lg: {
    root: "@5xl/aside-layout:grid-cols-(--k-aside-cols) @5xl/aside-layout:gap-x-(--k-aside-gap)",
    asideLeft: "@5xl/aside-layout:col-start-1 @5xl/aside-layout:row-start-1",
    asideRight: "@5xl/aside-layout:col-start-2 @5xl/aside-layout:row-start-1",
    mainLeft: "@5xl/aside-layout:col-start-2 @5xl/aside-layout:row-start-1",
    mainRight: "@5xl/aside-layout:col-start-1 @5xl/aside-layout:row-start-1",
    sticky:
      "@5xl/aside-layout:sticky @5xl/aside-layout:top-(--k-aside-top) @5xl/aside-layout:max-h-[calc(100dvh-var(--k-aside-top))] @5xl/aside-layout:overflow-y-auto @5xl/aside-layout:overscroll-contain",
    showWide: "hidden @5xl/aside-layout:block",
    hideWide: "@5xl/aside-layout:hidden",
  },
} as const;

const orderReset = {
  sm: "@xl/aside-layout:order-none",
  md: "@3xl/aside-layout:order-none",
  lg: "@5xl/aside-layout:order-none",
} as const;

export interface StickySidebarLayoutProps extends React.ComponentProps<"div"> {
  /** Which side the aside sits on at wide widths. Default "right". */
  side?: "left" | "right";
  /** Aside width in twelfths of the row (the 12-column grid). Ignored when asideWidth is set. Default 4. */
  asideSpan?: 2 | 3 | 4 | 5 | 6;
  /** A fixed aside width instead, any CSS length ("18rem"). The main column takes the rest. */
  asideWidth?: string;
  /** Space between the columns. Default 10. */
  gap?: Space;
  /** Container width from which the columns sit side by side: sm 36rem, md 48rem, lg 64rem. Default "lg". */
  breakpoint?: StickySidebarBreakpoint;
  /**
   * Where the aside goes on narrow widths.
   * above: before the main column (a summary, key facts).
   * below: after it (related links, a secondary panel).
   * sheet: behind a sticky button that opens it in a sheet (filters, a table of contents).
   * Default "below".
   */
  collapse?: StickySidebarCollapse;
  /** Distance from the top while the aside sticks: a spacing step or any CSS length. Default 6. */
  top?: Space;
  /** Add the sticky header's height (--kairos-header-height) to `top`. Default "header". */
  offset?: StickyOffset;
  /** Names the aside (a complementary landmark), the sheet and its trigger. Default "Details". */
  label?: string;
}

/**
 * A main column with a sticky aside: a table of contents beside an article,
 * filters beside results, an order summary beside checkout. The aside sticks
 * under the site header while the main column scrolls, scrolls on its own when
 * it is taller than the screen, and on narrow widths moves above or below the
 * content or into a sheet.
 */
export function StickySidebarLayout({
  side = "right",
  asideSpan = 4,
  asideWidth,
  gap = 10,
  breakpoint = "lg",
  collapse = "below",
  top = 6,
  offset = "header",
  label = "Details",
  className,
  style,
  children,
  ...props
}: StickySidebarLayoutProps) {
  const asideId = React.useId();
  // A span from data (NaN, 20, -3) would write invalid tracks: keep it a whole number of twelfths in 2–6.
  const span = Number.isFinite(asideSpan) ? Math.min(6, Math.max(2, Math.round(asideSpan))) : 4;
  const aside = asideWidth ?? `minmax(0, ${span}fr)`;
  const main = asideWidth ? "minmax(0, 1fr)" : `minmax(0, ${12 - span}fr)`;
  const context = React.useMemo(
    () => ({ side, collapse, breakpoint, label, asideId }),
    [side, collapse, breakpoint, label, asideId],
  );
  return (
    <LayoutContext value={context}>
      <div className="@container/aside-layout w-full min-w-0">
        <div
          data-slot="sticky-sidebar-layout"
          data-side={side}
          data-collapse={collapse}
          data-breakpoint={breakpoint}
          className={cn("grid grid-cols-[minmax(0,1fr)] gap-y-6", wide[breakpoint].root, className)}
          style={
            {
              "--k-aside-cols": side === "left" ? `${aside} ${main}` : `${main} ${aside}`,
              "--k-aside-gap": spaceValue(gap),
              "--k-aside-top": stickyTop(top, offset),
              ...style,
            } as React.CSSProperties
          }
          {...props}
        >
          {children}
        </div>
      </div>
    </LayoutContext>
  );
}

/** The content column. Renders a <div>; pass as="main" or as="article" for the landmark you need. */
export function StickySidebarLayoutMain({
  as: Tag = "div",
  className,
  ...props
}: React.ComponentProps<"div"> & { as?: React.ElementType }) {
  const { side, breakpoint } = useLayout("StickySidebarLayoutMain");
  return (
    <Tag
      data-slot="sticky-sidebar-layout-main"
      className={cn("min-w-0", side === "left" ? wide[breakpoint].mainLeft : wide[breakpoint].mainRight, className)}
      {...props}
    />
  );
}

export interface StickySidebarLayoutAsideProps extends React.ComponentProps<"aside"> {
  /** Text of the sheet trigger (collapse="sheet"). Defaults to the layout's label. */
  triggerLabel?: React.ReactNode;
  /** Icon of the sheet trigger, from any set. Default a sliders glyph. */
  triggerIcon?: React.ReactNode;
  /** Side the sheet enters from (collapse="sheet"). Default "bottom" on phones. */
  sheetSide?: "left" | "right" | "bottom";
}

/**
 * The sticky column: a complementary landmark named by the layout's label.
 * In collapse="sheet" mode it also renders the narrow-width trigger and sheet.
 */
export function StickySidebarLayoutAside({
  triggerLabel,
  triggerIcon,
  sheetSide = "bottom",
  className,
  children,
  "aria-label": ariaLabel,
  ...props
}: StickySidebarLayoutAsideProps) {
  const { side, collapse, breakpoint, label, asideId } = useLayout("StickySidebarLayoutAside");
  const bp = wide[breakpoint];
  // collapse="sheet": the children live in one place at a time, the sheet while it is open
  // and the column otherwise, so ids, labels and form state are never duplicated.
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const barRef = React.useRef<HTMLDivElement | null>(null);
  // Widened past the breakpoint while the sheet is open: the trigger bar hides, so the
  // sheet closes and the content returns to the column.
  React.useEffect(() => {
    const bar = barRef.current;
    if (!sheetOpen || !bar || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      if (getComputedStyle(bar).display === "none") setSheetOpen(false);
    });
    ro.observe(bar);
    return () => ro.disconnect();
  }, [sheetOpen]);
  const column = (
    <aside
      id={asideId}
      data-slot="sticky-sidebar-layout-aside"
      aria-label={ariaLabel ?? label}
      className={cn(
        "min-w-0 self-start",
        side === "left" ? bp.asideLeft : bp.asideRight,
        bp.sticky,
        collapse === "above" && "order-first",
        collapse === "below" && "order-last",
        collapse === "sheet" && bp.showWide,
        // reset the narrow-width order once the columns are placed explicitly
        orderReset[breakpoint],
        className,
      )}
      {...props}
    >
      {collapse === "sheet" && sheetOpen ? null : children}
    </aside>
  );
  if (collapse !== "sheet") return column;
  return (
    <>
      <div
        ref={barRef}
        data-slot="sticky-sidebar-layout-bar"
        className={cn(
          "sticky top-(--k-aside-top) z-sticky order-first flex justify-start",
          bp.hideWide,
        )}
      >
        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <SheetTrigger asChild>
            <Button variant="secondary" size="sm" className="shadow-sm" aria-haspopup="dialog">
              {triggerIcon ?? <SlidersIcon />}
              {triggerLabel ?? label}
            </Button>
          </SheetTrigger>
          <SheetContent side={sheetSide} aria-describedby={undefined} className="max-h-[85dvh]">
            <SheetHeader>
              <SheetTitle>{typeof triggerLabel === "string" ? triggerLabel : label}</SheetTitle>
            </SheetHeader>
            <SheetBody className="overflow-y-auto">{children}</SheetBody>
          </SheetContent>
        </Sheet>
      </div>
      {column}
    </>
  );
}
