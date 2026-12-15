import * as React from "react";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";

export interface AppShellProps extends React.ComponentProps<"div"> {
  /**
   * "full": the header spans the top, sidebar and aside sit below it (docs, stores).
   * "inset": the sidebar runs the full height and the header sits over the main column (dashboards, agent consoles).
   */
  header?: "full" | "inset";
  /** Below this breakpoint the sidebar and aside are hidden and the shell is one column. Default "md". */
  breakpoint?: "md" | "lg";
  /** Sidebar width. Default "16rem". */
  sidebarWidth?: string;
  /** Aside width. Default "20rem". */
  asideWidth?: string;
  /**
   * Header height, used to place the sticky sidebar under it. Also published as
   * --kairos-header-height, so Sticky and sticky grid items inside the shell sit under the header. Default "3.5rem".
   */
  headerHeight?: string;
  /**
   * The height the shell fills and its sticky regions measure against. Default "100dvh".
   * Set a fixed height (and overflow-y-auto) to embed a shell in a panel, an iframe or a preview.
   */
  height?: string;
}

const layout = {
  full: {
    md: "md:grid-cols-[auto_minmax(0,1fr)_auto] md:[grid-template-areas:'header_header_header'_'sidebar_main_aside'_'sidebar_footer_aside']",
    lg: "lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:[grid-template-areas:'header_header_header'_'sidebar_main_aside'_'sidebar_footer_aside']",
  },
  inset: {
    md: "md:grid-cols-[auto_minmax(0,1fr)_auto] md:[grid-template-areas:'sidebar_header_aside'_'sidebar_main_aside'_'sidebar_footer_aside']",
    lg: "lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:[grid-template-areas:'sidebar_header_aside'_'sidebar_main_aside'_'sidebar_footer_aside']",
  },
} as const;

/**
 * The scaffold of an application: header, sidebar, main, aside and footer on
 * a CSS grid. It only places regions; put your Sidebar, navigation and
 * content inside them (or pass them with asChild). Server-component safe.
 */
export function AppShell({
  header = "full",
  breakpoint = "md",
  sidebarWidth = "16rem",
  asideWidth = "20rem",
  headerHeight = "3.5rem",
  height = "100dvh",
  className,
  style,
  ...props
}: AppShellProps) {
  return (
    <div
      data-slot="app-shell"
      data-header={header}
      data-breakpoint={breakpoint}
      className={cn(
        "group/app-shell isolate grid min-h-(--app-shell-height) grid-cols-[minmax(0,1fr)] grid-rows-[auto_1fr_auto] bg-background text-foreground",
        "[grid-template-areas:'header'_'main'_'footer']",
        layout[header][breakpoint],
        className,
      )}
      style={
        {
          "--app-shell-sidebar-width": sidebarWidth,
          "--app-shell-aside-width": asideWidth,
          "--app-shell-header-height": headerHeight,
          "--kairos-header-height": headerHeight,
          "--app-shell-height": height,
          ...style,
        } as React.CSSProperties
      }
      {...props}
    />
  );
}

/** "Skip to content": the first focusable element of the page, visible only on focus. */
export function AppShellSkipLink({ href = "#main", className, children = "Skip to content", ...props }: React.ComponentProps<"a">) {
  return (
    <a
      data-slot="app-shell-skip-link"
      href={href}
      className={cn(
        "sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-(--z-tooltip) focus:rounded-full focus:bg-highlight focus:px-4 focus:py-2",
        "focus:text-label focus:text-highlight-foreground focus:shadow-md focus-ring",
        className,
      )}
      {...props}
    >
      {children}
    </a>
  );
}

interface RegionProps extends React.ComponentProps<"div"> {
  /** Merge the region's placement onto your own element (e.g. a Sidebar). */
  asChild?: boolean;
}

/**
 * Sticky top bar on the page colour, over a 1px rule (solid: no blur glass).
 * Put the mobile navigation trigger here: the sidebar is hidden below the breakpoint.
 */
