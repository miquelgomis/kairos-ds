"use client";

import * as React from "react";
import { logicalKey } from "../lib/direction.ts";
import {
  DownloadIcon as LucideDownload,
  ExternalLinkIcon as LucideExternal,
  FileArchiveIcon,
  FileCodeIcon,
  FileIcon,
  FileImageIcon,
  FileMusicIcon,
  FilePlayIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  PresentationIcon,
} from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon, PauseIcon, PlayIcon } from "../lib/icons.tsx";
import { formatBytes } from "./attachment.tsx";
import { formatNumber } from "../lib/format.ts";
import { sanitizeImageSrc, sanitizeUrl } from "../lib/url.ts";
import { useLocale } from "./locale-provider.tsx";

/* -------------------------------------------------------------------------- */
/* Types and helpers                                                          */
/* -------------------------------------------------------------------------- */

export type MessageAttachmentStatus = "sent" | "sending" | "failed";

/** A file inside a sent (or sending) message, from a person or from an agent. */
export interface MessageAttachmentItem {
  id?: string;
  name: string;
  /** Where to open or download it. Object URLs from the composer work. */
  url: string;
  /** MIME type; the extension is used when it is missing. */
  type?: string;
  /** Bytes. */
  size?: number;
  /** Description of an image or video. Falls back to the file name. */
  alt?: string;
  /** A smaller image for the grid, or a poster frame for a video. */
  thumbnailUrl?: string;
  /** Seconds, for audio and video. */
  duration?: number;
  status?: MessageAttachmentStatus;
  /** 0–1 while sending. */
  progress?: number;
  /** Why it failed to send. */
  error?: string;
  /**
   * Replaces the file-kind glyph on file cards. Any icon source: an SVG
   * (lucide, heroicons…), an icon font span marked `data-icon`, or an `<img>`.
   */
  icon?: React.ReactNode;
}

export type FileKind = "image" | "video" | "audio" | "pdf" | "doc" | "sheet" | "slides" | "code" | "archive" | "text" | "file";

const extensionKinds: Record<string, FileKind> = {
  pdf: "pdf",
  doc: "doc", docx: "doc", odt: "doc", rtf: "doc", pages: "doc",
  xls: "sheet", xlsx: "sheet", csv: "sheet", tsv: "sheet", ods: "sheet", numbers: "sheet",
  ppt: "slides", pptx: "slides", key: "slides", odp: "slides",
  zip: "archive", gz: "archive", tgz: "archive", rar: "archive", "7z": "archive", tar: "archive",
  js: "code", jsx: "code", ts: "code", tsx: "code", py: "code", rb: "code", go: "code", rs: "code", java: "code", json: "code",
  yml: "code", yaml: "code", sh: "code", css: "code", html: "code", sql: "code", swift: "code", kt: "code", c: "code", cpp: "code",
  txt: "text", md: "text", log: "text",
  png: "image", jpg: "image", jpeg: "image", gif: "image", webp: "image", avif: "image", svg: "image", heic: "image",
  mp4: "video", mov: "video", webm: "video", m4v: "video",
  mp3: "audio", wav: "audio", m4a: "audio", ogg: "audio", oga: "audio", flac: "audio", aac: "audio",
};

const extensionOf = (name: string) => /\.([a-z0-9]{1,8})$/i.exec(name)?.[1]?.toLowerCase() ?? "";

/** What kind of file this is, from its MIME type or extension. */
export function fileKind(name: string, type?: string): FileKind {
  const t = type?.toLowerCase() ?? "";
  if (t.startsWith("image/")) return "image";
  if (t.startsWith("video/")) return "video";
  if (t.startsWith("audio/")) return "audio";
  if (t === "application/pdf") return "pdf";
  return extensionKinds[extensionOf(name)] ?? (t.startsWith("text/") ? "text" : "file");
}

const kindIcon: Record<FileKind, React.ComponentType<{ className?: string; "aria-hidden"?: boolean; strokeWidth?: number }>> = {
  image: FileImageIcon,
  video: FilePlayIcon,
  audio: FileMusicIcon,
  pdf: FileTextIcon,
  doc: FileTextIcon,
  sheet: FileSpreadsheetIcon,
  slides: PresentationIcon,
  code: FileCodeIcon,
  archive: FileArchiveIcon,
  text: FileTextIcon,
  file: FileIcon,
};

