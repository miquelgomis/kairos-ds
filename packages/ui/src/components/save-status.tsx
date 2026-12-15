"use client";

import * as React from "react";
import {
  CloudCheck,
  CloudOff,
  GitCompareArrows,
  TriangleAlert,
} from "lucide-react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { Button } from "./button.tsx";
import { RelativeTime } from "./relative-time.tsx";

export type SaveStatusValue =
  | "saved"
  | "saving"
  | "unsaved"
  | "offline"
  | "error"
  | "conflict";

export interface SaveStatusProps
  extends Omit<React.ComponentProps<"div">, "children"> {
  status: SaveStatusValue;
  /** When the last save landed: "Saved · 2 min ago". */
  savedAt?: Date | number | string | null;
  /** Shown on "error": a Retry button. */
  onRetry?: () => void;
  /** Shown on "conflict": a Review button (open revision history or a diff). */
  onResolve?: () => void;
  /** Every string, for translation: the message per status, Retry and Review. Defaults in defaultSaveStatusLabels. */
  labels?: Partial<SaveStatusLabels>;
  /** Icon before the text, per status. Any source. */
  icons?: Partial<Record<SaveStatusValue, React.ReactNode>>;
  /** Speak changes to screen readers. Default true; "saving" is never spoken. */
  announceChanges?: boolean;
  locale?: string;
}

export interface SaveStatusLabels extends Record<SaveStatusValue, string> {
  retry: string;
  review: string;
}

export const defaultSaveStatusLabels: SaveStatusLabels = {
  saved: "Saved",
  saving: "Saving…",
  unsaved: "Unsaved changes",
  offline: "Offline, saved on this device",
  error: "Couldn’t save",
  conflict: "Edited somewhere else",
  retry: "Retry",
  review: "Review",
};

const ico = (
  Icon: React.ComponentType<{ "aria-hidden"?: boolean; strokeWidth?: number }>
) => <Icon aria-hidden strokeWidth={1.75} />;

/**
 * Where a draft stands: saved (and when), saving, unsaved, offline, failed
 * with a retry, or changed elsewhere. Quiet when all is well, clear when not.
 */
export function SaveStatus({
  status,
  savedAt,
  onRetry,
  onResolve,
  labels,
  icons,
  announceChanges = true,
  locale,
  className,
  ...props
}: SaveStatusProps) {
  const l = { ...defaultSaveStatusLabels, ...labels };
  const text = l[status];
  const previous = React.useRef(status);
  React.useEffect(() => {
    if (!announceChanges || previous.current === status) return;
    previous.current = status;
    if (status === "saving") return;
    announce(
      text,
      status === "error" || status === "conflict" ? "assertive" : "polite"
    );
  }, [status, text, announceChanges]);

  const icon =
    icons?.[status] ??
    (status === "saved" ? (
      ico(CloudCheck)
    ) : status === "offline" ? (
      ico(CloudOff)
    ) : status === "error" ? (
      ico(TriangleAlert)
    ) : status === "conflict" ? (
      ico(GitCompareArrows)
    ) : status === "unsaved" ? (
      <span
        aria-hidden="true"
        className="size-1.5 rounded-full bg-foreground/60"
      />
    ) : (
      <span
        aria-hidden="true"
        className="relative h-1 w-3 overflow-hidden rounded-full bg-foreground/15 after:absolute after:inset-y-0 after:left-0 after:w-1/2 after:rounded-full after:bg-foreground/70 after:animate-progress after:content-['']"
      />
    ));

  return (
    <div
      data-slot="save-status"
      data-status={status}
      aria-busy={status === "saving" || undefined}
      className={cn(
        "inline-flex min-h-8 max-w-full items-center gap-2 text-caption text-muted-foreground",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0",
        (status === "error" || status === "conflict") &&
          "font-semibold text-destructive",
        status === "offline" && "text-foreground",
        className
      )}
      {...props}
    >
      <span
        data-slot="save-status-icon"
        className="inline-flex shrink-0 items-center"
      >
        {icon}
      </span>
      <span data-slot="save-status-text" className="min-w-0 truncate">
        {text}
        {status === "saved" && savedAt ? (
          <>
            <span aria-hidden="true"> · </span>
            <RelativeTime date={savedAt} formatStyle="short" locale={locale} />
          </>
        ) : null}
      </span>
      {status === "offline" ? (
        <span
          aria-hidden="true"
          className="size-1.5 shrink-0 rounded-full bg-warning"
        />
      ) : null}
      {status === "error" && onRetry ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-7 px-2.5 text-caption text-foreground"
          onClick={onRetry}
        >
          {l.retry}
        </Button>
      ) : null}
      {status === "conflict" && onResolve ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-7 px-2.5 text-caption text-foreground"
          onClick={onResolve}
        >
          {l.review}
        </Button>
      ) : null}
    </div>
  );
}
