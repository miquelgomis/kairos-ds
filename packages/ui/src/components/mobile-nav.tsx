"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "./accordion.tsx";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "./sheet.tsx";

export type MobileNavVariant = "fullscreen" | "sheet";

interface MobileNavContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  variant: MobileNavVariant;
  setVariant: (variant: MobileNavVariant) => void;
}

const MobileNavContext = React.createContext<MobileNavContextValue | null>(null);

export function useMobileNav() {
  const context = React.use(MobileNavContext);
  if (!context) throw new Error("MobileNav parts must be used within <MobileNav>");
  return context;
}

export interface MobileNavProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * The current route (or any value that changes on navigation). The menu
   * closes whenever it changes, so client-side routing never leaves it open.
   */
  closeKey?: unknown;
  children?: React.ReactNode;
}

/**
 * The small-screen menu: an animated hamburger that opens a full-screen or
 * side-sheet panel. Focus is trapped while it is open, Escape closes it, and
 * it closes itself on navigation, on a link click, and when the trigger is
 * hidden because the layout grew past the mobile breakpoint.
 */
export function MobileNav({ open: openProp, defaultOpen = false, onOpenChange, closeKey, children }: MobileNavProps) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen);
  const [variant, setVariant] = React.useState<MobileNavVariant>("fullscreen");
  const open = openProp ?? uncontrolled;
  const setOpen = React.useCallback(
    (next: boolean) => {
      if (openProp === undefined) setUncontrolled(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange],
  );

  const previousKey = React.useRef(closeKey);
  React.useEffect(() => {
    if (Object.is(previousKey.current, closeKey)) return;
    previousKey.current = closeKey;
    setOpen(false);
  }, [closeKey, setOpen]);

  const context = React.useMemo(() => ({ open, setOpen, variant, setVariant }), [open, setOpen, variant]);
  return (
    <MobileNavContext value={context}>
      <Sheet open={open} onOpenChange={setOpen}>
        {children}
      </Sheet>
    </MobileNavContext>
  );
}

export interface HamburgerIconProps extends React.ComponentProps<"span"> {
  open?: boolean;
}

/**
 * Two bars that fold into a cross. The shorter lower bar grows to full width
 * as it turns, so the morph reads as one gesture rather than a swap.
 */
export function HamburgerIcon({ open = false, className, ...props }: HamburgerIconProps) {
  return (
    <span
      data-slot="hamburger-icon"
      data-state={open ? "open" : "closed"}
      aria-hidden="true"
      className={cn("group/hamburger relative block size-4 shrink-0", className)}
      {...props}
    >
      <span
        className={cn(
          "absolute top-[4.25px] left-0 h-[1.5px] w-4 rounded-full bg-current",
          "origin-center transition-[translate,rotate] motion-morph",
          "group-data-[state=open]/hamburger:translate-y-[2.5px] group-data-[state=open]/hamburger:rotate-45",
        )}
      />
      <span
        className={cn(
          "absolute top-[10.25px] left-0 h-[1.5px] w-2.5 rounded-full bg-current",
          "origin-center transition-[translate,rotate,width] motion-morph",
          "group-data-[state=open]/hamburger:w-4 group-data-[state=open]/hamburger:-translate-y-[3.5px] group-data-[state=open]/hamburger:-rotate-45",
        )}
      />
    </span>
  );
}

const iconButton = cn(
  "pressable focus-ring inline-flex h-10 min-w-10 shrink-0 items-center justify-center gap-2 rounded-full px-2.5 text-label text-foreground",
  "hover:bg-accent hover:text-accent-foreground",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5 [&_[data-icon]]:shrink-0",
);

export interface MobileNavTriggerProps extends React.ComponentProps<"button"> {
  /** Accessible name. Kept constant: aria-expanded already says whether it is open. */
  label?: string;
  /** Show the label next to the icon instead of only to assistive technology. */
  showLabel?: boolean;
}

