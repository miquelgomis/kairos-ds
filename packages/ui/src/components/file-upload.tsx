"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { CloseIcon, FileIcon, ReloadIcon, UploadIcon } from "../lib/icons.tsx";
import { describeDuration, formatDuration } from "../lib/time.ts";
import { formatBytes } from "../lib/format.ts";
import { useFieldControl } from "./field.tsx";
import { useLocale } from "./locale-provider.tsx";

export type FileRejectionReason = "type" | "size" | "count";

export interface FileRejection {
  file: File;
  reason: FileRejectionReason;
  /** A sentence ready to show: says what to do next. */
  message: string;
}

/** "4.8 MB", "312 kB", "18 B": decimal units in the locale, as file managers show them. */
export function formatFileSize(bytes: number, locale = "en"): string {
  return formatBytes(bytes, locale);
}

function matchesAccept(file: File, accept: string | undefined) {
  if (!accept) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return accept
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .some((rule) => {
      if (rule.startsWith(".")) return name.endsWith(rule);
      if (rule.endsWith("/*")) return type.startsWith(rule.slice(0, -1));
      return type === rule;
    });
}

interface FileUploadContextValue {
  inputId: string;
  dropzoneRef: React.RefObject<HTMLButtonElement | null>;
  openPicker: () => void;
  addFiles: (files: File[]) => void;
  dragging: boolean;
  setDragging: (value: boolean) => void;
  disabled: boolean;
  accept?: string;
  multiple: boolean;
  maxSize?: number;
}

const FileUploadContext = React.createContext<FileUploadContextValue | null>(null);

function useFileUpload(part: string) {
  const context = React.useContext(FileUploadContext);
  if (!context) throw new Error(`<${part}> must be used inside <FileUpload>.`);
  return context;
}

export interface FileUploadProps extends Omit<React.ComponentProps<"div">, "onDrop"> {
  /** Accepted types, as for the native input: ".csv,.pdf,image/*". */
  accept?: string;
  multiple?: boolean;
  /** Largest file in bytes. */
  maxSize?: number;
  /** Most files accepted in one drop or pick. */
  maxFiles?: number;
  disabled?: boolean;
  /** Called with the files that passed the checks. Start your uploads here. */
  onFilesAdded?: (files: File[]) => void;
  /** Called with the files that did not, each with a reason and a message. */
  onFilesRejected?: (rejections: FileRejection[]) => void;
  /** Name for the native file input, for plain form posts. */
  name?: string;
}

/**
 * Drag-and-drop or pick files, then follow each upload in bytes and elapsed
 * time. Holds no file state itself: you own the list, so it fits any
 * upload client.
 */
export function FileUpload({
  accept,
  multiple = true,
  maxSize,
  maxFiles,
  disabled = false,
  onFilesAdded,
  onFilesRejected,
  name,
  className,
  children,
  ...props
}: FileUploadProps) {
  const { locale } = useLocale();
  const size = React.useCallback((n: number) => formatFileSize(n, locale), [locale]);
  const inputId = React.useId();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const dropzoneRef = React.useRef<HTMLButtonElement>(null);
  const [dragging, setDragging] = React.useState(false);

  const addFiles = React.useCallback(
    (files: File[]) => {
      if (disabled || files.length === 0) return;
      const accepted: File[] = [];
      const rejected: FileRejection[] = [];
      const limit = multiple ? (maxFiles ?? Infinity) : 1;
      for (const file of files) {
        if (!matchesAccept(file, accept)) {
          rejected.push({ file, reason: "type", message: `${file.name} is not an accepted type. Use ${accept}.` });
        } else if (maxSize !== undefined && file.size > maxSize) {
          rejected.push({ file, reason: "size", message: `${file.name} is ${size(file.size)}. The limit is ${size(maxSize)}.` });
        } else if (accepted.length >= limit) {
          rejected.push({ file, reason: "count", message: `${file.name} was not added: ${limit === 1 ? "one file" : `${limit} files`} at a time.` });
        } else {
          accepted.push(file);
        }
      }
      if (accepted.length) onFilesAdded?.(accepted);
      if (rejected.length) onFilesRejected?.(rejected);
      announce(
        [
          accepted.length ? `${accepted.length} ${accepted.length === 1 ? "file" : "files"} added.` : "",
          rejected.length ? `${rejected.length} not added. ${rejected[0]!.message}` : "",
        ]
          .filter(Boolean)
          .join(" "),
      );
    },
    [accept, disabled, maxFiles, maxSize, multiple, onFilesAdded, onFilesRejected, size],
  );

  const value = React.useMemo(
    () => ({
      inputId,
      dropzoneRef,
      openPicker: () => inputRef.current?.click(),
      addFiles,
      dragging,
      setDragging,
      disabled,
      accept,
      multiple,
      maxSize,
    }),
    [inputId, addFiles, dragging, disabled, accept, multiple, maxSize],
  );

  return (
    <FileUploadContext value={value}>
      <div
        data-slot="file-upload"
        data-disabled={disabled || undefined}
        data-dragging={dragging || undefined}
        className={cn("grid gap-3", className)}
        {...props}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          name={name}
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only"
          onChange={(event) => {
            addFiles(Array.from(event.target.files ?? []));
            event.target.value = "";
          }}
        />
        {children}
      </div>
    </FileUploadContext>
  );
}

