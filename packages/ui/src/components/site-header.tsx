"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";
import { prefersReducedMotion, publishHeaderHeight } from "../lib/sticky.ts";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "./navigation-menu.tsx";

export type SiteHeaderBreakpoint = "sm" | "md" | "lg";

/*
 * The header is a container: it switches between desktop and mobile layouts
 * on its own width, not the viewport's, so it behaves inside previews,
 * sidebars-with-content and embedded frames exactly as it does full-bleed.
 */
const desktopOnly: Record<SiteHeaderBreakpoint, string> = {
  sm: "hidden @xl/site-header:flex",
  md: "hidden @3xl/site-header:flex",
  lg: "hidden @5xl/site-header:flex",
};
const mobileOnly: Record<SiteHeaderBreakpoint, string> = {
  sm: "@xl/site-header:hidden",
  md: "@3xl/site-header:hidden",
  lg: "@5xl/site-header:hidden",
};

interface SiteHeaderContextValue {
  collapseBelow: SiteHeaderBreakpoint;
}
const SiteHeaderContext = React.createContext<SiteHeaderContextValue>({ collapseBelow: "md" });

export interface SiteHeaderProps extends React.ComponentProps<"header"> {
  /** Stick to the top of the scroll container and publish its height as --kairos-header-height. Default true. */
  sticky?: boolean;
  /**
   * Slide away while scrolling down and come back on the first scroll up.
   * Never hides while it holds focus, and stays put under reduced motion.
   */
  hideOnScroll?: boolean;
  /**
   * solid: always on the page colour, with a hairline below.
   * transparent: sits over the hero with no fill and takes the page colour once the page scrolls.
   */
  variant?: "solid" | "transparent";
  /** Below this container width the desktop nav is replaced by the mobile menu. Default md (48rem). */
  collapseBelow?: SiteHeaderBreakpoint;
  /** Constrain the inner row to a readable maximum width. Default true. */
  contained?: boolean;
  /** Scroll element to watch instead of the window, e.g. an app shell's main pane. */
  scrollContainer?: React.RefObject<HTMLElement | null>;
}

/** The bar at the top of a site: brand, navigation, search, actions and the mobile menu. */
export function SiteHeader({
  sticky = true,
  hideOnScroll = false,
  variant = "solid",
  collapseBelow = "md",
  contained = true,
  scrollContainer,
  className,
  children,
  ref,
  onFocus,
  ...props
}: SiteHeaderProps) {
  const localRef = React.useRef<HTMLElement | null>(null);
  const [scrolled, setScrolled] = React.useState(false);
  const [hidden, setHidden] = React.useState(false);

  React.useEffect(() => {
    const container = scrollContainer?.current ?? null;
    const target: HTMLElement | Window = container ?? window;
    const readY = () => (container ? container.scrollTop : window.scrollY);
    let last = readY();
    let frame = 0;
    const update = () => {
      const y = readY();
      setScrolled(y > 4);
      if (!hideOnScroll) {
        last = y;
        return;
      }
      const delta = y - last;
      if (Math.abs(delta) < 6) return;
      const header = localRef.current;
      // Hiding is itself motion: under reduced motion the header stays put.
      if (header && prefersReducedMotion(header)) {
        setHidden(false);
        last = y;
        return;
      }
      const height = header?.offsetHeight ?? 64;
      const holdsFocus = !!header && header.contains(document.activeElement);
      setHidden(delta > 0 && y > height && !holdsFocus);
      last = y;
    };
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    update();
    target.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      target.removeEventListener("scroll", onScroll);
    };
  }, [hideOnScroll, scrollContainer]);

  // A sticky header publishes its height as --kairos-header-height on the
  // scroll root, so Sticky, sticky grid items and scroll-margin sit under it.
  // While it is hidden the height reads 0px and sticky things move up.
  React.useEffect(() => {
    const header = localRef.current;
    if (!sticky || !header) return;
    const root = scrollContainer?.current ?? document.documentElement;
    return publishHeaderHeight(header, root, () => (hidden ? "0px" : `${header.offsetHeight}px`));
  }, [sticky, hidden, scrollContainer]);

  const context = React.useMemo(() => ({ collapseBelow }), [collapseBelow]);

  return (
    <SiteHeaderContext value={context}>
      <header
        ref={(node) => {
          localRef.current = node;
          if (typeof ref === "function") ref(node);
          else if (ref) ref.current = node;
        }}
        data-slot="site-header"
        data-variant={variant}
        data-state={hidden ? "hidden" : "visible"}
        data-scrolled={scrolled ? "" : undefined}
        onFocus={(event) => {
          onFocus?.(event);
          setHidden(false);
        }}
        className={cn(
          "@container/site-header z-header w-full border-b text-foreground",
          "transition-[translate,background-color,border-color] motion-layout",
          sticky && "sticky top-0",
          "data-[state=hidden]:-translate-y-full",
          variant === "solid" && "border-border bg-background",
          variant === "transparent" &&
            "-mb-16 border-transparent bg-transparent data-scrolled:border-border data-scrolled:bg-background",
          className,
        )}
        {...props}
      >
        <div
          data-slot="site-header-row"
          className={cn("flex h-16 items-center gap-2 px-4 @3xl/site-header:gap-4 @3xl/site-header:px-6", contained && "mx-auto max-w-7xl")}
        >
          {children}
        </div>
      </header>
    </SiteHeaderContext>
  );
}

