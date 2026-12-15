"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatDateTime } from "../lib/format.ts";
import { Badge } from "./badge.tsx";
import { useLocale } from "./locale-provider.tsx";
import { useHydrationSafeTimeZone } from "./relative-time.tsx";

export type PostStatus = "draft" | "scheduled" | "published" | "archived";
export type PostVisibility = "public" | "members" | "paid" | "private";

export interface PostStatusBadgeProps
  extends Omit<React.ComponentProps<"span">, "children"> {
  status: PostStatus;
  /** Scheduled for, published on, archived on. Printed in the locale. */
  date?: Date | number | string | null;
  /** Adds "Members", "Paid" or "Private" after the status. "public" adds nothing. */
  visibility?: PostVisibility;
  /** Replace the status glyph with any icon. */
  icon?: React.ReactNode;
  /** Override the label ("Sent", "Live"). */
  label?: string;
  locale?: string;
}

const labels: Record<PostStatus, string> = {
  draft: "Draft",
  scheduled: "Scheduled",
  published: "Published",
  archived: "Archived",
};
const visibilityLabels: Record<PostVisibility, string> = {
  public: "Public",
  members: "Members",
  paid: "Paid",
  private: "Private",
};

/** Shape first: a dotted ring (draft), a clock (scheduled), a filled disc with a check (published), a box (archived). */
function StatusMark({ status }: { status: PostStatus }) {
  const common = {
    width: 12,
    height: 12,
    viewBox: "0 0 12 12",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  if (status === "draft")
    return (
      <svg {...common}>
        <circle cx="6" cy="6" r="4.5" strokeDasharray="2 1.6" />
      </svg>
    );
  if (status === "scheduled")
    return (
      <svg {...common}>
        <circle cx="6" cy="6" r="4.5" />
        <path d="M6 3.75V6l1.5 1" />
      </svg>
    );
  if (status === "published")
    return (
      <svg {...common}>
        <circle cx="6" cy="6" r="5" fill="currentColor" stroke="none" />
        <path d="M3.9 6.1l1.4 1.4 2.8-3" className="stroke-success" />
      </svg>
    );
  return (
    <svg {...common}>
      <rect x="1.75" y="2.25" width="8.5" height="2.5" rx=".75" />
      <path d="M2.75 4.75v4a1 1 0 0 0 1 1h4.5a1 1 0 0 0 1-1v-4M5 6.75h2" />
    </svg>
  );
}

/**
 * Where a post stands: draft, scheduled (with when), published, archived,
 * plus who can read it. Shape and words carry the meaning, colour helps.
 */
export function PostStatusBadge({
  status,
  date,
  visibility,
  icon,
  label,
  locale: localeProp,
  className,
  ...props
}: PostStatusBadgeProps) {
  const { locale } = useLocale(localeProp);
  const timeZone = useHydrationSafeTimeZone();
  const when = date != null ? new Date(date) : null;
  const dateText =
    when && !Number.isNaN(when.valueOf())
      ? formatDateTime(when, locale, {
          dateStyle: "medium",
          timeStyle: status === "scheduled" ? "short" : undefined,
          timeZone,
        })
      : null;
  const text = label ?? labels[status];
  return (
    <span
      data-slot="post-status-badge"
      data-status={status}
      data-visibility={visibility}
      className={cn(
        "inline-flex max-w-full flex-wrap items-center gap-1.5",
        className
      )}
      {...props}
    >
      <Badge
        variant={
          status === "published"
            ? "success"
            : status === "draft"
            ? "outline"
            : "neutral"
        }
        startIcon={icon ?? <StatusMark status={status} />}
        className={cn(
          "[&_[data-slot=badge-icon]_svg]:size-3",
          status === "archived" && "bg-foreground/10 text-muted-foreground",
          status === "draft" && "border-foreground/25 text-muted-foreground",
          status === "scheduled" && "bg-foreground/10"
        )}
      >
        {text}
        {dateText ? (
          <span
            className="font-medium tabular-nums opacity-80"
            suppressHydrationWarning
          >
            {" · "}
            {dateText}
          </span>
        ) : null}
      </Badge>
      {visibility && visibility !== "public" ? (
        <Badge
          data-slot="post-status-badge-visibility"
          variant="outline"
          className="text-muted-foreground"
        >
          {visibilityLabels[visibility]}
        </Badge>
      ) : null}
    </span>
  );
}