export function AppShellHeader({ asChild = false, className, ...props }: RegionProps) {
  const Comp = asChild ? Slot : "header";
  return (
    <Comp
      data-slot="app-shell-header"
      className={cn(
        "[grid-area:header] sticky top-0 z-(--z-header) flex h-(--app-shell-header-height) min-w-0 items-center gap-3 border-b border-border bg-background px-4",
        "[&_[data-icon]]:shrink-0",
        className,
      )}
      {...props}
    />
  );
}

/**
 * The sidebar region: hidden below the breakpoint, sticky and independently
 * scrollable above it. Hosts the Sidebar component or your own nav.
 */
export function AppShellSidebar({ asChild = false, className, ...props }: RegionProps) {
  const Comp = asChild ? Slot : "div";
  return (
    <Comp
      data-slot="app-shell-sidebar"
      className={cn(
        "[grid-area:sidebar] hidden w-(--app-shell-sidebar-width) min-w-0 flex-col overflow-y-auto overscroll-contain border-r border-sidebar-border bg-sidebar text-sidebar-foreground",
        "group-data-[breakpoint=md]/app-shell:md:flex group-data-[breakpoint=lg]/app-shell:lg:flex",
        "sticky group-data-[header=full]/app-shell:top-(--app-shell-header-height) group-data-[header=full]/app-shell:h-[calc(var(--app-shell-height)-var(--app-shell-header-height))]",
        "group-data-[header=inset]/app-shell:top-0 group-data-[header=inset]/app-shell:h-(--app-shell-height)",
        className,
      )}
      {...props}
    />
  );
}

/** The page content. Rendered as <main id="main"> so the skip link lands here. */
export interface AppShellMainProps extends RegionProps {
  /** "main" (default) is the page's main landmark. Use "div" when the shell is nested in another page's main, as in a preview. */
  as?: "main" | "div";
}

export function AppShellMain({ asChild = false, as = "main", id = "main", className, ...props }: AppShellMainProps) {
  const Comp = asChild ? Slot : as;
  return (
    <Comp
      data-slot="app-shell-main"
      id={id}
      tabIndex={-1}
      className={cn("[grid-area:main] min-w-0 outline-none", className)}
      {...props}
    />
  );
}

export interface AppShellAsideProps extends RegionProps {
  /** The breakpoint from which the aside shows. Must be at or above the shell's breakpoint. Default "lg". */
  showFrom?: "md" | "lg" | "xl" | "2xl";
}

/** A secondary column on the right: details, an inspector, an agent's activity. */
export function AppShellAside({ asChild = false, showFrom = "lg", className, ...props }: AppShellAsideProps) {
  const Comp = asChild ? Slot : "aside";
  return (
    <Comp
      data-slot="app-shell-aside"
      data-show-from={showFrom}
      className={cn(
        "[grid-area:aside] hidden w-(--app-shell-aside-width) min-w-0 flex-col overflow-y-auto overscroll-contain border-l border-border",
        "data-[show-from=md]:md:flex data-[show-from=lg]:lg:flex data-[show-from=xl]:xl:flex data-[show-from=2xl]:2xl:flex",
        "sticky group-data-[header=full]/app-shell:top-(--app-shell-header-height) group-data-[header=full]/app-shell:h-[calc(var(--app-shell-height)-var(--app-shell-header-height))]",
        "group-data-[header=inset]/app-shell:top-0 group-data-[header=inset]/app-shell:h-(--app-shell-height)",
        className,
      )}
      {...props}
    />
  );
}

export function AppShellFooter({ asChild = false, className, ...props }: RegionProps) {
  const Comp = asChild ? Slot : "footer";
  return (
    <Comp
      data-slot="app-shell-footer"
      className={cn("[grid-area:footer] min-w-0 border-t border-border px-4 py-3 text-caption text-muted-foreground", className)}
      {...props}
    />
  );
}
