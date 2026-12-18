"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatBytes, formatDate, formatDateTime, formatRelativeTime, isValidDate } from "../lib/format.ts";
import { DownloadIcon, FileArchiveIcon } from "../lib/icons.tsx";
import { sanitizeUrl } from "../lib/url.ts";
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
  /** "Usually ready within 24 hours". Wins over labels.estimate. */
  estimate?: string;
  /** What the archive holds: "Profile, bookings, messages, reviews and payments". */
  contents?: string;
  /** Every string, for translation. Defaults in defaultDataExportRequestLabels. */
  labels?: Partial<DataExportRequestLabels>;
}

export interface DataExportRequestLabels {
  /** Badges of earlier exports. */
  status: Record<DataExport["status"], string>;
  estimate: string;
  requested: string;
  /** `size` arrives formatted in the locale, or undefined. */
  download: (size: string | undefined) => string;
  failedTitle: string;
  expiredTitle: string;
  idleTitle: string;
  /** What the zip holds; `contents` is the prop, or undefined. Followed by the estimate. */
  archive: (contents: string | undefined) => string;
  preparingTitle: string;
  /** `when` is relative ("3 minutes ago") or a date. */
  requestedAgo: (when: string) => string;
  readyTitle: string;
  /** `date` arrives formatted in the locale, or undefined without expiresAt. */
  downloadBefore: (date: string | undefined) => string;
  request: string;
  requestNew: string;
  earlier: string;
  /** Shown when onRequest throws without a message. */
  error: string;
}

export const defaultDataExportRequestLabels: DataExportRequestLabels = {
  status: { preparing: "Preparing", ready: "Ready", expired: "Expired", failed: "Failed" },
  estimate: "Usually ready within 24 hours. We'll email you.",
  requested: "Export requested. We'll email you when it's ready.",
  download: (size) => `Download${size ? ` (${size})` : ""}`,
  failedTitle: "The last export failed",
  expiredTitle: "Your last export expired",
  idleTitle: "Get a copy of your data",
  archive: (contents) => (contents ? `${contents}, as JSON and CSV files in one zip.` : "A zip with your data as JSON and CSV files."),
  preparingTitle: "Preparing your export",
  requestedAgo: (when) => `Requested ${when}.`,
  readyTitle: "Your export is ready",
  downloadBefore: (date) => (date ? `Download it before ${date}. After that, request a new one.` : "Download it below."),
  request: "Request export",
  requestNew: "Request a new export",
  earlier: "Earlier exports",
  error: "Something went wrong. Try again.",
};

/**
 * "Download your data": request an archive, see it being prepared, download
 * it before it expires, and look back at earlier requests.
 */
export function DataExportRequest({
  current,
  history = [],
  onRequest,
  onDownload,
  estimate: estimateProp,
  contents,
  labels: labelsProp,
  className,
  ...props
}: DataExportRequestProps) {
  const { locale } = useLocale();
  const l = { ...defaultDataExportRequestLabels, ...labelsProp, status: { ...defaultDataExportRequestLabels.status, ...labelsProp?.status } };
  const estimate = estimateProp ?? l.estimate;
  const timeZone = useHydrationSafeTimeZone();
  // "Requested 3 minutes ago" needs the clock: the date until hydration, so the server render reads none.
  const now = useHydratedNow();
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const status: DataExportStatus = current?.status ?? "idle";

  const request = async () => {
    setPending(true);
    setError(null);
    try {
      await onRequest?.();
      announce(l.requested);
    } catch (cause) {
      setError(cause instanceof Error && cause.message ? cause.message : l.error);
    } finally {
      setPending(false);
    }
  };

  const download = (item: DataExport) => {
    // A javascript: or data: href never becomes a link: the button asks onDownload instead.
    const href = sanitizeUrl(item.href);
    return href ? (
      <Button asChild variant="primary">
        <a href={href} download>
          <DownloadIcon />
          {l.download(item.size ? formatBytes(item.size, locale) : undefined)}
        </a>
      </Button>
    ) : (
      <Button type="button" onClick={() => onDownload?.(item.id)}>
        <DownloadIcon />
        {l.download(item.size ? formatBytes(item.size, locale) : undefined)}
      </Button>
    );
  };

  return (
    <div data-slot="data-export-request" data-status={status} className={cn("grid gap-4", className)} {...props}>
      <div className="grid gap-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-foreground/10 [&_svg]:size-5"><FileArchiveIcon /></span>
          <div className="grid min-w-0 flex-1 gap-0.5" aria-live="polite">
            {status === "idle" || status === "expired" || status === "failed" ? (
              <>
                <p className="text-label">{status === "failed" ? l.failedTitle : status === "expired" ? l.expiredTitle : l.idleTitle}</p>
                <p className="text-body-sm text-pretty text-muted-foreground">
                  {`${l.archive(contents)} `}
                  {estimate}
                </p>
              </>
            ) : status === "preparing" && current ? (
              <>
                <p className="text-label">{l.preparingTitle}</p>
                <p className="text-body-sm text-muted-foreground" suppressHydrationWarning>
                  {l.requestedAgo(now === null ? formatHydrationSafeDate(current.requestedAt, locale, timeZone) : formatRelativeTime(current.requestedAt, locale, { now }))} {estimate}
                </p>
                <div aria-hidden="true" className="relative mt-2 h-1 w-full max-w-xs overflow-hidden rounded-full bg-foreground/15">
                  <span className="absolute inset-y-0 left-0 w-1/3 animate-progress rounded-full bg-foreground" />
                </div>
              </>
            ) : current ? (
              <>
                <p className="text-label">{l.readyTitle}</p>
                <p className="text-body-sm text-muted-foreground">
                  {l.downloadBefore(current.expiresAt ? formatDateTime(current.expiresAt, locale, { timeZone }) : undefined)}
                </p>
              </>
            ) : null}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {status === "ready" && current ? download(current) : null}
          {status !== "preparing" && status !== "ready" && onRequest ? (
            <Button type="button" variant={status === "idle" ? "primary" : "secondary"} pending={pending} onClick={() => void request()}>
              {status === "idle" ? l.request : l.requestNew}
            </Button>
          ) : null}
        </div>
        {error ? (
          <p role="alert" data-slot="data-export-error" className="text-body-sm text-destructive">
            {error}
          </p>
        ) : null}
      </div>
      {history.length ? (
        <div className="grid gap-2">
          <h3 className="text-label">{l.earlier}</h3>
          <ul className="divide-y divide-border rounded-2xl border border-border">
            {history.map((item) => (
              <li key={item.id} data-slot="data-export-item" data-status={item.status} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-body-sm">
                <time dateTime={isValidDate(item.requestedAt) ? item.requestedAt.toISOString() : undefined} className="min-w-0 flex-1">
                  {formatDate(item.requestedAt, locale, { dateStyle: "medium", timeZone })}
                </time>
                {item.size ? <span className="font-mono text-caption text-muted-foreground tabular-nums">{formatBytes(item.size, locale)}</span> : null}
                <Badge variant={item.status === "failed" ? "danger" : item.status === "ready" ? "success" : "outline"}>{l.status[item.status]}</Badge>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
