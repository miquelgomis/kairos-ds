"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";
import { ArrowRightIcon, CloseIcon } from "../lib/icons.tsx";
import { sanitizeUrl } from "../lib/url.ts";

const noopSubscribe = () => () => {};

function readDismissed(storageKey: string | undefined): boolean {
  if (!storageKey) return false;
  try {
    return window.localStorage.getItem(storageKey) === "dismissed";
  } catch {
    return false; // storage unavailable: show it
  }
}

export const announcementBarVariants = cva(
  "@container/announcement relative w-full border-b text-body-sm",
  {
    variants: {
      /**
       * neutral: a quiet band on the page colour.
       * inverted: ink band, for launches and outages.
       * moment: the accent tint, for something the visitor must act on (a deadline, a required change).
       */
      variant: {
        neutral: "border-border bg-raised text-foreground",
        inverted: "border-transparent bg-ink text-ink-foreground",
        moment: "border-moment-border bg-moment-muted text-foreground",
      },
    },
    defaultVariants: { variant: "neutral" },
  },
);

export interface AnnouncementBarProps extends React.ComponentProps<"div">, VariantProps<typeof announcementBarVariants> {
  /** Show a close button. Pair with onDismiss or storageKey. */
  dismissible?: boolean;
  onDismiss?: () => void;
  /** Remember the dismissal in localStorage under this key. Change the key for a new announcement. */
  storageKey?: string;
  dismissLabel?: string;
}

/**
 * One line above the header: a release, an event, a change that affects the
 * visitor. Static: no marquee, no pulsing dot. Dismissal is remembered.
 */
export function AnnouncementBar({
  variant,
  dismissible = false,
  onDismiss,
  storageKey,
  dismissLabel = "Dismiss announcement",
  className,
  children,
  "aria-label": ariaLabel = "Announcement",
  ...props
}: AnnouncementBarProps) {
  const [dismissed, setDismissed] = React.useState(false);
  // Read from storage only on the client, after hydration, so server and client agree.
  const storedDismissed = React.useSyncExternalStore(
    noopSubscribe,
    () => readDismissed(storageKey),
    () => false,
  );

  if (dismissed || storedDismissed) return null;

  return (
    <div
      role="region"
      aria-label={ariaLabel}
      data-slot="announcement-bar"
      data-variant={variant ?? "neutral"}
      className={cn(announcementBarVariants({ variant }), className)}
      {...props}
    >
      <div className={cn("mx-auto flex min-h-10 max-w-7xl items-center justify-center gap-x-3 gap-y-1 px-4 py-2 text-center", dismissible && "pr-12")}>
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">{children}</div>
      </div>
      {dismissible ? (
        <button
          type="button"
          data-slot="announcement-bar-dismiss"
          aria-label={dismissLabel}
          onClick={() => {
            setDismissed(true);
            if (storageKey) {
              try {
                window.localStorage.setItem(storageKey, "dismissed");
              } catch {
                // ignore
              }
            }
            onDismiss?.();
          }}
          className="pressable focus-ring absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-content-center rounded-full opacity-70 hover:bg-current/10 hover:opacity-100"
        >
          <CloseIcon className="size-4" />
        </button>
      ) : null}
    </div>
  );
}

/** A label before the message: "New", "Event", "Maintenance". A still pill, never a pulsing one. */
export function AnnouncementBarTag({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="announcement-bar-tag"
      className={cn(
        "inline-flex h-6 items-center gap-1 rounded-full bg-current/10 px-2.5 text-caption font-semibold",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5 [&_[data-icon]]:shrink-0",
        className,
      )}
      {...props}
    />
  );
}

export interface AnnouncementBarLinkProps extends React.ComponentProps<"a"> {
  asChild?: boolean;
}

export function AnnouncementBarLink({ asChild = false, href, className, children, ...props }: AnnouncementBarLinkProps) {
  const Comp = asChild ? Slot : "a";
  // javascript:, data:, vbscript: and other schemes are dropped; a child link (asChild) keeps its own.
  const safeHref = asChild ? href : (sanitizeUrl(href) ?? undefined);
  return (
    <Comp
      data-slot="announcement-bar-link"
      className={cn(
        "focus-ring group/link inline-flex items-center gap-1 rounded-xs font-semibold underline decoration-current/40 decoration-2 underline-offset-4 hover:decoration-current",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5 [&_[data-icon]]:shrink-0",
        className,
      )}
      {...props}
      {...(safeHref !== undefined ? { href: safeHref } : {})}
    >
      {asChild ? children : (
        <>
          {children}
          <ArrowRightIcon className="size-3.5 transition-[translate] motion-hover group-hover/link:translate-x-0.5 rtl:rotate-180" />
        </>
      )}
    </Comp>
  );
}
