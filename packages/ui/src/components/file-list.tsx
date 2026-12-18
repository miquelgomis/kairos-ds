"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatBytes, formatPercent } from "../lib/format.ts";

import {
  CloseIcon,
  DownloadIcon,
  FileArchiveIcon,
  FileAudioIcon,
  FileCodeIcon,
  FileIcon,
  FileImageIcon,
  FilePdfIcon,
  FileSheetIcon,
  FileTextIcon,
  FileVideoIcon,
  ReloadIcon,
} from "../lib/icons.tsx";
import { Slot } from "../lib/slot.tsx";
import { sanitizeFrameUrl } from "../lib/url.ts";
import { useLocale } from "./locale-provider.tsx";

export type FileCategory = "image" | "video" | "audio" | "pdf" | "doc" | "sheet" | "archive" | "code" | "other";

const EXT: Record<Exclude<FileCategory, "other">, string[]> = {
  image: ["png", "jpg", "jpeg", "gif", "webp", "avif", "svg", "heic", "bmp", "tif", "tiff", "ico"],
  video: ["mp4", "mov", "webm", "mkv", "avi", "m4v"],
  audio: ["mp3", "wav", "m4a", "aac", "flac", "ogg", "opus"],
  pdf: ["pdf"],
  doc: ["doc", "docx", "odt", "rtf", "txt", "md", "pages", "ppt", "pptx", "key", "odp"],
  sheet: ["xls", "xlsx", "csv", "tsv", "ods", "numbers"],
  archive: ["zip", "rar", "7z", "tar", "gz", "tgz", "bz2", "xz", "dmg", "iso"],
  code: ["js", "jsx", "ts", "tsx", "mjs", "py", "rb", "go", "rs", "java", "kt", "swift", "c", "cpp", "h", "cs", "php", "html", "css", "scss", "json", "yaml", "yml", "toml", "xml", "sql", "sh"],
};

/** The extension, lower case, without the dot: "pdf". Empty when there is none. */
export function getExtension(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
}

/** What a file is, from its MIME type, else its extension. */
export function getFileCategory(file: { name: string; type?: string }): FileCategory {
  const type = (file.type ?? "").toLowerCase();
  const ext = getExtension(file.name);
  if (type === "application/pdf") return "pdf";
  if (type.startsWith("image/")) return "image";
  if (type.startsWith("video/")) return "video";
  if (type.startsWith("audio/")) return "audio";
  if (/zip|compressed|x-tar|gzip|x-7z|x-rar/.test(type)) return "archive";
  if (/spreadsheet|ms-excel|text\/csv/.test(type)) return "sheet";
  for (const [category, list] of Object.entries(EXT) as [Exclude<FileCategory, "other">, string[]][]) {
    if (list.includes(ext)) return category;
  }
  if (/wordprocessing|msword|presentation|text\/plain|markdown/.test(type)) return "doc";
  if (/javascript|typescript|json|xml|x-sh|x-python/.test(type)) return "code";
  return "other";
}

const ICONS: Record<FileCategory, (p: React.ComponentProps<"svg">) => React.ReactElement> = {
  image: FileImageIcon,
  video: FileVideoIcon,
  audio: FileAudioIcon,
  pdf: FilePdfIcon,
  doc: FileTextIcon,
  sheet: FileSheetIcon,
  archive: FileArchiveIcon,
  code: FileCodeIcon,
  other: FileIcon,
};

const NAMES: Record<FileCategory, string> = {
  image: "Image",
  video: "Video",
  audio: "Audio",
  pdf: "PDF",
  doc: "Document",
  sheet: "Spreadsheet",
  archive: "Archive",
  code: "Code",
  other: "File",
};

/** The glyph for a file category. */
export function FileTypeIcon({ category, className, ...props }: React.ComponentProps<"svg"> & { category: FileCategory }) {
  const Glyph = ICONS[category];
  return <Glyph data-slot="file-type-icon" data-category={category} className={cn("size-4", className)} {...props} />;
}

export function FileList({ className, ...props }: React.ComponentProps<"ul">) {
  return <ul data-slot="file-list" className={cn("grid gap-1.5", className)} {...props} />;
}

export type FileListStatus = "idle" | "queued" | "uploading" | "processing" | "done" | "error";