/** "0:48", "12:05". */
export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

type Fmt = (n: number) => string;

const spokenClock = (seconds: number, f: Fmt) => {
  const s = Math.max(0, Math.round(seconds));
  const m = Math.floor(s / 60);
  return [m ? `${f(m)} minute${m === 1 ? "" : "s"}` : "", `${f(s % 60)} second${s % 60 === 1 ? "" : "s"}`].filter(Boolean).join(" ");
};

/** Every string of the attachment parts. Functions that show numbers take `fmt`, which formats a number in the locale. */
export interface MessageAttachmentsLabels {
  /** Name of a grid of several images. */
  images: (count: number, fmt: Fmt) => string;
  openGallery: (more: number, fmt: Fmt) => string;
  /** A tile's name: "Open {name}, 2 of 4" (count is 1 for a single image). */
  open: (name: string, position: number, count: number, fmt: Fmt) => string;
  /** Spoken position in the lightbox. */
  position: (position: number, count: number, fmt: Fmt) => string;
  sendingFile: (name: string) => string;
  /** File-card status while sending; percent is undefined while unknown. */
  sending: (percent: number | undefined, fmt: Fmt) => string;
  notSent: string;
  retrySending: (name: string) => string;
  retry: string;
  download: (name: string) => string;
  openInNewTab: (name: string) => string;
  close: string;
  previous: string;
  next: string;
  /** Title of an audio file named voice…, recording… or audio… without alt. */
  voiceMessage: string;
  play: (title: string) => string;
  pause: (title: string) => string;
  seek: (title: string) => string;
  /** Spoken value of the seek slider; times in seconds. */
  seekValue: (time: number, duration: number, fmt: Fmt) => string;
}

export const defaultMessageAttachmentsLabels: MessageAttachmentsLabels = {
  images: (n, f) => `${f(n)} images`,
  openGallery: (more, f) => `Open gallery, ${f(more)} more`,
  open: (name, i, n, f) => `Open ${name}${n > 1 ? `, ${f(i)} of ${f(n)}` : ""}`,
  position: (i, n, f) => `${f(i)} of ${f(n)}`,
  sendingFile: (name) => `Sending ${name}`,
  sending: (pct, f) => `Sending${pct !== undefined ? ` ${f(pct)}%` : ""}`,
  notSent: "Not sent",
  retrySending: (name) => `Retry sending ${name}`,
  retry: "Retry",
  download: (name) => `Download ${name}`,
  openInNewTab: (name) => `Open ${name} (opens in a new tab)`,
  close: "Close",
  previous: "Previous",
  next: "Next",
  voiceMessage: "Voice message",
  play: (title) => `Play ${title}`,
  pause: (title) => `Pause ${title}`,
  seek: (title) => `Seek ${title}`,
  seekValue: (time, duration, f) => `${spokenClock(time, f)} of ${spokenClock(duration, f)}`,
};

const MessageAttachmentsLabelsContext = React.createContext<MessageAttachmentsLabels>(defaultMessageAttachmentsLabels);

/** The labels from MessageAttachments (or the defaults), with a part's own on top, and the locale number formatter. */
function useAttachmentLabels(own?: Partial<MessageAttachmentsLabels>) {
  const inherited = React.useContext(MessageAttachmentsLabelsContext);
  const { locale } = useLocale();
  const t = own ? { ...inherited, ...own } : inherited;
  return { t, fmt: (n: number) => formatNumber(n, locale) };
}

const labelOf = (item: MessageAttachmentItem) => item.alt || item.name;

/** A file URL safe to open or download: http(s), relative, or the composer's blob: object URL; null for javascript:, data: and the like. */
const safeFileUrl = (url: string | undefined) => (url && /^blob:/i.test(url.trim()) ? url.trim() : sanitizeUrl(url));

function metaLine(item: MessageAttachmentItem) {
  const ext = extensionOf(item.name).toUpperCase() || (item.type?.split("/")[1] ?? "").toUpperCase();
  return [ext || null, item.size !== undefined ? formatBytes(item.size) : null].filter(Boolean).join(" · ");
}

