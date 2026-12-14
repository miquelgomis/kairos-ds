import * as React from "react";
import { cn } from "../lib/cn.ts";

export interface InlineCodeProps extends React.ComponentProps<"code"> {
  /** "default" sits on a muted chip; "plain" is just the machine voice, for dense tables and logs. */
  variant?: "default" | "plain";
}

/** A short piece of code in running text: a function, a flag, a file path. Speaks in the machine voice (mono). */
export function InlineCode({ variant = "default", className, ...props }: InlineCodeProps) {
  return (
    <code
      data-slot="inline-code"
      data-variant={variant}
      className={cn(
        "font-mono text-[0.875em] text-foreground [overflow-wrap:anywhere]",
        variant === "default" && "rounded-xs bg-foreground/10 px-[0.35em] py-[0.15em] [box-decoration-break:clone]",
        className,
      )}
      {...props}
    />
  );
}
