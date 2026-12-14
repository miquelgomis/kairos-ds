"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { useFieldControl } from "./field.tsx";
import { controlClasses } from "./input.tsx";

/** Multi-line text control. Grows with its content (field-sizing) up to max-h. */
export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  const field = useFieldControl(props);
  return (
    <textarea
      data-slot="textarea"
      className={cn(controlClasses, "field-sizing-content min-h-16 max-h-80 px-3 py-2", className)}
      {...props}
      {...field}
    />
  );
}
