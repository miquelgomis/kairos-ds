import * as React from "react";
import { cn } from "../lib/cn.ts";
import { iconHostXs } from "./icon.tsx";

export function Kbd({ className, ...props }: React.ComponentProps<"kbd">) {
  return (
    <kbd
      data-slot="kbd"
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center gap-0.5 rounded-sm border border-input border-b-2 bg-card px-1.5 font-mono text-[0.6875rem] leading-none font-medium text-foreground",
        // key glyphs as icons (⌘ drawn as an svg, an arrow from any set)
        iconHostXs,
        className,
      )}
      {...props}
    />
  );
}

export function KbdGroup({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="kbd-group" className={cn("inline-flex items-center gap-1", className)} {...props} />;
}