/* -------------------------------------------------------------------------- */
/* MessageAttachments                                                         */
/* -------------------------------------------------------------------------- */

export interface MessageAttachmentsProps extends Omit<React.ComponentProps<"div">, "children"> {
  items: readonly MessageAttachmentItem[];
  /** Retry a file that failed to send. */
  onRetry?: (item: MessageAttachmentItem, index: number) => void;
  /** Every string of the parts, for translation. Defaults in defaultMessageAttachmentsLabels. */
  labels?: Partial<MessageAttachmentsLabels>;
}

/**
 * Everything attached to one message, laid out by kind: images and videos
 * in a grid that opens a lightbox, voice notes as players, other files as
 * cards with open and download. The same parts serve people and agents.
 */
export function MessageAttachments({ items, onRetry, labels: labelsProp, className, ...props }: MessageAttachmentsProps) {
  const inherited = React.useContext(MessageAttachmentsLabelsContext);
  const labels = React.useMemo(() => ({ ...inherited, ...labelsProp }), [inherited, labelsProp]);
  const indexed = items.map((item, index) => ({ item, index, kind: fileKind(item.name, item.type) }));
  const media = indexed.filter((x) => x.kind === "image" || x.kind === "video");
  const audio = indexed.filter((x) => x.kind === "audio");
  const files = indexed.filter((x) => x.kind !== "image" && x.kind !== "video" && x.kind !== "audio");
  return (
    <MessageAttachmentsLabelsContext value={labels}>
    <div data-slot="message-attachments" className={cn("grid w-full max-w-md gap-2 group-data-[from=user]/message:justify-items-end", className)} {...props}>
      {media.length ? (
        <MessageImageGrid
          items={media.map((m) => m.item)}
          onRetry={onRetry ? (item, i) => onRetry(item, media[i]!.index) : undefined}
        />
      ) : null}
      {audio.map(({ item, index }) => (
        <MessageAudio key={item.id ?? index} item={item} onRetry={onRetry ? () => onRetry(item, index) : undefined} />
      ))}
      {files.map(({ item, index }) => (
        <MessageFile key={item.id ?? index} item={item} onRetry={onRetry ? () => onRetry(item, index) : undefined} />
      ))}
    </div>
    </MessageAttachmentsLabelsContext>
  );
}

/* -------------------------------------------------------------------------- */
/* Image grid                                                                 */
/* -------------------------------------------------------------------------- */

export interface MessageImageGridProps extends Omit<React.ComponentProps<"div">, "children"> {
  items: readonly MessageAttachmentItem[];
  onRetry?: (item: MessageAttachmentItem, index: number) => void;
  /** Defaults to MessageAttachments' labels. */
  labels?: Partial<MessageAttachmentsLabels>;
}

/**
 * Images and videos sized by count: one large; two side by side; three as
 * a mosaic; four in a square; five or more as a square whose last tile
 * says how many remain. Every tile opens the lightbox at that item.
 */
export function MessageImageGrid({ items, onRetry, labels, className, ...props }: MessageImageGridProps) {
  const { t, fmt } = useAttachmentLabels(labels);
  const [open, setOpen] = React.useState<number | null>(null);
  const count = items.length;
  const shown = count > 4 ? items.slice(0, 4) : items;
  const more = count > 4 ? count - 3 : 0;
  const layout = count === 1 ? "single" : count === 2 ? "pair" : count === 3 ? "mosaic" : "square";
  return (
    <>
      <div
        data-slot="message-image-grid"
        data-layout={layout}
        data-count={count}
        role="group"
        aria-label={count === 1 ? undefined : t.images(count, fmt)}
        className={cn(
          "overflow-hidden rounded-xl",
          layout === "single" ? "w-full max-w-sm" : "grid w-full max-w-sm grid-cols-2 gap-1",
          layout === "mosaic" && "grid-rows-2",
          className,
        )}
        {...props}
      >
        {shown.map((item, i) => {
          const isMore = more > 0 && i === 3;
          return (
            <MediaTile
              key={item.id ?? i}
              item={item}
              layout={layout}
              className={cn(layout === "mosaic" && i === 0 && "row-span-2")}
              label={isMore ? t.openGallery(more, fmt) : t.open(labelOf(item), i + 1, count, fmt)}
              overlay={isMore ? `+${fmt(more)}` : undefined}
              onOpen={() => setOpen(i)}
              onRetry={onRetry ? () => onRetry(item, i) : undefined}
            />
          );
        })}
      </div>
      <AttachmentLightbox items={items} index={open} onIndexChange={setOpen} labels={labels} />
    </>
  );
}

