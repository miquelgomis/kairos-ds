"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";
import { PanelLeftIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { Input } from "./input.tsx";
import { Separator } from "./separator.tsx";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "./sheet.tsx";
import { Skeleton } from "./skeleton.tsx";
import { useLocale } from "./locale-provider.tsx";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip.tsx";

const noopSubscribe = () => () => {};

const MOBILE_QUERY = "(max-width: 767px)";

function subscribeMobile(onChange: () => void) {
  const mql = window.matchMedia(MOBILE_QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

/** True below the `md` breakpoint. False on the server. */
export function useIsMobile(): boolean {
  return React.useSyncExternalStore(
    subscribeMobile,
    () => window.matchMedia(MOBILE_QUERY).matches,
    () => false,
  );
}

export interface SidebarLabels {
  /** SidebarTrigger and SidebarRail name. */
  toggle: string;
  /** Accessible name of the mobile sheet; Sidebar's mobileTitle wins. */
  mobileTitle: string;
  mobileDescription: string;
}

export const defaultSidebarLabels: SidebarLabels = {
  toggle: "Toggle sidebar",
  mobileTitle: "Navigation",
  mobileDescription: "Site navigation.",
};

type SidebarContextValue = {
  state: "expanded" | "collapsed";
  open: boolean;
  setOpen: (open: boolean) => void;
  openMobile: boolean;
  setOpenMobile: (open: boolean) => void;
  isMobile: boolean;
  toggleSidebar: () => void;
  sidebarId: string;
  shortcut: string | false;
  labels: SidebarLabels;
};

const SidebarContext = React.createContext<SidebarContextValue | null>(null);

export function useSidebar(): SidebarContextValue {
  const ctx = React.useContext(SidebarContext);
  if (!ctx) throw new Error("useSidebar must be used inside <SidebarProvider>.");
  return ctx;
}

export interface SidebarProviderProps extends React.ComponentProps<"div"> {
  /** Desktop open state, uncontrolled. Default true. */
  defaultOpen?: boolean;
  /** Desktop open state, controlled. Persist it however you like via onOpenChange. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * Persist the desktop state in localStorage under this key (no cookies).
   * Restored after mount; for a flash-free first paint, read it on the
   * server yourself and pass `defaultOpen`.
   */
  storageKey?: string;
  /** Letter that toggles the sidebar with ⌘ (macOS) or Ctrl. `false` disables it. Default "b". */
  keyboardShortcut?: string | false;
  /** Strings for every sidebar part (trigger, rail, mobile sheet), for translation. */
  labels?: Partial<SidebarLabels>;
}

export function SidebarProvider({
  defaultOpen = true,
  open: openProp,
  onOpenChange,
  storageKey,
  keyboardShortcut = "b",
  labels: labelsProp,
  className,
  style,
  children,
  ...props
}: SidebarProviderProps) {
  const isMobile = useIsMobile();
  const [openMobile, setOpenMobile] = React.useState(false);
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolled;
  const sidebarId = React.useId();

  // The stored state is read after hydration (the server renders defaultOpen), once per key.
  const hydrated = React.useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [readFor, setReadFor] = React.useState<string | null>(null);
  if (hydrated && storageKey && openProp === undefined && storageKey !== readFor) {
    setReadFor(storageKey);
    try {
      const stored = window.localStorage.getItem(storageKey);
      if (stored === "true" || stored === "false") setUncontrolled(stored === "true");
    } catch {
      // Storage can be unavailable (privacy mode); the default stands.
    }
  }

  const setOpen = React.useCallback(
    (next: boolean) => {
      if (openProp === undefined) setUncontrolled(next);
      if (storageKey) {
        try {
          window.localStorage.setItem(storageKey, String(next));
        } catch {
          // Ignore: persistence is best effort.
        }
      }
      onOpenChange?.(next);
    },
    [openProp, onOpenChange, storageKey],
  );

  const toggleSidebar = React.useCallback(() => {
    if (isMobile) setOpenMobile((o) => !o);
    else setOpen(!open);
  }, [isMobile, open, setOpen]);

  React.useEffect(() => {
    if (!keyboardShortcut) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.shiftKey) return;
      if (event.key.toLowerCase() !== keyboardShortcut.toLowerCase() || !(event.metaKey || event.ctrlKey)) return;
      const target = event.target as HTMLElement | null;
      // Leave ⌘B to rich-text editors (bold).
      if (target?.isContentEditable) return;
      event.preventDefault();
      toggleSidebar();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [keyboardShortcut, toggleSidebar]);

  const state = open ? "expanded" : "collapsed";
  const { toggle, mobileTitle, mobileDescription } = { ...defaultSidebarLabels, ...labelsProp };
  const ctx = React.useMemo<SidebarContextValue>(
    () => ({
      state, open, setOpen, openMobile, setOpenMobile, isMobile, toggleSidebar, sidebarId, shortcut: keyboardShortcut,
      labels: { toggle, mobileTitle, mobileDescription },
    }),
    [state, open, setOpen, openMobile, isMobile, toggleSidebar, sidebarId, keyboardShortcut, toggle, mobileTitle, mobileDescription],
  );

  return (
    <SidebarContext.Provider value={ctx}>
      <TooltipProvider delayDuration={0}>
        <div
          data-slot="sidebar-wrapper"
          data-state={state}
          style={
            {
              "--sidebar-width": "16rem",
              "--sidebar-width-icon": "3rem",
              "--sidebar-width-mobile": "18rem",
              ...style,
            } as React.CSSProperties
          }
          className={cn("group/sidebar-wrapper flex min-h-svh w-full overflow-x-clip has-data-[variant=inset]:bg-sidebar", className)}
          {...props}
        >
          {children}
        </div>
      </TooltipProvider>
    </SidebarContext.Provider>
  );
}

export interface SidebarProps extends React.ComponentProps<"div"> {
  /** Reading side: "left" is the inline start, so it moves to the right in a right-to-left layout. */
  side?: "left" | "right";
  /** sidebar: flush with a divider. floating: a detached card. inset: the main area becomes the card. */
  variant?: "sidebar" | "floating" | "inset";
  /** How it collapses: slide away, shrink to icons, or never. */
  collapsible?: "offcanvas" | "icon" | "none";
  /** Accessible name of the mobile sheet. Default: SidebarProvider labels.mobileTitle ("Navigation"). */
  mobileTitle?: string;
}

export function Sidebar({
  side = "left",
  variant = "sidebar",
  collapsible = "offcanvas",
  mobileTitle,
  className,
  children,
  ...props
}: SidebarProps) {
  const { isMobile, state, openMobile, setOpenMobile, sidebarId, labels } = useSidebar();
  // The sheet is placed physically: mirror the side in right-to-left locales.
  const { dir } = useLocale();
  const sheetSide = dir === "rtl" ? (side === "left" ? "right" : "left") : side;

  if (collapsible === "none") {
    return (
      <div
        data-slot="sidebar"
        id={sidebarId}
        className={cn("flex h-full w-(--sidebar-width) flex-col bg-sidebar text-sidebar-foreground", className)}
        {...props}
      >
        {children}
      </div>
    );
  }

  if (isMobile) {
    return (
      <Sheet open={openMobile} onOpenChange={setOpenMobile}>
        <SheetContent
          id={sidebarId}
          data-slot="sidebar"
          data-mobile="true"
          side={sheetSide}
          showClose={false}
          className="w-(--sidebar-width-mobile) gap-0 bg-sidebar p-0 text-sidebar-foreground"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>{mobileTitle ?? labels.mobileTitle}</SheetTitle>
            <SheetDescription>{labels.mobileDescription}</SheetDescription>
          </SheetHeader>
          <div className="flex h-full w-full flex-col">{children}</div>
        </SheetContent>
      </Sheet>
    );
  }

  const collapsed = state === "collapsed";
  return (
    <div
      data-slot="sidebar"
      data-state={state}
      data-collapsible={collapsed ? collapsible : ""}
      data-variant={variant}
      data-side={side}
      className={cn(
        "group/sidebar peer relative hidden shrink-0 text-sidebar-foreground md:block",
        "sticky top-0 h-svh w-(--sidebar-width) transition-[width] motion-layout",
        "data-[collapsible=offcanvas]:w-0",
        "data-[collapsible=icon]:w-(--sidebar-width-icon)",
        "data-[variant=floating]:data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+1rem)]",
        "data-[variant=inset]:data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+1rem)]",
        side === "right" && "order-last",
        className,
      )}
      {...props}
    >
      <div
        data-slot="sidebar-container"
        className={cn(
          "absolute inset-y-0 flex w-(--sidebar-width) transition-[translate,visibility] motion-layout",
          side === "left" ? "start-0" : "end-0",
          "group-data-[collapsible=icon]/sidebar:w-full",
          side === "left"
            ? "group-data-[collapsible=offcanvas]/sidebar:-translate-x-full rtl:group-data-[collapsible=offcanvas]/sidebar:translate-x-full"
            : "group-data-[collapsible=offcanvas]/sidebar:translate-x-full rtl:group-data-[collapsible=offcanvas]/sidebar:-translate-x-full",
          "group-data-[collapsible=offcanvas]/sidebar:invisible",
          "group-data-[variant=floating]/sidebar:p-2 group-data-[variant=inset]/sidebar:p-2",
        )}
      >
        <div
          id={sidebarId}
          data-slot="sidebar-inner"
          className={cn(
            "relative flex size-full min-w-0 flex-col overflow-hidden bg-sidebar",
            "group-data-[variant=sidebar]/sidebar:border-sidebar-border",
            side === "left" ? "group-data-[variant=sidebar]/sidebar:border-e" : "group-data-[variant=sidebar]/sidebar:border-s",
            "group-data-[variant=floating]/sidebar:rounded-2xl group-data-[variant=floating]/sidebar:border group-data-[variant=floating]/sidebar:border-sidebar-border",
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

export function SidebarTrigger({ className, onClick, ...props }: React.ComponentProps<typeof Button>) {
  const { toggleSidebar, open, openMobile, isMobile, sidebarId, shortcut, labels } = useSidebar();
  const keys = shortcut ? `Meta+${shortcut.toUpperCase()} Control+${shortcut.toUpperCase()}` : undefined;
  return (
    <Button
      data-slot="sidebar-trigger"
      variant="ghost"
      size="icon"
      aria-controls={sidebarId}
      aria-expanded={isMobile ? openMobile : open}
      aria-keyshortcuts={keys}
      className={cn("size-8", className)}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) toggleSidebar();
      }}
      {...props}
    >
      <PanelLeftIcon aria-hidden className="rtl:-scale-x-100" />
      <span className="sr-only">{labels.toggle}</span>
    </Button>
  );
}

/** A thin hit area on the sidebar's inner edge: click to collapse or expand. Pointer only; keyboard users have the trigger and ⌘B. */
export function SidebarRail({ className, ...props }: React.ComponentProps<"button">) {
  const { toggleSidebar, labels } = useSidebar();
  return (
    <button
      data-slot="sidebar-rail"
      type="button"
      aria-label={labels.toggle}
      tabIndex={-1}
      onClick={toggleSidebar}
      title={labels.toggle}
      className={cn(
        "absolute inset-y-0 z-20 hidden w-3 sm:flex",
        "after:absolute after:inset-y-0 after:w-px after:bg-transparent after:transition-colors after:motion-hover hover:after:bg-foreground/30",
        "group-data-[side=left]/sidebar:end-0 group-data-[side=left]/sidebar:after:end-0",
        "group-data-[side=right]/sidebar:start-0 group-data-[side=right]/sidebar:after:start-0",
        "group-data-[side=left]/sidebar:cursor-w-resize group-data-[side=right]/sidebar:cursor-e-resize",
        "group-data-[side=left]/sidebar:group-data-[state=collapsed]/sidebar:cursor-e-resize group-data-[side=right]/sidebar:group-data-[state=collapsed]/sidebar:cursor-w-resize",
        className,
      )}
      {...props}
    />
  );
}

/** The main region next to the sidebar. */
export interface SidebarInsetProps extends React.ComponentProps<"main"> {
  /** "main" (default) is the page's main landmark. Use "div" when the layout is nested in another page's main, as in a preview. */
  as?: "main" | "div";
}

export function SidebarInset({ as = "main", className, ...props }: SidebarInsetProps) {
  const Comp = as as "main";
  return (
    <Comp
      data-slot="sidebar-inset"
      className={cn(
        "relative flex w-full min-w-0 flex-1 flex-col bg-background",
        "md:peer-data-[variant=inset]:m-2 md:peer-data-[variant=inset]:ms-0 md:peer-data-[variant=inset]:rounded-2xl",
        "md:peer-data-[variant=inset]:border md:peer-data-[variant=inset]:border-border",
        "md:peer-data-[variant=inset]:peer-data-[state=collapsed]:ms-2",
        className,
      )}
      {...props}
    />
  );
}

export function SidebarInput({ className, ...props }: React.ComponentProps<typeof Input>) {
  return (
    <Input
      data-slot="sidebar-input"
      className={cn("h-8 bg-background shadow-none group-data-[collapsible=icon]/sidebar:hidden", className)}
      {...props}
    />
  );
}

export function SidebarHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sidebar-header" className={cn("flex flex-col gap-2 p-2", className)} {...props} />;
}

export function SidebarFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sidebar-footer" className={cn("flex flex-col gap-2 p-2", className)} {...props} />;
}

export function SidebarSeparator({ className, ...props }: React.ComponentProps<typeof Separator>) {
  return <Separator data-slot="sidebar-separator" className={cn("mx-2 w-auto bg-sidebar-border", className)} {...props} />;
}

export function SidebarContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-content"
      className={cn(
        "flex min-h-0 flex-1 flex-col gap-1 overflow-auto overscroll-contain group-data-[collapsible=icon]/sidebar:overflow-hidden",
        className,
      )}
      {...props}
    />
  );
}

