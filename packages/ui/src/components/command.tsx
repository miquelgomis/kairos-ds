"use client";

import * as React from "react";
import { Command as CommandPrimitive, useCommandState } from "cmdk";
import { cn } from "../lib/cn.ts";
import { SearchIcon } from "../lib/icons.tsx";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./dialog.tsx";

export function Command({ className, ...props }: React.ComponentProps<typeof CommandPrimitive>) {
  return (
    <CommandPrimitive
      data-slot="command"
      className={cn(
        "flex size-full flex-col overflow-hidden rounded-xl bg-popover text-popover-foreground",
        className,
      )}
      {...props}
    />
  );
}

export interface CommandDialogProps extends React.ComponentProps<typeof Dialog> {
  /** Accessible name of the palette. Visually hidden. */
  title?: string;
  /** Accessible description. Visually hidden. */
  description?: string;
  className?: string;
  /** Props for the inner Command (filter, loop, value, shouldFilter…). */
  commandProps?: React.ComponentProps<typeof CommandPrimitive>;
  showClose?: boolean;
}

/**
 * A command palette in a modal. It anchors to the upper third of the screen
 * so the input stays still while the list grows and shrinks.
 */
export function CommandDialog({
  title = "Command palette",
  description = "Search for a command to run.",
  className,
  commandProps,
  showClose = false,
  children,
  ...props
}: CommandDialogProps) {
  return (
    <Dialog {...props}>
      <DialogContent
        data-slot="command-dialog"
        showClose={showClose}
        className={cn("mt-[12dvh] mb-auto max-w-xl gap-0 overflow-hidden p-0", className)}
      >
        <DialogTitle className="sr-only">{title}</DialogTitle>
        <DialogDescription className="sr-only">{description}</DialogDescription>
        <Command {...commandProps}>{children}</Command>
      </DialogContent>
    </Dialog>
  );
}

export function CommandInput({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Input>) {
  return (
    <div
      data-slot="command-input-wrapper"
      // The input itself has no outline; the row shows focus with a ring-coloured underline.
      className="flex h-12 items-center gap-2.5 border-b border-border px-3.5 has-[input:focus-visible]:shadow-[inset_0_-2px_0_var(--ring)] forced-colors:has-[input:focus-visible]:border-[Highlight]"
    >
      <SearchIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      <CommandPrimitive.Input
        data-slot="command-input"
        className={cn(
          "flex h-full w-full bg-transparent text-body outline-none placeholder:text-muted-foreground",
          "disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
        {...props}
      />
    </div>
  );
}

/** The results. Its height follows the number of results, timed by the layout motion token. */
export function CommandList({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.List>) {
  return (
    <CommandPrimitive.List
      data-slot="command-list"
      className={cn(
        "max-h-[min(22rem,60dvh)] scroll-py-1.5 overflow-x-hidden overflow-y-auto overscroll-contain",
        "h-(--cmdk-list-height) transition-[height] motion-layout",
        className,
      )}
      {...props}
    />
  );
}

export function CommandEmpty({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Empty>) {
  return (
    <CommandPrimitive.Empty
      data-slot="command-empty"
      className={cn("px-4 py-8 text-center text-body-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

/** Shown while results load. Says what is happening instead of spinning. */
export function CommandLoading({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Loading>) {
  return (
    <CommandPrimitive.Loading
      data-slot="command-loading"
      className={cn("px-4 py-3 text-caption text-muted-foreground", className)}
      {...props}
    />
  );
}

export function CommandGroup({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Group>) {
  return (
    <CommandPrimitive.Group
      data-slot="command-group"
      className={cn(
        "overflow-hidden p-1.5 text-foreground",
        "[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pt-1.5 [&_[cmdk-group-heading]]:pb-1",
        "[&_[cmdk-group-heading]]:text-caption [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

/**
 * A divider between groups. Hidden while searching, like cmdk's own
 * separator, but decorative (aria-hidden) so the listbox only owns options.
 */
export function CommandSeparator({ className, alwaysRender = false, ...props }: React.ComponentProps<"div"> & { alwaysRender?: boolean }) {
  const searching = useCommandState((state) => state.search !== "");
  if (searching && !alwaysRender) return null;
  return <div data-slot="command-separator" aria-hidden="true" className={cn("mx-1.5 h-px bg-border", className)} {...props} />;
}

export function CommandItem({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Item>) {
  return (
    <CommandPrimitive.Item
      data-slot="command-item"
      className={cn(
        "relative flex cursor-default items-center gap-2.5 rounded-md px-2.5 py-2 text-body-sm outline-none select-none",
        "transition-colors motion-hover",
        "data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground data-[selected=true]:[&_svg]:text-accent-foreground",
        "data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground",
        "[&_[data-icon]]:pointer-events-none [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4 [&_[data-icon]]:text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

export function CommandShortcut({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="command-shortcut"
      className={cn("ms-auto ps-4 font-mono text-caption text-muted-foreground", className)}
      {...props}
    />
  );
}