/** Sizes and percentages come formatted in the locale. */
export interface FileListItemLabels {
  removed: (name: string) => string;
  uploadFailed: string;
  progress: (sent: string, total: string) => string;
  uploading: string;
  queued: string;
  processing: string;
  download: (name: string) => string;
  retry: (name: string) => string;
  cancel: (name: string) => string;
  remove: (name: string) => string;
  /** The progress bar's name. */
  progressName: (name: string, processing: boolean) => string;
  valueText: (percent: string, sent: string, total: string) => string;
}

export const defaultFileListItemLabels: FileListItemLabels = {
  removed: (name) => `${name} removed.`,
  uploadFailed: "Upload failed",
  progress: (sent, total) => `${sent} of ${total}`,
  uploading: "Uploading",
  queued: "Queued",
  processing: "Processing",
  download: (name) => `Download ${name}`,
  retry: (name) => `Retry ${name}`,
  cancel: (name) => `Cancel ${name}`,
  remove: (name) => `Remove ${name}`,
  progressName: (name, processing) => `${processing ? "Processing" : "Uploading"} ${name}`,
  valueText: (percent, sent, total) => `${percent}, ${sent} of ${total}`,
};

export interface FileListItemProps extends Omit<React.ComponentProps<"li">, "children"> {
  name: string;
  /** Size in bytes. */
  size?: number;
  /** MIME type; with the name it picks the icon. */
  type?: string;
  /** Overrides the detected category. */
  category?: FileCategory;
  status?: FileListStatus;
  /** Bytes sent, while uploading. */
  loaded?: number;
  /** Error text, when status is "error". */
  error?: string;
  /** Extra text after size and type: "Uploaded 2 min ago", "3 pages". */
  meta?: React.ReactNode;
  /** A preview image URL for images: replaces the glyph with a thumbnail. */
  thumbnail?: string;
  /** Replace the file-kind glyph with any icon (lucide, an icon font span, an img). Sized to 20px. */
  icon?: React.ReactNode;
  /** Makes the name a link (download or open). */
  href?: string;
  onRemove?: () => void;
  onRetry?: () => void;
  /** More actions, after the built-in ones. */
  actions?: React.ReactNode;
  /** Every string, for translation. Defaults in defaultFileListItemLabels. */
  labels?: Partial<FileListItemLabels>;
}

/** Splits "quarterly-report-final.pdf" so the base truncates and ".pdf" always shows. */
function FileName({ name, href }: { name: string; href?: string }) {
  const ext = getExtension(name);
  const base = ext ? name.slice(0, -(ext.length + 1)) : name;
  const content = (
    <>
      <span className="truncate">{base}</span>
      {ext && <span className="shrink-0">.{ext}</span>}
    </>
  );
  const cls = "flex min-w-0 text-body-sm text-foreground";
  return href ? (
    <a data-slot="file-list-name" href={href} title={name} className={cn(cls, "rounded-xs decoration-primary decoration-2 underline-offset-4 hover:underline focus-ring")}>
      {content}
    </a>
  ) : (
    <span data-slot="file-list-name" title={name} className={cls}>
      {content}
    </span>
  );
}

const iconButton = cn(
  "grid size-8 place-content-center rounded-full text-muted-foreground pressable focus-ring pointer-coarse:size-10",
  "hover:bg-accent hover:text-foreground [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
);

/**
 * One file: a glyph (or thumbnail) for its kind, the name with its
 * extension always visible, size and type, status,
 * progress in bytes, and actions.
 */