export interface SiteHeaderBrandProps extends React.ComponentProps<"a"> {
  asChild?: boolean;
}

/** Logo and name, linking home. Give it an accessible name when it is only an image. */
export function SiteHeaderBrand({ asChild = false, className, ...props }: SiteHeaderBrandProps) {
  const Comp = asChild ? Slot : "a";
  return (
    <Comp
      data-slot="site-header-brand"
      className={cn(
        "focus-ring me-auto inline-flex shrink-0 items-center gap-2 rounded-md font-display text-heading-4 font-bold tracking-tight text-foreground",
        // An svg is sized like an img: 28px tall and as wide as its viewBox, so a horizontal lockup keeps its
        // proportions (a square icon still comes out 28×28). A size-* or h-* class on the svg wins.
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-']):not([class*='h-'])]:h-7 [&_svg:not([class*='size-']):not([class*='w-'])]:w-auto [&_[data-icon]]:shrink-0 [&_img]:h-7 [&_img]:w-auto",
        className,
      )}
      {...props}
    />
  );
}

export type SiteHeaderNavProps = React.ComponentProps<typeof NavigationMenu>;

/** The desktop navigation. Hidden below the collapse breakpoint, where SiteHeaderMobile takes over. */
export function SiteHeaderNav({ className, children, "aria-label": ariaLabel = "Main", ...props }: SiteHeaderNavProps) {
  const { collapseBelow } = React.use(SiteHeaderContext);
  return (
    <NavigationMenu
      data-slot="site-header-nav"
      aria-label={ariaLabel}
      className={cn(desktopOnly[collapseBelow], "max-w-none flex-1 justify-start", className)}
      {...props}
    >
      <NavigationMenuList className="justify-start gap-0.5">{children}</NavigationMenuList>
    </NavigationMenu>
  );
}

export interface SiteHeaderLinkProps extends React.ComponentProps<typeof NavigationMenuLink> {
  /** The current page: sets aria-current="page" and draws a rule under the link. */
  active?: boolean;
}

export function SiteHeaderLink({ className, active, ...props }: SiteHeaderLinkProps) {
  return (
    <NavigationMenuItem data-slot="site-header-item">
      <NavigationMenuLink
        data-slot="site-header-link"
        active={active}
        className={cn(
          navigationMenuTriggerStyle(),
          "relative flex-row gap-1.5 rounded-full p-0 px-3.5 hover:bg-accent focus-visible:bg-transparent",
          "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg]:text-current [&_[data-icon]]:shrink-0",
          // the current page is the selected item: a pink pill
          "data-[active]:bg-highlight data-[active]:text-highlight-foreground data-[active]:hover:bg-highlight",
          className,
        )}
        {...props}
      />
    </NavigationMenuItem>
  );
}