export function SidebarGroup({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sidebar-group" className={cn("relative flex w-full min-w-0 flex-col p-2", className)} {...props} />;
}

export function SidebarGroupLabel({ className, asChild = false, ...props }: React.ComponentProps<"div"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "div";
  return (
    <Comp
      data-slot="sidebar-group-label"
      className={cn(
        "flex h-8 shrink-0 items-center gap-2 rounded-md px-2.5 text-caption font-semibold text-sidebar-foreground/70 outline-none",
        "transition-[margin,opacity] motion-layout",
        "focus-ring [&>svg]:shrink-0 [&>svg:not([class*='size-'])]:size-4",
        "group-data-[collapsible=icon]/sidebar:-mt-8 group-data-[collapsible=icon]/sidebar:opacity-0",
        className,
      )}
      {...props}
    />
  );
}

export function SidebarGroupAction({ className, asChild = false, ...props }: React.ComponentProps<"button"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      data-slot="sidebar-group-action"
      className={cn(
        "absolute top-3.5 end-3 flex aspect-square w-6 items-center justify-center rounded-full p-0 text-sidebar-foreground outline-none",
        "pressable hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
        "focus-ring [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]:not([class*='size-'])]:size-4",
        "after:absolute after:-inset-2 md:after:hidden group-data-[collapsible=icon]/sidebar:hidden",
        className,
      )}
      {...props}
    />
  );
}

