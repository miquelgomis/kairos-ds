"use client";

import * as React from "react";
import { ToggleGroup as ToggleGroupPrimitive } from "radix-ui";
import type { VariantProps } from "class-variance-authority";
import { cn } from "../lib/cn.ts";
import { toggleVariants } from "./toggle.tsx";

type ToggleGroupContextValue = VariantProps<typeof toggleVariants> & { attached: boolean };
const ToggleGroupContext = React.createContext<ToggleGroupContextValue>({ size: "md", variant: "default", attached: true });

export type ToggleGroupProps = React.ComponentProps<typeof ToggleGroupPrimitive.Root> &
  VariantProps<typeof toggleVariants> & {
    /** Join the items into one segmented control. Default true; false spaces them apart. */
    attached?: boolean;
  };

export function ToggleGroup({ className, variant = "default", size = "md", attached = true, children, ...props }: ToggleGroupProps) {
  const ctx = React.useMemo(() => ({ variant, size, attached }), [variant, size, attached]);
  return (
    <ToggleGroupPrimitive.Root
      data-slot="toggle-group"
      data-variant={variant}
      data-size={size}
      data-attached={attached || undefined}
      className={cn(
        "group/toggle-group flex w-fit items-center",
        attached ? "gap-0" : "gap-1",
        attached && variant === "default" && "gap-0.5 rounded-full bg-foreground/10 p-1",
        className,
      )}
      {...props}
    >
      <ToggleGroupContext.Provider value={ctx}>{children}</ToggleGroupContext.Provider>
    </ToggleGroupPrimitive.Root>
  );
}

export function ToggleGroupItem({ className, variant, size, ...props }: React.ComponentProps<typeof ToggleGroupPrimitive.Item> & VariantProps<typeof toggleVariants>) {
  const ctx = React.useContext(ToggleGroupContext);
  const v = variant ?? ctx.variant;
  return (
    <ToggleGroupPrimitive.Item
      data-slot="toggle-group-item"
      data-variant={v}
      className={cn(
        toggleVariants({ variant: v, size: size ?? ctx.size }),
        "min-w-0 flex-1 shrink-0 focus-visible:z-10",
        // Segmented (default): the pressed item lifts out of the track as a card pill with a printed shadow.
        ctx.attached && v === "default" && "hover:bg-card/50 data-[state=on]:bg-card data-[state=on]:text-foreground data-[state=on]:shadow-sm data-[state=on]:hover:bg-card",
        // Attached outline: shared borders, pill ends only.
        ctx.attached && v === "outline" && "rounded-none border-s-0 first:rounded-s-full first:border-s last:rounded-e-full data-[state=on]:border-input",
        className,
      )}
      {...props}
    />
  );
}
