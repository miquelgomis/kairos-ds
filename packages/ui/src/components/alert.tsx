import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../lib/cn.ts";
import { CircleCheckIcon, InfoIcon, OctagonAlertIcon, TriangleAlertIcon } from "../lib/icons.tsx";

export const alertVariants = cva(
  [
    "relative grid w-full grid-cols-[1.75rem_1fr] items-start gap-x-3 gap-y-0.5 rounded-2xl border border-border bg-card p-4 text-body-sm text-card-foreground",
    "has-data-[slot=alert-action]:grid-cols-[1.75rem_1fr_auto]",
    // max-sm: the action drops under the text so nothing squeezes on a phone
    "max-sm:has-data-[slot=alert-action]:grid-cols-[1.75rem_1fr]",
  ],
  {
    variants: {
      // Status is a filled disc behind the icon (shape first, colour second), never coloured text.
      variant: {
        info: "[&_[data-slot=alert-icon]]:bg-info [&_[data-slot=alert-icon]]:text-info-foreground",
        success: "[&_[data-slot=alert-icon]]:bg-success [&_[data-slot=alert-icon]]:text-success-foreground",
        warning: "[&_[data-slot=alert-icon]]:bg-warning [&_[data-slot=alert-icon]]:text-warning-foreground",
        danger: "border-destructive/40 [&_[data-slot=alert-icon]]:bg-destructive [&_[data-slot=alert-icon]]:text-destructive-foreground",
      },
    },
    defaultVariants: { variant: "info" },
  },
);

const icons = { info: InfoIcon, success: CircleCheckIcon, warning: TriangleAlertIcon, danger: OctagonAlertIcon } as const;

export interface AlertProps extends React.ComponentProps<"div">, VariantProps<typeof alertVariants> {
  /** Replace the status icon, or pass `null` for none. */
  icon?: React.ReactNode;
}

/**
 * An inline callout that stays in the flow of the page. Danger and warning
 * use role="alert" so they are spoken when they appear; info and success are
 * a polite status.
 */
export function Alert({ className, variant, icon, role, children, ...props }: AlertProps) {
  const v = variant ?? "info";
  const Icon = icons[v];
  return (
    <div
      data-slot="alert"
      data-variant={v}
      data-icon={icon === null ? "none" : undefined}
      role={role ?? (v === "danger" || v === "warning" ? "alert" : "status")}
      className={cn(alertVariants({ variant }), "group/alert data-[icon=none]:grid-cols-[1fr] data-[icon=none]:has-data-[slot=alert-action]:grid-cols-[1fr_auto]", className)}
      {...props}
    >
      {icon === null ? null : (
        <span
          data-slot="alert-icon"
          aria-hidden="true"
          className="grid size-7 place-content-center rounded-full animate-snap-in [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4 [&_img]:size-4"
        >
          {icon === undefined ? <Icon /> : icon}
        </span>
      )}
      {children}
    </div>
  );
}

export function AlertTitle({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="alert-title" className={cn("col-start-2 pt-1 font-semibold text-foreground group-data-[icon=none]/alert:col-start-1 group-data-[icon=none]/alert:pt-0", className)} {...props} />;
}

export function AlertDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-description"
      className={cn("col-start-2 text-pretty text-muted-foreground group-data-[icon=none]/alert:col-start-1 [&_a]:font-medium [&_a]:text-foreground [&_a]:underline [&_a]:decoration-primary [&_a]:underline-offset-4", className)}
      {...props}
    />
  );
}

/** A button or link that resolves the alert. Sits at the trailing edge. */
export function AlertAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-action"
      className={cn("col-start-3 row-span-2 row-start-1 flex items-center gap-2 self-center group-data-[icon=none]/alert:col-start-2 max-sm:col-start-2 max-sm:row-span-1 max-sm:row-start-auto max-sm:mt-2 max-sm:self-start", className)}
      {...props}
    />
  );
}