export function SidebarGroupContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sidebar-group-content" className={cn("w-full text-body-sm", className)} {...props} />;
}

export function SidebarMenu({ className, ...props }: React.ComponentProps<"ul">) {
  return <ul data-slot="sidebar-menu" className={cn("flex w-full min-w-0 flex-col gap-0.5", className)} {...props} />;
}

export function SidebarMenuItem({ className, ...props }: React.ComponentProps<"li">) {
  return <li data-slot="sidebar-menu-item" className={cn("group/menu-item relative", className)} {...props} />;
}

export const sidebarMenuButtonVariants = cva(
  [
    "peer/menu-button relative flex w-full items-center gap-2.5 overflow-hidden rounded-full px-3 py-2 text-start text-body-sm outline-none",
    "transition-[width,height,padding,background-color,color] motion-hover",
    "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
    "focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring",
    "active:bg-sidebar-accent disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50",
    "group-has-data-[slot=sidebar-menu-action]/menu-item:pe-8",
    "data-[state=open]:hover:bg-sidebar-accent",
    // Current page: the pink selected pill (selecting where to go is a human act).
    "data-[active=true]:bg-highlight data-[active=true]:font-semibold data-[active=true]:text-highlight-foreground",
    "group-data-[collapsible=icon]/sidebar:size-8! group-data-[collapsible=icon]/sidebar:p-2!",
    "[&>span:last-child]:truncate",
    // icons from any source: svg, or an icon font / img wrapped in [data-icon]
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    "[&_[data-icon]]:pointer-events-none [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4",
  ],
  {
    variants: {
      variant: {
        default: "",
        outline: "border border-sidebar-border bg-background shadow-xs hover:border-foreground",
      },
      size: {
        sm: "h-7 text-caption",
        md: "h-8",
        lg: "h-12 group-data-[collapsible=icon]/sidebar:p-0!",
      },
    },
    defaultVariants: { variant: "default", size: "md" },
  },
);

