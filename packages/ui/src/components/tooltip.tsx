"use client";

import * as React from "react";
import { Tooltip as TooltipPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { iconHostXs } from "./icon.tsx";
import { anchoredMotion } from "../lib/surface.ts";

const HasProvider = React.createContext(false);

/** Put one provider near the root so tooltips share their open delay. */
export function TooltipProvider({ delayDuration = 300, children, ...props }: React.ComponentProps<typeof TooltipPrimitive.Provider>) {
  return (
    <TooltipPrimitive.Provider data-slot="tooltip-provider" delayDuration={delayDuration} {...props}>
      <HasProvider.Provider value>{children}</HasProvider.Provider>
    </TooltipPrimitive.Provider>
  );
}

/**
 * One tooltip. Under a TooltipProvider it shares that provider's delay; without one it brings its
 * own, so a tooltip copied on its own works instead of throwing.
 */
export function Tooltip(props: React.ComponentProps<typeof TooltipPrimitive.Root>) {
  const root = <TooltipPrimitive.Root {...props} />;
  return React.useContext(HasProvider) ? root : <TooltipProvider>{root}</TooltipProvider>;
}
export const TooltipTrigger = TooltipPrimitive.Trigger;

export function TooltipContent({ className, sideOffset = 6, children, ...props }: React.ComponentProps<typeof TooltipPrimitive.Content>) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        data-slot="tooltip-content"
        sideOffset={sideOffset}
        className={cn(
          "z-tooltip max-w-64 rounded-md bg-foreground px-2.5 py-1.5 text-caption font-medium text-background text-balance shadow-sm",
          // icons inside a tooltip sit at caption size
          "[&_svg]:inline [&_svg]:align-[-0.15em]",
          iconHostXs,
          "origin-(--radix-tooltip-content-transform-origin)",
          anchoredMotion,
          "data-[state=delayed-open]:animate-enter-popover data-[state=instant-open]:animate-enter-popover",
          className,
        )}
        {...props}
      >
        {children}
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  );
}