export interface SiteHeaderMenuProps extends Omit<React.ComponentProps<typeof NavigationMenuItem>, "title"> {
  /** The trigger's text. */
  label: React.ReactNode;
  /** Columns in the panel: 1 for a dropdown, 2 or 3 for a mega menu. Default 1. */
  columns?: 1 | 2 | 3;
  /** Marks the trigger when the current page lives inside this menu. */
  active?: boolean;
  /** Content placed beside the links, e.g. a featured article. */
  aside?: React.ReactNode;
}

const panelWidth = { 1: "md:w-72", 2: "md:w-[34rem]", 3: "md:w-[48rem]" } as const;
const panelColumns = { 1: "grid-cols-1", 2: "md:grid-cols-2", 3: "md:grid-cols-3" } as const;

/** A dropdown or mega menu inside SiteHeaderNav. */
export function SiteHeaderMenu({ label, columns = 1, active, aside, className, children, ...props }: SiteHeaderMenuProps) {
  return (
    <NavigationMenuItem data-slot="site-header-menu" {...props}>
      <NavigationMenuTrigger data-active={active ? "" : undefined}>{label}</NavigationMenuTrigger>
      <NavigationMenuContent>
        <div className={cn("flex gap-2", className)}>
          <ul className={cn("grid gap-0.5", panelWidth[columns], panelColumns[columns])}>{children}</ul>
          {aside ? (
            <div data-slot="site-header-menu-aside" className="hidden w-56 shrink-0 border-l border-border pl-3 md:block">
              {aside}
            </div>
          ) : null}
        </div>
      </NavigationMenuContent>
    </NavigationMenuItem>
  );
}

export interface SiteHeaderMenuItemProps extends Omit<React.ComponentProps<typeof NavigationMenuLink>, "title"> {
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
}

/** One destination inside a SiteHeaderMenu: title, optional icon and one line of description. */
export function SiteHeaderMenuItem({ title, description, icon, className, asChild, children, ...props }: SiteHeaderMenuItemProps) {
  const body = (
    <>
      {icon ? (
        <span
          data-slot="site-header-menu-item-icon"
          aria-hidden="true"
          className="grid size-9 shrink-0 place-content-center rounded-lg bg-raised text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:text-current [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0"
        >
          {icon}
        </span>
      ) : null}
      <span className="grid gap-0.5">
        <span className="text-label text-foreground">{title}</span>
        {description ? <span className="text-caption text-muted-foreground">{description}</span> : null}
      </span>
    </>
  );
  return (
    <li>
      <NavigationMenuLink
        data-slot="site-header-menu-item"
        asChild={asChild}
        className={cn("flex-row items-start gap-3 rounded-lg p-2.5", className)}
        {...props}
      >
        {asChild && React.isValidElement<{ children?: React.ReactNode }>(children)
          ? React.cloneElement(children, undefined, body)
          : body}
      </NavigationMenuLink>
    </li>
  );
}

export interface SiteHeaderSlotProps extends React.ComponentProps<"div"> {
  /** Only show at desktop widths; put it in the mobile menu instead. */
  desktopOnly?: boolean;
}

/** Search field or command-palette button. */
export function SiteHeaderSearch({ desktopOnly: onlyDesktop = false, className, ...props }: SiteHeaderSlotProps) {
  const { collapseBelow } = React.use(SiteHeaderContext);
  return (
    <div
      data-slot="site-header-search"
      role="search"
      className={cn("flex items-center", onlyDesktop && desktopOnly[collapseBelow], className)}
      {...props}
    />
  );
}

/** Sign in, primary call to action, cart, theme toggle. */
export function SiteHeaderActions({ desktopOnly: onlyDesktop = false, className, ...props }: SiteHeaderSlotProps) {
  const { collapseBelow } = React.use(SiteHeaderContext);
  return (
    <div
      data-slot="site-header-actions"
      className={cn("flex items-center gap-2", onlyDesktop && desktopOnly[collapseBelow], className)}
      {...props}
    />
  );
}

/** Holds the MobileNav. Shown only below the collapse breakpoint. */
export function SiteHeaderMobile({ className, ...props }: React.ComponentProps<"div">) {
  const { collapseBelow } = React.use(SiteHeaderContext);
  return <div data-slot="site-header-mobile" className={cn("flex items-center", mobileOnly[collapseBelow], className)} {...props} />;
}