export interface SidebarMenuButtonProps extends React.ComponentProps<"button">, VariantProps<typeof sidebarMenuButtonVariants> {
  asChild?: boolean;
  /** Marks the current page (aria-current when rendered as a link). */
  isActive?: boolean;
  /** Shown beside the button when the sidebar is collapsed to icons. */
  tooltip?: string | React.ComponentProps<typeof TooltipContent>;
}

export function SidebarMenuButton({
  asChild = false,
  isActive = false,
  variant = "default",
  size = "md",
  tooltip,
  className,
  ...props
}: SidebarMenuButtonProps) {
  const Comp = asChild ? Slot : "button";
  const { isMobile, state } = useSidebar();
  const { dir } = useLocale();
  const button = (
    <Comp
      data-slot="sidebar-menu-button"
      data-size={size}
      data-active={isActive}
      aria-current={isActive ? "page" : undefined}
      className={cn(sidebarMenuButtonVariants({ variant, size }), className)}
      {...props}
    />
  );
  if (!tooltip) return button;
  const content = typeof tooltip === "string" ? { children: tooltip } : tooltip;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent side={dir === "rtl" ? "left" : "right"} align="center" hidden={state !== "collapsed" || isMobile} {...content} />
    </Tooltip>
  );
}

export function SidebarMenuAction({
  className,
  asChild = false,
  showOnHover = false,
  ...props
}: React.ComponentProps<"button"> & { asChild?: boolean; showOnHover?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      data-slot="sidebar-menu-action"
      className={cn(
        "absolute top-1.5 end-1.5 flex aspect-square w-6 items-center justify-center rounded-full p-0 text-sidebar-foreground outline-none",
        "transition-[color,background-color,opacity] motion-hover hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
        "focus-ring peer-hover/menu-button:text-sidebar-accent-foreground",
        "after:absolute after:-inset-2 md:after:hidden [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]:not([class*='size-'])]:size-4",
        "peer-data-[size=sm]/menu-button:top-0.5 peer-data-[size=lg]/menu-button:top-3",
        "peer-data-[active=true]/menu-button:text-highlight-foreground peer-data-[active=true]/menu-button:hover:bg-foreground/10",
        "group-data-[collapsible=icon]/sidebar:hidden",
        showOnHover &&
          "peer-data-[active=true]/menu-button:text-highlight-foreground group-focus-within/menu-item:opacity-100 group-hover/menu-item:opacity-100 data-[state=open]:opacity-100 md:opacity-0",
        className,
      )}
      {...props}
    />
  );
}

