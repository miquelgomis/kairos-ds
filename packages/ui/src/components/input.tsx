"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { useFieldControl } from "./field.tsx";

export const controlClasses = cn(
  "w-full min-w-0 rounded-md border border-input bg-transparent text-body-sm text-foreground",
  "transition-[border-color,box-shadow] motion-hover",
  "placeholder:text-muted-foreground",
  "focus-visible:border-ring focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring/40",
  "aria-invalid:border-destructive aria-invalid:focus-visible:outline-destructive/40",
  "disabled:cursor-not-allowed disabled:opacity-50 read-only:bg-muted/40",
);

export function Input({ className, type = "text", ...props }: React.ComponentProps<"input">) {
  const field = useFieldControl(props);
  return (
    <input
      data-slot="input"
      type={type}
      className={cn(
        controlClasses,
        "h-9 px-3",
        "file:mr-3 file:h-full file:border-0 file:bg-transparent file:text-label file:text-foreground",
        className,
      )}
      {...props}
      {...field}
    />
  );
}
