"use client";

import * as React from "react";
import { Switch as SwitchPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { useFieldControl } from "./field.tsx";

export function Switch({ className, ...props }: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  const field = useFieldControl(props);
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "peer group/switch inline-flex h-6 w-11 shrink-0 items-center rounded-full border border-transparent p-0.5",
        "transition-colors motion-hover",
        "data-[state=checked]:bg-primary data-[state=unchecked]:bg-input",
        "focus-ring",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
      {...field}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          "pointer-events-none block size-5 rounded-full bg-background shadow-xs",
          // the thumb travels on a spring and stretches while held, like a physical toggle
          "transition-[translate,width] motion-release",
          "group-active/switch:w-6 data-[state=checked]:translate-x-5 data-[state=unchecked]:translate-x-0 group-active/switch:data-[state=checked]:translate-x-4",
          "rtl:data-[state=checked]:-translate-x-5 rtl:group-active/switch:data-[state=checked]:-translate-x-4",
        )}
      />
    </SwitchPrimitive.Root>
  );
}