export interface SidebarMenuBadgeProps extends React.ComponentProps<"div"> {
  /** "moment" marks something waiting on a person, e.g. approvals. Use sparingly. */
  tone?: "default" | "moment";
}

export function SidebarMenuBadge({ className, tone = "default", ...props }: SidebarMenuBadgeProps) {
  return (
    <div
      data-slot="sidebar-menu-badge"
      data-tone={tone}
      className={cn(
        "pointer-events-none absolute top-2 end-2 flex h-5 min-w-5 items-center justify-center gap-1 rounded-full px-1.5",
        "text-caption font-semibold text-sidebar-foreground/70 tabular-nums select-none [&_svg:not([class*='size-'])]:size-3",
        "data-[tone=moment]:border data-[tone=moment]:border-moment-border data-[tone=moment]:bg-moment-muted data-[tone=moment]:text-sidebar-foreground",
        "peer-hover/menu-button:text-sidebar-accent-foreground peer-data-[active=true]/menu-button:text-highlight-foreground",
        "peer-data-[size=sm]/menu-button:top-1 peer-data-[size=lg]/menu-button:top-3.5",
        "group-has-data-[slot=sidebar-menu-action]/menu-item:end-8",
        "group-data-[collapsible=icon]/sidebar:hidden",
        className,
      )}
      {...props}
    />
  );
}

