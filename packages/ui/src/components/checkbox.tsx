"use client";

import * as React from "react";
import { Checkbox as CheckboxPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { useFieldControl } from "./field.tsx";

export function Checkbox({ className, ...props }: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
  const field = useFieldControl(props);
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        "peer grid size-[1.125rem] shrink-0 place-content-center rounded-sm border-[1.5px] border-input bg-transparent",
        "pressable hover:border-foreground",
        // checked is the human's pink: choosing is an action
        "data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground",
        "data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary data-[state=indeterminate]:text-primary-foreground",
        "focus-ring",
        "aria-invalid:border-destructive disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
      {...field}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="group grid place-content-center"
      >
        {/* The mark writes itself (animate-draw-stroke); instant under reduced and off motion. */}
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={2.25} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5">
          <path d="M3.5 7.75l3 3L12.5 4.25" pathLength={1} className="animate-draw-stroke [stroke-dasharray:1] group-data-[state=indeterminate]:hidden" />
          <path d="M4 8h8" pathLength={1} className="hidden animate-draw-stroke [stroke-dasharray:1] group-data-[state=indeterminate]:block" />
        </svg>
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}
