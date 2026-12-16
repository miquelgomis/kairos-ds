"use client";

import * as React from "react";
import { Popover as PopoverPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { exitNonModalOnTab } from "../lib/popover-tab.ts";
import { anchoredMotion, popoverSurface } from "../lib/surface.ts";

const PopoverModalContext = React.createContext(false);

export function Popover(props: React.ComponentProps<typeof PopoverPrimitive.Root>) {
  return (
    <PopoverModalContext.Provider value={props.modal ?? false}>
      <PopoverPrimitive.Root {...props} />
    </PopoverModalContext.Provider>
  );
}

export const PopoverTrigger = PopoverPrimitive.Trigger;
export const PopoverAnchor = PopoverPrimitive.Anchor;
export const PopoverClose = PopoverPrimitive.Close;

export function PopoverContent({
  className,
  align = "center",
  sideOffset = 6,
  onKeyDownCapture,
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Content>) {
  const modal = React.useContext(PopoverModalContext);
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        data-slot="popover-content"
        align={align}
        sideOffset={sideOffset}
        onKeyDownCapture={(event) => {
          onKeyDownCapture?.(event);
          if (!modal) exitNonModalOnTab(event);
        }}
        className={cn(popoverSurface, anchoredMotion, "w-72 p-4", className)}
        {...props}
      />
    </PopoverPrimitive.Portal>
  );
}
