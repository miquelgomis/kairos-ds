import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../lib/cn.ts";
import { Slot as RadixSlot } from "radix-ui";
import { Slot } from "../lib/slot.tsx";
import { iconHostXs } from "./icon.tsx";

export const badgeVariants = cva(
  ["inline-flex h-6 w-fit shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 text-caption font-semibold", iconHostXs],
  {
    variants: {
      variant: {
        neutral: "border-transparent bg-muted text-foreground",
        outline: "border-border text-foreground",
        ai: "border-ai-border bg-ai-muted text-ai",
        success: "border-transparent bg-success text-success-foreground",
        // warning is a fill colour: never text on the canvas
        warning: "border-transparent bg-warning text-warning-foreground",
        danger: "border-transparent bg-destructive text-destructive-foreground",
        moment: "border-transparent bg-highlight text-highlight-foreground",
      },
    },
    defaultVariants: { variant: "neutral" },
  },
);

export interface BadgeProps extends React.ComponentProps<"span">, VariantProps<typeof badgeVariants> {
  asChild?: boolean;
  /** Icon before the text, from any source. Decorative: the text says what the badge means. */
  startIcon?: React.ReactNode;
  /** Icon after the text. Decorative. */
  endIcon?: React.ReactNode;
}

function BadgeIcon({ position, children }: { position: "start" | "end"; children: React.ReactNode }) {
  return (
    <span data-slot="badge-icon" data-position={position} aria-hidden="true" className="-mx-0.5 inline-flex shrink-0 items-center">
      {children}
    </span>
  );
}

export function Badge({ className, variant, asChild = false, startIcon, endIcon, children, ...props }: BadgeProps) {
  const Comp = asChild ? Slot : "span";
  const start = startIcon != null ? <BadgeIcon key="start" position="start">{startIcon}</BadgeIcon> : null;
  const end = endIcon != null ? <BadgeIcon key="end" position="end">{endIcon}</BadgeIcon> : null;
  const content =
    start || end
      ? [start, asChild ? <RadixSlot.Slottable key="label">{children}</RadixSlot.Slottable> : <React.Fragment key="label">{children}</React.Fragment>, end]
      : children;
  return (
    <Comp
      data-slot="badge"
      data-variant={variant ?? "neutral"}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    >
      {content}
    </Comp>
  );
}
