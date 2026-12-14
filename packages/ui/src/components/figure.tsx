import * as React from "react";
import { cn } from "../lib/cn.ts";

/** A self-contained piece of content (image, chart, code, quote) with its caption. */
export function Figure({ className, ...props }: React.ComponentProps<"figure">) {
  return <figure data-slot="figure" className={cn("grid min-w-0 gap-2.5", className)} {...props} />;
}

export interface FigureCaptionProps extends React.ComponentProps<"figcaption"> {
  /** A reference label set in the machine voice before the caption: "Fig. 3", "Plate 2", "T+00:42". */
  label?: React.ReactNode;
  /** Caption alignment. Default "start". */
  align?: "start" | "center" | "end";
}

export function FigureCaption({ label, align = "start", className, children, ...props }: FigureCaptionProps) {
  return (
    <figcaption
      data-slot="figure-caption"
      className={cn(
        "text-caption text-muted-foreground text-pretty",
        align === "center" && "text-center",
        align === "end" && "text-end",
        className,
      )}
      {...props}
    >
      {label ? (
        <span data-slot="figure-caption-label" className="mr-2 font-mono text-overline uppercase text-foreground">
          {label}
        </span>
      ) : null}
      {children}
    </figcaption>
  );
}
