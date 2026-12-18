"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../lib/cn.ts";
import { CloseIcon, InfoIcon, OctagonAlertIcon, TriangleAlertIcon } from "../lib/icons.tsx";

export const bannerVariants = cva(
  [
    "group/banner relative flex w-full items-center gap-3 px-4 py-2.5 text-body-sm sm:px-6",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4",
  ],
  {
    variants: {
      // Quiet notices sit on a raised tone; warnings and failures are status fills (warning is never text).
      // On a fill the pink focus ring would vanish (or clash): it takes the fill's text colour.
      variant: {
        neutral: "border-b border-border bg-raised text-foreground [&>svg]:text-muted-foreground",
        info: "border-b border-border bg-raised text-foreground [&>svg]:text-info",
        warning: "bg-warning text-warning-foreground [--ring:var(--warning-foreground)]",
        danger: "bg-destructive text-destructive-foreground [--ring:var(--destructive-foreground)]",
        /** Something needs a person: the pink fill. One at a time. */
        moment: "bg-highlight text-highlight-foreground [--ring:var(--highlight-foreground)]",
      },
    },
    defaultVariants: { variant: "neutral" },
  },
);

const defaultIcons = { neutral: null, info: InfoIcon, warning: TriangleAlertIcon, danger: OctagonAlertIcon, moment: null } as const;

export interface BannerProps extends React.ComponentProps<"section">, VariantProps<typeof bannerVariants> {
  /** Accessible name of the region. Default "Announcement". */
  label?: string;
  /** Replace the icon, or pass `null` for none. */
  icon?: React.ReactNode;
  /** Controlled visibility. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Show a dismiss button. */
  dismissible?: boolean;
  /** Every string, for translation (label wins). Defaults in defaultBannerLabels. */
  labels?: Partial<BannerLabels>;
}

export interface BannerLabels {
  /** Name of the region. */
  label: string;
  dismiss: string;
}

export const defaultBannerLabels: BannerLabels = { label: "Announcement", dismiss: "Dismiss" };

/**
 * A page-level announcement across the top of the app: maintenance, a
 * degraded provider, a plan limit. One at a time; inline problems belong in Alert.
 */
export function Banner({
  variant,
  label,
  icon,
  open: openProp,
  defaultOpen = true,
  onOpenChange,
  dismissible = false,
  labels: labelsProp,
  className,
  children,
  ...props
}: BannerProps) {
  const labels = { ...defaultBannerLabels, ...labelsProp };
  const [inner, setInner] = React.useState(defaultOpen);
  const open = openProp ?? inner;
  if (!open) return null;
  const v = variant ?? "neutral";
  const Icon = defaultIcons[v];
  return (
    <section
      data-slot="banner"
      data-variant={v}
      data-state="open"
      aria-label={label ?? labels.label}
      className={cn(bannerVariants({ variant }), className)}
      {...props}
    >
      {icon === undefined ? (Icon ? <Icon /> : null) : icon}
      <div data-slot="banner-content" className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
        {children}
      </div>
      {dismissible ? (
        <button
          type="button"
          data-slot="banner-close"
          aria-label={labels.dismiss}
          onClick={() => {
            if (openProp === undefined) setInner(false);
            onOpenChange?.(false);
          }}
          className={cn(
            "-me-1.5 grid size-8 shrink-0 place-content-center rounded-full text-current opacity-80",
            "transition-[background-color,opacity] motion-hover hover:bg-current/10 hover:opacity-100",
            "pressable focus-ring pointer-coarse:size-11",
          )}
        >
          <CloseIcon className="size-4" />
        </button>
      ) : null}
    </section>
  );
}

export function BannerTitle({ className, ...props }: React.ComponentProps<"strong">) {
  return <strong data-slot="banner-title" className={cn("font-semibold", className)} {...props} />;
}

export function BannerDescription({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="banner-description" className={cn("group-data-[variant=info]/banner:text-muted-foreground group-data-[variant=neutral]/banner:text-muted-foreground", className)} {...props} />;
}

/** A link or small button that acts on the announcement. */
export function BannerAction({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="banner-action" className={cn("flex items-center gap-2 sm:ms-auto", className)} {...props} />;
}