interface MediaTileProps {
  item: MessageAttachmentItem;
  layout: "single" | "pair" | "mosaic" | "square";
  label: string;
  overlay?: string;
  className?: string;
  onOpen: () => void;
  onRetry?: () => void;
}

function MediaTile({ item, layout, label, overlay, className, onOpen, onRetry }: MediaTileProps) {
  const video = fileKind(item.name, item.type) === "video";
  const status = item.status ?? "sent";
  const src = sanitizeImageSrc(item.thumbnailUrl ?? item.url) ?? undefined;
  const videoSrc = safeFileUrl(item.url);
  return (
    <div
      data-slot="message-media"
      data-status={status}
      data-kind={video ? "video" : "image"}
      className={cn("relative overflow-hidden bg-foreground/10", layout !== "single" && "aspect-square", layout === "mosaic" && "aspect-auto", className)}
    >
      <button
        type="button"
        aria-label={label}
        onClick={onOpen}
        // inset ring: tiles sit flush inside a clipped grid, an outer ring would be cut off
        className={cn("group/tile block focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring", layout !== "single" && "size-full")}
      >
        {video && !item.thumbnailUrl ? (
          <video src={videoSrc ? `${videoSrc}#t=0.1` : undefined} preload="metadata" muted playsInline aria-hidden="true" className={cn("object-cover", layout === "single" ? "max-h-80 w-full" : "size-full")} />
        ) : (
          <img
            src={src}
            alt=""
            loading="lazy"
            className={cn(
              "transition-[scale] motion-hover group-hover/tile:scale-[1.02]",
              layout === "single" ? "h-auto max-h-80 w-full object-cover" : "size-full object-cover",
              status !== "sent" && "opacity-60",
            )}
          />
        )}
        {video ? (
          <span aria-hidden="true" className="absolute inset-0 grid place-content-center">
            <span className="grid size-11 place-content-center rounded-full bg-popover text-popover-foreground shadow-sm transition-[scale] motion-hover group-hover/tile:scale-105">
              <PlayIcon className="size-4 translate-x-px" />
            </span>
          </span>
        ) : null}
        {video && item.duration !== undefined && Number.isFinite(item.duration) && item.duration >= 0 ? (
          <span aria-hidden="true" className="absolute right-1.5 bottom-1.5 rounded-full bg-popover px-2 font-mono text-caption leading-5 text-popover-foreground tabular-nums">
            {formatClock(item.duration)}
          </span>
        ) : null}
        {overlay ? (
          <span aria-hidden="true" className="absolute inset-0 grid place-content-center bg-background/75 font-display text-heading-2 text-foreground tabular-nums">
            {overlay}
          </span>
        ) : null}
      </button>
      {status === "sending" ? <SendProgress name={item.name} progress={item.progress} /> : null}
      {status === "failed" ? <FailedBadge item={item} onRetry={onRetry} floating /> : null}
    </div>
  );
}

