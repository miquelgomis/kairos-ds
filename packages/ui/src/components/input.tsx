"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { useFieldControl } from "./field.tsx";
import { iconHost } from "./icon.tsx";

export const controlClasses = cn(
  "w-full min-w-0 rounded-lg border border-input bg-card text-body-sm text-foreground shadow-xs",
  "transition-[border-color,box-shadow,background-color] motion-hover",
  "placeholder:text-muted-foreground hover:border-foreground",
  "focus-visible:border-ring focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring",
  "aria-invalid:border-destructive aria-invalid:focus-visible:outline-destructive",
  "disabled:cursor-not-allowed disabled:opacity-50 [&:is(input,textarea):read-only]:bg-muted [&:is(input,textarea):read-only]:shadow-none",
);

export interface InputProps extends React.ComponentProps<"input"> {
  /** Decorative icon inside the field, before the text (a search glass, a currency mark). Any source. */
  startIcon?: React.ReactNode;
  /** Decorative icon inside the field, after the text. For a clickable action use InputGroup. */
  endIcon?: React.ReactNode;
}

const adornment = cn(
  "pointer-events-none absolute inset-y-0 flex items-center text-muted-foreground",
  iconHost,
);

export function Input({ className, type = "text", startIcon, endIcon, ...props }: InputProps) {
  const field = useFieldControl(props);
  const input = (
    <input
      data-slot="input"
      type={type}
      className={cn(
        controlClasses,
        "h-9 px-3",
        startIcon != null && "ps-9",
        endIcon != null && "pe-9",
        "file:mr-3 file:h-full file:border-0 file:bg-transparent file:text-label file:text-foreground",
        className,
      )}
      {...props}
      {...field}
    />
  );
  if (startIcon == null && endIcon == null) return input;
  return (
    <span data-slot="input-wrapper" className="relative flex w-full min-w-0 items-center has-disabled:opacity-50 [&>input]:disabled:opacity-100">
      {startIcon != null ? (
        <span data-slot="input-icon" data-position="start" aria-hidden="true" className={cn(adornment, "start-3")}>
          {startIcon}
        </span>
      ) : null}
      {input}
      {endIcon != null ? (
        <span data-slot="input-icon" data-position="end" aria-hidden="true" className={cn(adornment, "end-3")}>
          {endIcon}
        </span>
      ) : null}
    </span>
  );
}
