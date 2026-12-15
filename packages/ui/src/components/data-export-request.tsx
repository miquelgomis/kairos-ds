"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatBytes, formatDate, formatDateTime, formatRelativeTime } from "../lib/format.ts";
import { DownloadIcon, FileArchiveIcon } from "../lib/icons.tsx";
import { Badge } from "./badge.tsx";
import { Button } from "./button.tsx";
import { useLocale } from "./locale-provider.tsx";
import { formatHydrationSafeDate, useHydratedNow, useHydrationSafeTimeZone } from "./relative-time.tsx";

export type DataExportStatus = "idle" | "preparing" | "ready" | "expired" | "failed";

export interface DataExport {
  id: string;
  requestedAt: Date;
  status: Exclude<DataExportStatus, "idle">;
  /** Bytes. */
  size?: number;
  expiresAt?: Date;
  href?: string;
}

export interface DataExportRequestProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** The latest export, or null when none was requested. */
  current?: DataExport | null;
  /** Earlier exports, newest first. */
  history?: readonly DataExport[];
  onRequest?: () => void | Promise<void>;
  /** Download handler when there's no href. */
  onDownload?: (id: string) => void;
  /** "Usually ready within 24 hours". */
  estimate?: string;
  /** What the archive holds: "Profile, bookings, messages, reviews and payments". */
  contents?: string;
}

const statusLabel: Record<DataExport["status"], string> = { preparing: "Preparing", ready: "Ready", expired: "Expired", failed: "Failed" };

/**
 * "Download your data": request an archive, see it being prepared, download
 * it before it expires, and look back at earlier requests.
 */
export function DataExportRequest({
  current,
  history = [],
  onRequest,
  onDownload,
  estimate = "Usually ready within 24 hours. We'll email you.",
  contents,
  className,
  ...props
}: DataExportRequestProps) {
  const { locale } = useLocale();
  const timeZone = useHydrationSafeTimeZone();
  // "Requested 3 minutes ago" needs the clock: the date until hydration, so the server render reads none.
  const now = useHydratedNow();
  const [pending, setPending] = React.useState(false);
  const status: DataExportStatus = current?.status ?? "idle";

  const request = async () => {
    setPending(true);
    try {
      await onRequest?.();
      announce("Export requested. We'll email you when it's ready.");
    } finally {
      setPending(false);
    }
  };

  const download = (item: DataExport) =>
    item.href ? (
      <Button asChild variant="primary">
        <a href={item.href} download>
          <DownloadIcon />
          Download{item.size ? ` (${formatBytes(item.size, locale)})` : ""}
        </a>
      </Button>
    ) : (
      <Button type="button" onClick={() => onDownload?.(item.id)}>
        <DownloadIcon />
        Download{item.size ? ` (${formatBytes(item.size, locale)})` : ""}
      </Button>
    );

  return (
    <div data-slot="data-export-request" data-status={status} className={cn("grid gap-4", className)} {...props}>
      <div className="grid gap-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-foreground/10 [&_svg]:size-5"><FileArchiveIcon /></span>
          <div className="grid min-w-0 flex-1 gap-0.5" aria-live="polite">
            {status === "idle" || status === "expired" || status === "failed" ? (
              <>
                <p className="text-label">{status === "failed" ? "The last export failed" : status === "expired" ? "Your last export expired" : "Get a copy of your data"}</p>
                <p className="text-body-sm text-pretty text-muted-foreground">
                  {contents ? `${contents}, as JSON and CSV files in one zip. ` : "A zip with your data as JSON and CSV files. "}
                  {estimate}
                </p>
              </>
            ) : status === "preparing" && current ? (
              <>
                <p className="text-label">Preparing your export</p>
                <p className="text-body-sm text-muted-foreground" suppressHydrationWarning>
                  Requested {now === null ? formatHydrationSafeDate(current.requestedAt, locale, timeZone) : formatRelativeTime(current.requestedAt, locale, { now })}. {estimate}
                </p>
                <div aria-hidden="true" className="relative mt-2 h-1 w-full max-w-xs overflow-hidden rounded-full bg-foreground/15">
                  <span className="absolute inset-y-0 left-0 w-1/3 animate-progress rounded-full bg-foreground" />
                </div>
              </>
            ) : current ? (
              <>
                <p className="text-label">Your export is ready</p>
                <p className="text-body-sm text-muted-foreground">
                  {current.expiresAt ? `Download it before ${formatDateTime(current.expiresAt, locale, { timeZone })}. After that, request a new one.` : "Download it below."}
                </p>
              </>
            ) : null}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {status === "ready" && current ? download(current) : null}
          {status !== "preparing" && status !== "ready" && onRequest ? (
            <Button type="button" variant={status === "idle" ? "primary" : "secondary"} pending={pending} onClick={() => void request()}>
              {status === "idle" ? "Request export" : "Request a new export"}
            </Button>
          ) : null}
        </div>
      </div>
      {history.length ? (
        <div className="grid gap-2">
          <h3 className="text-label">Earlier exports</h3>
          <ul className="divide-y divide-border rounded-2xl border border-border">
            {history.map((item) => (
              <li key={item.id} data-slot="data-export-item" data-status={item.status} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-body-sm">
                <time dateTime={item.requestedAt.toISOString()} className="min-w-0 flex-1">
                  {formatDate(item.requestedAt, locale, { dateStyle: "medium", timeZone })}
                </time>
                {item.size ? <span className="font-mono text-caption text-muted-foreground tabular-nums">{formatBytes(item.size, locale)}</span> : null}
                <Badge variant={item.status === "failed" ? "danger" : item.status === "ready" ? "success" : "outline"}>{statusLabel[item.status]}</Badge>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