export function FileListItem({
  name,
  size,
  type,
  category: categoryProp,
  status = "idle",
  loaded = 0,
  error,
  meta,
  thumbnail,
  icon,
  href: hrefProp,
  onRemove,
  onRetry,
  actions,
  labels,
  className,
  ...props
}: FileListItemProps) {
  const { locale } = useLocale();
  // A file link from data is followed only when it is http(s), blob: or relative: no data:/vbscript: in href.
  const href = sanitizeFrameUrl(hrefProp) ?? undefined;
  const t = { ...defaultFileListItemLabels, ...labels };
  const category = categoryProp ?? getFileCategory({ name, type });
  const fmt = (n: number) => formatBytes(n, locale);
  const ref = React.useRef<HTMLLIElement>(null);
  const sent = status === "done" ? (size ?? 0) : Math.min(loaded, size ?? loaded);
  const ratio = size ? sent / size : 0;
  const ext = getExtension(name);

  const remove = () => {
    // Keep focus in the list: the next row's remove button, else the previous one.
    const li = ref.current;
    const sibling = (li?.nextElementSibling ?? li?.previousElementSibling) as HTMLElement | null;
    const target = sibling?.querySelector<HTMLElement>("[data-slot=file-list-remove]");
    onRemove?.();
    announce(t.removed(name));
    requestAnimationFrame(() => target?.focus());
  };

  const statusText =
    status === "error"
      ? (error ?? t.uploadFailed)
      : status === "uploading"
        ? size
          ? t.progress(fmt(sent), fmt(size))
          : t.uploading
        : status === "queued"
          ? t.queued
          : status === "processing"
            ? t.processing
            : null;

  return (
    <li
      ref={ref}
      data-slot="file-list-item"
      data-status={status}
      data-category={category}
      className={cn(
        "relative grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 rounded-xl border border-border bg-card px-3 py-2.5 text-card-foreground",
        "data-[status=error]:border-destructive/40 data-[status=processing]:pb-5 data-[status=uploading]:pb-5",
        className,
      )}
      {...props}
    >
      <span
        data-slot="file-list-icon"
        className={cn(
          "grid size-10 shrink-0 place-content-center overflow-hidden rounded-lg bg-raised text-foreground",
          "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-5",
          status === "error" && "bg-destructive text-destructive-foreground",
        )}
      >
        {thumbnail ? <img src={thumbnail} alt="" className="size-10 object-cover" /> : (icon ?? <FileTypeIcon category={category} />)}
      </span>
      <span className="grid min-w-0 gap-0.5">
        <FileName name={name} href={href} />
        <span
          data-slot="file-list-meta"
          className={cn("flex min-w-0 items-center gap-1.5 truncate text-caption tabular-nums", status === "error" ? "text-destructive" : "text-muted-foreground")}
        >
          <span className="font-medium">{ext || NAMES[category]}</span>
          {size !== undefined && status !== "uploading" && <span>· {fmt(size)}</span>}
          {statusText && <span className="truncate">· {statusText}</span>}
          {meta && <span className="truncate">· {meta}</span>}
        </span>
      </span>
      <span data-slot="file-list-actions" className="flex items-center gap-0.5">
        {actions}
        {href && (status === "done" || status === "idle") && (
          <a href={href} download={name} aria-label={t.download(name)} className={iconButton}>
            <DownloadIcon />
          </a>
        )}
        {status === "error" && onRetry && (
          <button type="button" data-slot="file-list-retry" aria-label={t.retry(name)} onClick={onRetry} className={iconButton}>
            <ReloadIcon />
          </button>
        )}
        {onRemove && (
          <button
            type="button"
            data-slot="file-list-remove"
            aria-label={status === "uploading" ? t.cancel(name) : t.remove(name)}
            onClick={remove}
            className={iconButton}
          >
            <CloseIcon />
          </button>
        )}
      </span>
      {(status === "uploading" || status === "processing") && (
        <span
          role="progressbar"
          aria-label={t.progressName(name, status === "processing")}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={status === "processing" ? undefined : Math.round(ratio * 100)}
          aria-valuetext={status === "processing" ? t.processing : size ? t.valueText(formatPercent(ratio, locale, { maximumFractionDigits: 0 }), fmt(sent), fmt(size)) : undefined}
          className="absolute inset-x-3 bottom-2 h-1.5 overflow-hidden rounded-full bg-foreground/15"
        >
          <span
            className={cn(
              "block h-full origin-left rounded-full bg-foreground transition-[scale] motion-layout rtl:origin-right",
              status === "processing" && "w-1/3 animate-progress",
            )}
            style={status === "processing" ? undefined : { scale: `${ratio} 1` }}
          />
        </span>
      )}
    </li>
  );
}

/** A small button for FileListItem's `actions`. */
export function FileListAction({ asChild = false, className, ...props }: React.ComponentProps<"button"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return <Comp type={asChild ? undefined : "button"} data-slot="file-list-action" className={cn(iconButton, className)} {...props} />;
}