export interface FileUploadDropzoneProps extends Omit<React.ComponentProps<"button">, "title"> {
  /** Main line. Default "Drop files or browse". */
  title?: React.ReactNode;
  /** Second line. Default: the accepted types and size limit. */
  hint?: React.ReactNode;
  /** Replace the upload glyph (any source: svg, icon font in a data-icon span, img). */
  icon?: React.ReactNode;
}

/** The drop target. A real button: Enter or Space opens the file picker. */
export function FileUploadDropzone({ className, title, hint, icon, children, onClick, ...props }: FileUploadDropzoneProps) {
  const { dropzoneRef, ...ctx } = useFileUpload("FileUploadDropzone");
  const { locale } = useLocale();
  const field = useFieldControl(props);
  const depth = React.useRef(0);
  const defaultHint = [ctx.accept?.split(",").map((s) => s.trim()).join(" "), ctx.maxSize && `up to ${formatFileSize(ctx.maxSize, locale)}`]
    .filter(Boolean)
    .join(" · ");
  return (
    <button
      ref={dropzoneRef}
      type="button"
      data-slot="file-upload-dropzone"
      data-state={ctx.dragging ? "dragging" : "idle"}
      disabled={ctx.disabled}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) ctx.openPicker();
      }}
      onDragEnter={(event) => {
        event.preventDefault();
        depth.current++;
        ctx.setDragging(true);
      }}
      onDragOver={(event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = ctx.disabled ? "none" : "copy";
      }}
      onDragLeave={() => {
        depth.current = Math.max(0, depth.current - 1);
        if (depth.current === 0) ctx.setDragging(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        depth.current = 0;
        ctx.setDragging(false);
        ctx.addFiles(Array.from(event.dataTransfer.files));
      }}
      className={cn(
        "group/dropzone relative grid w-full place-items-center gap-1 rounded-2xl border-2 border-dashed border-input bg-card px-6 py-8 text-center",
        "transition-[border-color,background-color] motion-hover hover:border-foreground hover:bg-accent/40",
        "focus-ring",
        "data-[state=dragging]:border-solid data-[state=dragging]:border-foreground data-[state=dragging]:bg-accent",
        "aria-invalid:border-destructive disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
      {...field}
    >
      {children ?? (
        <>
          <span
            data-slot="file-upload-icon"
            aria-hidden
            className={cn(
              "mb-2 grid size-11 place-content-center rounded-full bg-secondary text-foreground",
              "transition-[translate] motion-release group-hover/dropzone:-translate-y-0.5 group-data-[state=dragging]/dropzone:-translate-y-1",
              "[&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-5 [&_[data-icon]:not([class*='size-'])]:size-5",
            )}
          >
            {icon ?? <UploadIcon />}
          </span>
          <span className="text-label">
            {title ?? (
              <>
                {ctx.dragging ? "Release to add" : "Drop files or "}
                {!ctx.dragging && <span className="underline decoration-primary decoration-2 underline-offset-4">browse</span>}
              </>
            )}
          </span>
          {(hint ?? defaultHint) && <span className="text-caption text-muted-foreground">{hint ?? defaultHint}</span>}
        </>
      )}
    </button>
  );
}

export function FileUploadList({ className, ...props }: React.ComponentProps<"ul">) {
  return <ul data-slot="file-upload-list" className={cn("grid gap-2", className)} {...props} />;
}

export type FileUploadStatus = "queued" | "uploading" | "done" | "error";

export interface FileUploadItemProps extends Omit<React.ComponentProps<"li">, "children"> {
  name: string;
  /** Total size in bytes. */
  size: number;
  /** Bytes sent so far. */
  loaded?: number;
  status?: FileUploadStatus;
  /** When the upload started (ms epoch). Drives the elapsed time and rate. */
  startedAt?: number;
  /** When it finished (ms epoch). Freezes the elapsed time. */
  endedAt?: number;
  /** Error text, shown when status is "error". */
  error?: string;
  /** Shows a remove (or cancel) button. */
  onRemove?: () => void;
  /** Shows a retry button when status is "error". */
  onRetry?: () => void;
  /** Leading visual. Default: a file glyph. */
  icon?: React.ReactNode;
}

const noopSubscribe = () => () => {};

/**
 * The clock, re-read four times a second while `active`. Null on the server and in the
 * hydrating render: Next.js (cacheComponents) cannot prerender a Client Component that reads
 * the clock while it renders, and the server's instant would not match the browser's anyway.
 */
function useNow(active: boolean): number | null {
  const captured = React.useRef<number | null>(null);
  const hydratedNow = React.useSyncExternalStore(noopSubscribe, () => (captured.current ??= Date.now()), () => null);
  const [tickNow, setNow] = React.useState<number | null>(null);
  React.useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [active]);
  return tickNow ?? hydratedNow;
}