function SendProgress({ name, progress }: { name: string; progress?: number }) {
  const { t } = useAttachmentLabels();
  const pct = progress === undefined ? undefined : Math.round(Math.min(1, Math.max(0, progress)) * 100);
  return (
    <span
      role="progressbar"
      aria-label={t.sendingFile(name)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className="absolute inset-x-0 bottom-0 h-1 overflow-hidden bg-foreground/15"
    >
      {pct === undefined ? (
        <span className="block h-full w-1/3 bg-ai animate-progress" />
      ) : (
        <span className="block h-full origin-left bg-ai transition-[scale] motion-layout rtl:origin-right" style={{ scale: `${pct / 100} 1` }} />
      )}
    </span>
  );
}

function FailedBadge({ item, onRetry, floating }: { item: MessageAttachmentItem; onRetry?: () => void; floating?: boolean }) {
  const { t } = useAttachmentLabels();
  return (
    <span
      data-slot="message-attachment-failed"
      className={cn(
        "inline-flex items-center gap-2 text-body-sm text-destructive",
        floating && "absolute inset-x-1.5 bottom-1.5 justify-between rounded-lg bg-popover py-1 pr-1 pl-2.5 shadow-sm",
      )}
    >
      <span className="truncate">{item.error ?? t.notSent}</span>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          aria-label={t.retrySending(item.name)}
          className="inline-flex h-7 shrink-0 items-center rounded-full px-2.5 text-label text-foreground pressable hover:bg-accent hover:text-accent-foreground focus-ring"
        >
          {t.retry}
        </button>
      ) : null}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Lightbox                                                                   */
/* -------------------------------------------------------------------------- */

export interface AttachmentLightboxProps {
  items: readonly MessageAttachmentItem[];
  /** Index shown; null closes it. */
  index: number | null;
  onIndexChange: (index: number | null) => void;
  /** Defaults to MessageAttachments' labels. */
  labels?: Partial<MessageAttachmentsLabels>;
}

/** Full-size images and videos from a message. Arrow keys move, Escape closes and returns focus to the tile. */
export function AttachmentLightbox({ items, index, onIndexChange, labels }: AttachmentLightboxProps) {
  const { t, fmt } = useAttachmentLabels(labels);
  const item = index === null ? undefined : items[index];
  const downloadHref = item ? safeFileUrl(item.url) : null;
  const count = items.length;
  // Opened programmatically, so remember where focus was to return it on close.
  const returnTo = React.useRef<HTMLElement | null>(null);
  const isOpen = item !== undefined;
  React.useLayoutEffect(() => {
    if (isOpen && !returnTo.current && typeof document !== "undefined") returnTo.current = document.activeElement as HTMLElement | null;
  }, [isOpen]);
  const go = (next: number) => onIndexChange((next + count) % count);
  return (
    <DialogPrimitive.Root open={item !== undefined} onOpenChange={(o) => !o && onIndexChange(null)}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-overlay bg-background/90 data-[state=open]:animate-scrim-in data-[state=closed]:animate-scrim-out" />
        <DialogPrimitive.Content
          data-slot="attachment-lightbox"
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            const target = returnTo.current;
            returnTo.current = null;
            if (target?.isConnected) {
              event.preventDefault();
              target.focus();
            }
          }}
          onKeyDown={(event) => {
            if (count < 2) return;
            const key = logicalKey(event);
            if (key === "ArrowRight") go((index ?? 0) + 1);
            else if (key === "ArrowLeft") go((index ?? 0) - 1);
            else return;
            event.preventDefault();
          }}
          className="fixed inset-0 z-modal m-auto grid h-fit max-h-dvh w-[calc(100%-2rem)] max-w-5xl gap-3 outline-none data-[state=open]:animate-enter-overlay data-[state=closed]:animate-exit-overlay"
        >
          {item ? (
            <>
              <div className="flex items-center gap-3">
                <DialogPrimitive.Title className="min-w-0 truncate font-display text-heading-4 text-foreground">{labelOf(item)}</DialogPrimitive.Title>
                {count > 1 ? (
                  <span className="shrink-0 font-mono text-caption text-muted-foreground tabular-nums">
                    <span aria-hidden="true">
                      {fmt((index ?? 0) + 1)} / {fmt(count)}
                    </span>
                    <span className="sr-only">{t.position((index ?? 0) + 1, count, fmt)}</span>
                  </span>
                ) : null}
                <span className="ml-auto flex items-center gap-1">
                  {downloadHref ? (
                    <a href={downloadHref} download={item.name} aria-label={t.download(item.name)} className={iconButton}>
                      <LucideDownload aria-hidden="true" />
                    </a>
                  ) : null}
                  <DialogPrimitive.Close aria-label={t.close} className={iconButton}>
                    <CloseIcon aria-hidden="true" />
                  </DialogPrimitive.Close>
                </span>
              </div>
              <div className="relative grid place-items-center">
                {fileKind(item.name, item.type) === "video" ? (
                  <video key={item.url} src={safeFileUrl(item.url) ?? undefined} poster={sanitizeImageSrc(item.thumbnailUrl) ?? undefined} controls playsInline className="max-h-[78dvh] w-full rounded-2xl bg-ink">
                    <track kind="captions" />
                  </video>
                ) : (
                  <img src={sanitizeImageSrc(item.url) ?? undefined} alt={item.alt ?? ""} className="max-h-[78dvh] max-w-full rounded-2xl object-contain" />
                )}
                {count > 1 ? (
                  <>
                    <button type="button" aria-label={t.previous} onClick={() => go((index ?? 0) - 1)} className={cn(iconButton, "absolute top-1/2 start-2 -mt-4.5 bg-popover text-popover-foreground shadow-sm")}>
                      <ChevronLeftIcon aria-hidden="true" className="rtl:rotate-180" />
                    </button>
                    <button type="button" aria-label={t.next} onClick={() => go((index ?? 0) + 1)} className={cn(iconButton, "absolute top-1/2 end-2 -mt-4.5 bg-popover text-popover-foreground shadow-sm")}>
                      <ChevronRightIcon aria-hidden="true" className="rtl:rotate-180" />
                    </button>
                  </>
                ) : null}
              </div>
              {item.alt && item.alt !== item.name ? <p className="font-mono text-caption text-muted-foreground">{item.name}</p> : null}
            </>
          ) : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

const iconButton =
  "grid size-9 place-content-center rounded-full text-muted-foreground pressable focus-ring hover:bg-accent hover:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

/* -------------------------------------------------------------------------- */
/* File card                                                                  */
/* -------------------------------------------------------------------------- */

export interface MessageFileProps extends Omit<React.ComponentProps<"div">, "children"> {
  item: MessageAttachmentItem;
  onRetry?: () => void;
  /** Defaults to MessageAttachments' labels. */
  labels?: Partial<MessageAttachmentsLabels>;
}

/** A document, sheet, archive or code file in a message: what it is, how big, open and download. */
export function MessageFile({ item, onRetry, labels, className, ...props }: MessageFileProps) {
  const { t, fmt } = useAttachmentLabels(labels);
  const kind = fileKind(item.name, item.type);
  const Icon = kindIcon[kind];
  const status = item.status ?? "sent";
  // A javascript: or data: URL is never offered to open or download.
  const href = safeFileUrl(item.url);
  return (
    <div
      data-slot="message-file"
      data-kind={kind}
      data-status={status}
      className={cn(
        "relative flex w-full max-w-sm items-center gap-3 overflow-hidden rounded-xl border bg-card py-2.5 pr-1.5 pl-2.5 text-card-foreground",
        status === "failed" ? "border-destructive/60" : "border-border",
        className,
      )}
      {...props}
    >
      <span
        data-slot="message-file-icon"
        className="grid size-10 shrink-0 place-content-center rounded-lg bg-foreground/10 text-muted-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-5 [&_img]:size-5"
        aria-hidden="true"
      >
        {item.icon ?? <Icon aria-hidden strokeWidth={1.75} />}
      </span>
      <span className="grid min-w-0 flex-1">
        <span className="truncate text-body-sm font-medium text-foreground" title={item.name}>
          {item.name}
        </span>
        {status === "failed" ? (
          <FailedBadge item={item} onRetry={onRetry} />
        ) : (
          <span className="truncate text-caption text-muted-foreground tabular-nums">
            {status === "sending" ? t.sending(item.progress !== undefined ? Math.round(item.progress * 100) : undefined, fmt) : metaLine(item)}
          </span>
        )}
      </span>
      {status === "sent" && href ? (
        <span className="flex shrink-0 items-center">
          <a href={href} target="_blank" rel="noopener noreferrer" aria-label={t.openInNewTab(item.name)} className={iconButton}>
            <LucideExternal aria-hidden="true" />
          </a>
          <a href={href} download={item.name} aria-label={t.download(item.name)} className={iconButton}>
            <LucideDownload aria-hidden="true" />
          </a>
        </span>
      ) : null}
      {status === "sending" ? <SendProgress name={item.name} progress={item.progress} /> : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Audio                                                                      */
/* -------------------------------------------------------------------------- */

export interface MessageAudioProps extends Omit<React.ComponentProps<"div">, "children"> {
  item: MessageAttachmentItem;
  onRetry?: () => void;
  /** Defaults to MessageAttachments' labels. */
  labels?: Partial<MessageAttachmentsLabels>;
}

/** A voice note or audio file: play, scrub, and how long it is. */
export function MessageAudio({ item, onRetry, labels, className, ...props }: MessageAudioProps) {
  const { t, fmt } = useAttachmentLabels(labels);
  const ref = React.useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = React.useState(false);
  const [time, setTime] = React.useState(0);
  // A duration from data that is NaN, Infinity or negative is unknown (0) until the file's metadata says otherwise.
  const [duration, setDuration] = React.useState(() => (item.duration !== undefined && Number.isFinite(item.duration) && item.duration > 0 ? item.duration : 0));
  const status = item.status ?? "sent";
  const title = item.alt || (/^(voice|recording|audio)/i.test(item.name) ? t.voiceMessage : item.name);
  return (
    <div
      data-slot="message-audio"
      data-status={status}
      data-state={playing ? "playing" : "paused"}
      className={cn(
        "relative flex w-full max-w-sm items-center gap-3 overflow-hidden rounded-full border bg-card py-1.5 pr-4 pl-1.5 text-card-foreground",
        status === "failed" ? "border-destructive/60" : "border-border",
        className,
      )}
      {...props}
    >
      <audio
        ref={ref}
        src={item.url}
        preload="metadata"
        onLoadedMetadata={(e) => Number.isFinite(e.currentTarget.duration) && e.currentTarget.duration > 0 && setDuration(e.currentTarget.duration)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
      />
      <button
        type="button"
        aria-label={playing ? t.pause(title) : t.play(title)}
        disabled={status !== "sent"}
        onClick={() => {
          const el = ref.current;
          if (!el) return;
          if (el.paused) void el.play().catch(() => setPlaying(false));
          else el.pause();
        }}
        className="grid size-10 shrink-0 place-content-center rounded-full bg-foreground text-background pressable focus-ring hover:bg-foreground/85 disabled:opacity-50 [&_svg]:size-4"
      >
        {playing ? <PauseIcon /> : <PlayIcon className="translate-x-px" />}
      </button>
      <span className="grid min-w-0 flex-1 gap-1">
        <span className="truncate text-body-sm font-medium text-foreground">{title}</span>
        {status === "failed" ? (
          <FailedBadge item={item} onRetry={onRetry} />
        ) : (
          <span className="flex items-center gap-2">
            <input
              type="range"
              min={0}
              max={duration || 0}
              step={0.1}
              value={Math.min(time, duration || 0)}
              disabled={!duration || status !== "sent"}
              aria-label={t.seek(title)}
              aria-valuetext={duration ? t.seekValue(time, duration, fmt) : undefined}
              onChange={(e) => {
                const next = Number(e.target.value);
                setTime(next);
                if (ref.current) ref.current.currentTime = next;
              }}
              style={{ "--kairos-seek": `${duration ? (Math.min(time, duration) / duration) * 100 : 0}%` } as React.CSSProperties}
              className={cn(
                // a visible track, filled to the playhead; the thumb is a solid dot
                "h-1.5 min-w-0 flex-1 cursor-pointer appearance-none rounded-full bg-foreground/15 focus-ring disabled:cursor-not-allowed",
                "bg-[linear-gradient(to_right,var(--color-foreground)_var(--kairos-seek),transparent_var(--kairos-seek))] rtl:bg-[linear-gradient(to_left,var(--color-foreground)_var(--kairos-seek),transparent_var(--kairos-seek))]",
                "[&::-webkit-slider-thumb]:size-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-foreground",
                "[&::-moz-range-thumb]:size-3.5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-foreground",
              )}
            />
            <span className="shrink-0 font-mono text-caption text-muted-foreground tabular-nums" aria-hidden="true">
              {playing || time > 0 ? `${formatClock(time)} / ` : ""}
              {duration ? formatClock(duration) : "—"}
            </span>
          </span>
        )}
      </span>
      {status === "sending" ? <SendProgress name={item.name} progress={item.progress} /> : null}
    </div>
  );
}
