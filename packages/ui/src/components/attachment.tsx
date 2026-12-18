"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { CloseIcon } from "../lib/icons.tsx";
import { formatPercent } from "../lib/format.ts";
import { sanitizeImageSrc } from "../lib/url.ts";
import { useLocale } from "./locale-provider.tsx";

/** "820 B", "14 KB", "2.4 MB". */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "";
  if (bytes < 1000) return `${bytes} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let value = bytes / 1000;
  let unit = 0;
  while (value >= 1000 && unit < units.length - 1) {
    value /= 1000;
    unit++;
  }
  return `${value < 10 ? value.toFixed(1) : Math.round(value)} ${units[unit]}`;
}

/** "PDF" from "report.pdf" or "application/pdf". */
function extensionOf(name: string, type?: string) {
  const ext = /\.([a-z0-9]{1,5})$/i.exec(name)?.[1];
  if (ext) return ext.toUpperCase();
  const sub = type?.split("/")[1];
  return sub ? sub.slice(0, 4).toUpperCase() : "FILE";
}

export type AttachmentStatus = "uploading" | "ready" | "error";

export interface AttachmentLabels {
  /** Name of the Attachments list. Its aria-label prop wins. */
  list: string;
  uploaded: (name: string) => string;
  failed: (name: string, error?: string) => string;
  removed: (name: string) => string;
  uploading: string;
  /** percent comes formatted in the locale. */
  uploadingPercent: (percent: string) => string;
  uploadFailed: string;
  /** File size in the meta line. Default formatBytes ("2.4 MB"). */
  size: (bytes: number) => string;
  retry: string;
  retryName: (name: string) => string;
  remove: (name: string) => string;
  progress: (name: string) => string;
}

export const defaultAttachmentLabels: AttachmentLabels = {
  list: "Attachments",
  uploaded: (name) => `${name} uploaded`,
  failed: (name, error) => `${name} could not be attached${error ? `: ${error}` : ""}`,
  removed: (name) => `${name} removed`,
  uploading: "Uploading",
  uploadingPercent: (percent) => `Uploading ${percent}`,
  uploadFailed: "Upload failed",
  size: formatBytes,
  retry: "Retry",
  retryName: (name) => `Retry ${name}`,
  remove: (name) => `Remove ${name}`,
  progress: (name) => `Uploading ${name}`,
};

/** A list of attachments: under a prompt before sending, or inside a sent message. */
export function Attachments({ className, labels, ...props }: React.ComponentProps<"ul"> & { labels?: Partial<Pick<AttachmentLabels, "list">> }) {
  return (
    <ul
      data-slot="attachments"
      tabIndex={-1}
      aria-label={props["aria-label"] ?? labels?.list ?? defaultAttachmentLabels.list}
      className={cn("flex flex-wrap gap-2 outline-none", className)}
      {...props}
    />
  );
}

const attachmentVariants = cva(
  "group/attachment relative isolate overflow-hidden rounded-xl border bg-card text-card-foreground animate-snap-in",
  {
    variants: {
      variant: {
        /** A compact chip: icon or thumbnail, name, meta. */
        chip: "flex h-12 max-w-72 items-center gap-2.5 pr-2 pl-1.5",
        /** A larger tile with the image itself, for images shown in a message. */
        tile: "grid w-40 grid-rows-[auto_auto]",
      },
    },
    defaultVariants: { variant: "chip" },
  },
);

export interface AttachmentProps extends Omit<React.ComponentProps<"li">, "children">, VariantProps<typeof attachmentVariants> {
  name: string;
  /** Size in bytes. */
  size?: number;
  /** MIME type. Images get a thumbnail when `previewUrl` is set. */
  type?: string;
  /** Object URL or remote URL for an image preview. */
  previewUrl?: string;
  status?: AttachmentStatus;
  /** Upload progress, 0–1. Omit for an upload of unknown length. */
  progress?: number;
  /** Why it failed, shown and spoken. */
  error?: string;
  /** Shows a remove button. */
  onRemove?: () => void;
  /** Called by the retry control when the upload failed. */
  onRetry?: () => void;
  /** Extra controls before remove, e.g. an alt-text editor. */
  actions?: React.ReactNode;
  /**
   * Replaces the file-type tile for non-image files. Any icon source: an SVG
   * (lucide, heroicons…), an icon font span marked `data-icon`, or an `<img>`.
   */
  icon?: React.ReactNode;
  /** Every string, for translation. Defaults in defaultAttachmentLabels. */
  labels?: Partial<AttachmentLabels>;
}

/**
 * One file or image attached to a prompt or a message. Upload progress is
 * shown as a percentage and a thin bar, never a spinner; failures say
 * why. Removing an attachment hands focus to its neighbour, so keyboard
 * users never fall back to the top of the page.
 */
export function Attachment({
  name,
  size,
  type,
  previewUrl,
  status = "ready",
  progress,
  error,
  onRemove,
  onRetry,
  actions,
  icon,
  variant = "chip",
  labels,
  className,
  ...props
}: AttachmentProps) {
  const { locale } = useLocale();
  const t = { ...defaultAttachmentLabels, ...labels };
  // Read by the announcing effect, which only re-runs when the status changes.
  const wording = React.useRef(t);
  React.useLayoutEffect(() => {
    wording.current = t;
  });
  const ref = React.useRef<HTMLLIElement>(null);
  // A javascript: or data:text/html preview is never put in an img: the file tile shows instead.
  const safePreview = sanitizeImageSrc(previewUrl);
  const isImage = !!safePreview && (!type || type.startsWith("image/"));
  // NaN or Infinity is an unknown progress, not "NaN%".
  const pct = progress === undefined || !Number.isFinite(progress) ? undefined : Math.round(Math.min(1, Math.max(0, progress)) * 100);
  const previous = React.useRef(status);
  React.useEffect(() => {
    if (previous.current === "uploading" && status === "ready") announce(wording.current.uploaded(name));
    if (previous.current !== "error" && status === "error") announce(wording.current.failed(name, error));
    previous.current = status;
  }, [status, name, error]);

  const meta =
    status === "uploading"
      ? pct === undefined
        ? t.uploading
        : t.uploadingPercent(formatPercent(pct / 100, locale, { maximumFractionDigits: 0 }))
      : status === "error"
        ? error ?? t.uploadFailed
        : [extensionOf(name, type), size !== undefined ? t.size(size) : null].filter(Boolean).join(" · ");

  const remove = () => {
    const item = ref.current;
    const list = item?.closest('[data-slot="attachments"]') as HTMLElement | null;
    const neighbour = (item?.nextElementSibling ?? item?.previousElementSibling)?.querySelector<HTMLElement>(
      '[data-slot="attachment-remove"]',
    );
    const field = item?.closest("form")?.querySelector<HTMLElement>("textarea, input:not([type=file])");
    onRemove?.();
    announce(t.removed(name));
    // Next file, else the list, else the composer's field: never the top of the page.
    requestAnimationFrame(() => {
      const target = [neighbour, list, field].find((el) => el?.isConnected);
      target?.focus();
    });
  };

  const preview = isImage ? (
    <img
      data-slot="attachment-preview"
      src={safePreview ?? undefined}
      alt=""
      className={cn(
        "object-cover",
        variant === "chip" ? "size-9 shrink-0 rounded-lg" : "aspect-4/3 w-full",
        status === "uploading" && "opacity-60",
      )}
    />
  ) : (
    <span
      data-slot="attachment-preview"
      aria-hidden="true"
      className={cn(
        "grid shrink-0 place-content-center bg-foreground/10 text-[0.625rem] leading-none font-semibold text-muted-foreground",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4 [&_img]:size-4",
        variant === "chip" ? "size-9 rounded-lg" : "aspect-4/3 w-full text-caption [&_svg:not([class*='size-'])]:size-6",
      )}
    >
      {icon ?? extensionOf(name, type)}
    </span>
  );

  return (
    <li
      ref={ref}
      data-slot="attachment"
      data-status={status}
      data-variant={variant}
      className={cn(
        attachmentVariants({ variant }),
        status === "error" ? "border-destructive/60" : "border-border",
        className,
      )}
      {...props}
    >
      {preview}
      <span className={cn("grid min-w-0 flex-1", variant === "tile" && "px-2.5 py-2 pr-8")}>
        <span data-slot="attachment-name" className="truncate text-body-sm font-medium text-foreground" title={name}>
          {name}
        </span>
        <span
          data-slot="attachment-meta"
          className={cn("truncate text-caption tabular-nums", status === "error" ? "text-destructive" : "text-muted-foreground")}
        >
          {meta}
        </span>
      </span>
      {status === "error" && onRetry ? (
        <button
          type="button"
          data-slot="attachment-retry"
          onClick={() => {
            onRetry();
            // Retry leaves with the error; keep focus on this file.
            requestAnimationFrame(() => ref.current?.querySelector<HTMLElement>('[data-slot="attachment-remove"]')?.focus());
          }}
          aria-label={t.retryName(name)}
          className="inline-flex h-7 shrink-0 items-center rounded-full px-2.5 text-label text-foreground pressable hover:bg-accent hover:text-accent-foreground focus-ring"
        >
          {t.retry}
        </button>
      ) : null}
      {actions}
      {onRemove ? (
        <button
          type="button"
          data-slot="attachment-remove"
          onClick={remove}
          aria-label={t.remove(name)}
          className={cn(
            "grid size-7 shrink-0 place-content-center rounded-full text-muted-foreground pressable hover:bg-accent hover:text-foreground focus-ring",
            variant === "tile" && "absolute right-1 bottom-1.5",
          )}
        >
          <CloseIcon className="size-3.5" aria-hidden="true" />
        </button>
      ) : null}
      {status === "uploading" ? (
        <span
          data-slot="attachment-progress"
          role="progressbar"
          aria-label={t.progress(name)}

          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          className="absolute inset-x-0 bottom-0 h-1 overflow-hidden bg-foreground/15"
        >
          {pct === undefined ? (
            <span className="block h-full w-1/3 bg-ai animate-progress" />
          ) : (
            <span
              className="block h-full origin-left bg-ai transition-[scale] motion-layout rtl:origin-right"
              style={{ scale: `${pct / 100} 1` }}
            />
          )}
        </span>
      ) : null}
    </li>
  );
}