/**
 * One file. Progress is told in bytes and elapsed time, never a spinner:
 * "1.2 MB of 4.8 MB · 3.1 s · 390 KB/s".
 */
export function FileUploadItem({
  name,
  size,
  loaded = 0,
  status = "queued",
  startedAt,
  endedAt,
  error,
  onRemove,
  onRetry,
  icon,
  className,
  ...props
}: FileUploadItemProps) {
  const ctx = React.useContext(FileUploadContext);
  const { locale } = useLocale();
  const fmt = (n: number) => formatFileSize(n, locale);
  const now = useNow(status === "uploading" && startedAt !== undefined);
  const sent = status === "done" ? size : Math.min(loaded, size);
  const ratio = size > 0 ? sent / size : 0;
  const elapsed = startedAt !== undefined ? Math.max(0, (endedAt ?? (status === "uploading" ? (now ?? startedAt) : startedAt)) - startedAt) : undefined;
  const rate = elapsed && elapsed > 500 ? sent / (elapsed / 1000) : undefined;
  const ref = React.useRef<HTMLLIElement>(null);

  const remove = () => {
    // Keep focus in the list: the next row's remove button, else the previous, else the dropzone.
    const item = ref.current;
    const sibling = (item?.nextElementSibling ?? item?.previousElementSibling) as HTMLElement | null;
    const target = sibling?.querySelector<HTMLElement>("[data-slot=file-upload-remove]") ?? ctx?.dropzoneRef.current ?? null;
    onRemove?.();
    requestAnimationFrame(() => target?.focus());
  };

  const detail =
    status === "error"
      ? (error ?? "Upload failed")
      : status === "done"
        ? [fmt(size), elapsed !== undefined && formatDuration(elapsed)].filter(Boolean).join(" · ")
        : status === "uploading"
          ? [
              `${fmt(sent)} of ${fmt(size)}`,
              elapsed !== undefined && formatDuration(elapsed),
              rate && `${fmt(Math.round(rate))}/s`,
            ]
              .filter(Boolean)
              .join(" · ")
          : `${fmt(size)} · queued`;

  return (
    <li
      ref={ref}
      data-slot="file-upload-item"
      data-status={status}
      className={cn(
        "relative grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2 rounded-xl border border-border bg-card px-3 py-2.5",
        "data-[status=error]:border-destructive",
        className,
      )}
      {...props}
    >
      <span
        data-slot="file-upload-item-icon"
        aria-hidden
        className={cn(
          "grid size-9 place-content-center rounded-lg [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]:not([class*='size-'])]:size-4",
          status === "error" ? "bg-destructive text-destructive-foreground" : "bg-secondary text-foreground",
        )}
      >
        {icon ?? <FileIcon />}
      </span>
      <span className="grid min-w-0">
        <span data-slot="file-upload-name" className="truncate text-body-sm font-medium text-foreground">
          {name}
        </span>
        <span
          data-slot="file-upload-detail"
          className={cn("truncate text-caption tabular-nums", status === "error" ? "text-destructive" : "text-muted-foreground")}
        >
          {detail}
        </span>
      </span>
      <span className="flex items-center gap-1">
        {status === "error" && onRetry && (
          <button type="button" data-slot="file-upload-retry" aria-label={`Retry ${name}`} onClick={onRetry} className={iconButton}>
            <ReloadIcon aria-hidden className="size-4" />
          </button>
        )}
        {onRemove && (
          <button
            type="button"
            data-slot="file-upload-remove"
            aria-label={`${status === "uploading" ? "Cancel" : "Remove"} ${name}`}
            onClick={remove}
            className={iconButton}
          >
            <CloseIcon aria-hidden className="size-4" />
          </button>
        )}
      </span>
      {(status === "uploading" || status === "queued") && (
        <div
          role="progressbar"
          aria-label={`Uploading ${name}`}
          aria-valuemin={0}
          aria-valuemax={size}
          aria-valuenow={sent}
          aria-valuetext={`${Math.round(ratio * 100)}%, ${fmt(sent)} of ${fmt(size)}${elapsed !== undefined ? `, ${describeDuration(elapsed)} elapsed` : ""}`}
          className="col-span-3 h-1 overflow-hidden rounded-full bg-foreground/15"
        >
          <div
            className="h-full origin-left rounded-full bg-foreground transition-[scale] motion-layout rtl:origin-right"
            style={{ scale: `${ratio} 1` }}
          />
        </div>
      )}
    </li>
  );
}

const iconButton = cn(
  "grid size-8 place-content-center rounded-full text-muted-foreground",
  "pressable hover:bg-accent hover:text-accent-foreground",
  "focus-ring",
);