export function SidebarMenuSkeleton({
  className,
  showIcon = false,
  width = "70%",
  ...props
}: React.ComponentProps<"div"> & { showIcon?: boolean; width?: string }) {
  return (
    <div data-slot="sidebar-menu-skeleton" className={cn("flex h-8 items-center gap-2.5 rounded-full px-3", className)} {...props}>
      {showIcon ? <Skeleton className="size-4 rounded-full" /> : null}
      <Skeleton className="h-3.5 max-w-(--skeleton-width) flex-1" style={{ "--skeleton-width": width } as React.CSSProperties} />
    </div>
  );
}

export function SidebarMenuSub({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="sidebar-menu-sub"
      className={cn(
        "ms-5 me-2 flex min-w-0 flex-col gap-0.5 border-s border-foreground/15 ps-2 py-0.5",
        "group-data-[collapsible=icon]/sidebar:hidden",
        className,
      )}
      {...props}
    />
  );
}

export function SidebarMenuSubItem({ className, ...props }: React.ComponentProps<"li">) {
  return <li data-slot="sidebar-menu-sub-item" className={cn("group/menu-sub-item relative", className)} {...props} />;
}

export function SidebarMenuSubButton({
  asChild = false,
  size = "md",
  isActive = false,
  className,
  ...props
}: React.ComponentProps<"a"> & { asChild?: boolean; size?: "sm" | "md"; isActive?: boolean }) {
  const Comp = asChild ? Slot : "a";
  return (
    <Comp
      data-slot="sidebar-menu-sub-button"
      data-size={size}
      data-active={isActive}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "flex h-8 min-w-0 items-center gap-2 overflow-hidden rounded-full px-3 text-sidebar-foreground/80 outline-none",
        "transition-colors motion-hover hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
        "focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring",
        "aria-disabled:pointer-events-none aria-disabled:opacity-50",
        "data-[active=true]:bg-highlight data-[active=true]:font-semibold data-[active=true]:text-highlight-foreground",
        "data-[size=sm]:h-7 data-[size=sm]:text-caption data-[size=md]:text-body-sm",
        "[&>span:last-child]:truncate",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        "[&_[data-icon]]:pointer-events-none [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    />
  );
}