/** The hamburger button. Sets aria-expanded and aria-controls on itself. */
export function MobileNavTrigger({ label = "Menu", showLabel = false, className, ref, ...props }: MobileNavTriggerProps) {
  const { open, setOpen } = useMobileNav();
  const localRef = React.useRef<HTMLButtonElement | null>(null);

  // When the layout grows past the breakpoint the trigger is hidden; an open
  // menu would then be stranded with no visible way back, so close it.
  React.useEffect(() => {
    const el = localRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      if (open && el.getClientRects().length === 0) setOpen(false);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [open, setOpen]);

  return (
    <SheetTrigger asChild>
      <button
        ref={(node) => {
          localRef.current = node;
          if (typeof ref === "function") ref(node);
          else if (ref) ref.current = node;
        }}
        type="button"
        data-slot="mobile-nav-trigger"
        aria-label={showLabel ? undefined : label}
        className={cn(iconButton, className)}
        {...props}
      >
        <HamburgerIcon open={open} />
        {showLabel ? <span>{label}</span> : null}
      </button>
    </SheetTrigger>
  );
}

export interface MobileNavContentProps extends Omit<React.ComponentProps<typeof SheetContent>, "side" | "title"> {
  /** fullscreen covers the viewport; sheet slides in from the side. Default fullscreen. */
  variant?: MobileNavVariant;
  /** Edge the sheet variant enters from. Default right. */
  side?: "left" | "right";
  /** Accessible title of the dialog. Visually hidden. */
  title?: string;
  /** Logo or brand shown in the panel's top bar, where the page header was. */
  brand?: React.ReactNode;
  /** Accessible name of the close button. */
  closeLabel?: string;
}

const contentVariant: Record<MobileNavVariant, string> = {
  fullscreen:
    "inset-0 h-dvh max-h-none w-full max-w-none gap-0 rounded-none border-0 bg-background text-foreground shadow-none [--kairos-from-y:-2] pb-[env(safe-area-inset-bottom)]",
  sheet: "w-[min(24rem,calc(100%-3rem))] gap-0 p-0",
};

export function MobileNavContent({
  variant = "fullscreen",
  side = "right",
  title = "Menu",
  brand,
  closeLabel = "Close menu",
  className,
  children,
  ...props
}: MobileNavContentProps) {
  const { open, setVariant } = useMobileNav();
  React.useEffect(() => setVariant(variant), [variant, setVariant]);
  return (
    <SheetContent
      side={variant === "fullscreen" ? "top" : side}
      showClose={false}
      swipeToClose={false}
      aria-describedby={undefined}
      data-slot="mobile-nav-content"
      data-variant={variant}
      className={cn(contentVariant[variant], className)}
      {...props}
    >
      <SheetTitle className="sr-only">{title}</SheetTitle>
      <div
        data-slot="mobile-nav-bar"
        className="sticky top-0 z-10 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border bg-inherit px-4"
      >
        <div className="flex min-w-0 items-center gap-2">{brand}</div>
        <SheetClose data-slot="mobile-nav-close" aria-label={closeLabel} className={iconButton}>
          <HamburgerIcon open={open} />
        </SheetClose>
      </div>
      {children}
    </SheetContent>
  );
}

export interface MobileNavBodyProps extends Omit<React.ComponentProps<"nav">, "defaultValue"> {
  /** Sections open on first render, by value. */
  defaultValue?: string[];
}

/** The scrolling list of links and sections. Sections are accordions; several may be open. */
export function MobileNavBody({ className, children, defaultValue, "aria-label": ariaLabel = "Main", ...props }: MobileNavBodyProps) {
  return (
    <nav
      data-slot="mobile-nav-body"
      aria-label={ariaLabel}
      className={cn("flex-1 overflow-y-auto overscroll-contain px-4 py-2", className)}
      {...props}
    >
      <Accordion type="multiple" defaultValue={defaultValue} className="stagger [&>*]:animate-enter-content">
        {children}
      </Accordion>
    </nav>
  );
}

const linkSize: Record<MobileNavVariant, string> = {
  fullscreen: "min-h-16 font-display text-heading-3",
  sheet: "min-h-12 text-body",
};

export interface MobileNavLinkProps extends React.ComponentProps<"a"> {
  asChild?: boolean;
  /** The current page. Sets aria-current="page". */
  active?: boolean;
  /** Nested inside a section: smaller, indented. */
  nested?: boolean;
}

/** A link that closes the menu when followed. */
export function MobileNavLink({ asChild = false, active = false, nested = false, className, onClick, ...props }: MobileNavLinkProps) {
  const { setOpen, variant } = useMobileNav();
  const Comp = asChild ? Slot : "a";
  return (
    <Comp
      data-slot="mobile-nav-link"
      data-active={active ? "" : undefined}
      aria-current={active ? "page" : undefined}
      className={cn(
        "focus-ring relative flex items-center gap-3 rounded-md text-muted-foreground outline-none",
        "transition-colors motion-hover hover:text-foreground aria-[current=page]:text-foreground",
        // the current page carries a pink tab at its leading edge: the selected-item mark
        "before:absolute before:top-1/2 before:-left-4 before:h-6 before:w-1.5 before:-translate-y-1/2 before:rounded-r-full before:bg-highlight before:opacity-0 aria-[current=page]:before:opacity-100",
        // top-level links are rows divided by a rule: square ends, or the rule curls up at the corners
        nested ? "min-h-11 ps-4 text-body" : cn("rounded-none border-b border-border font-medium text-foreground", linkSize[variant]),
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5 [&_[data-icon]]:shrink-0",
        className,
      )}
      onClick={(event: React.MouseEvent<HTMLAnchorElement>) => {
        onClick?.(event);
        if (!event.defaultPrevented) setOpen(false);
      }}
      {...props}
    />
  );
}

export interface MobileNavSectionProps extends Omit<React.ComponentProps<typeof AccordionItem>, "value" | "title"> {
  title: React.ReactNode;
  /** Identifies the section for MobileNavBody's defaultValue. Defaults to a generated id. */
  value?: string;
}

/** A group of links behind a disclosure, e.g. "Products". */
export function MobileNavSection({ title, value, className, children, ...props }: MobileNavSectionProps) {
  const { variant } = useMobileNav();
  const generated = React.useId();
  return (
    <AccordionItem data-slot="mobile-nav-section" value={value ?? generated} className={className} {...props}>
      <AccordionTrigger className={cn("items-center gap-3 py-0 font-medium hover:no-underline [&_svg]:shrink-0", linkSize[variant])}>{title}</AccordionTrigger>
      <AccordionContent className="grid pb-3">{children}</AccordionContent>
    </AccordionItem>
  );
}

/** Pinned to the bottom of the panel: sign in, primary call to action, language. */
export function MobileNavFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="mobile-nav-footer"
      className={cn("grid shrink-0 gap-2 border-t border-border p-4 [&_[data-slot=button]]:w-full", className)}
      {...props}
    />
  );
}
