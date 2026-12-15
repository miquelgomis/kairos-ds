"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatBytes, formatList, formatNumber } from "../lib/format.ts";
import { CheckIcon, CloseIcon, UploadIcon } from "../lib/icons.tsx";
import type { FileRejection } from "./file-upload.tsx";
import { useFieldControl } from "./field.tsx";
import { useLocale } from "./locale-provider.tsx";

export type { FileRejection, FileRejectionReason } from "./file-upload.tsx";

// ── Checks shared by every file control ─────────────────────────────────

export interface FileRules {
  /** Accepted types, as for the native input: ".pdf,.csv,image/*,application/zip". */
  accept?: string;
  /** Largest file in bytes. */
  maxSize?: number;
  /** Smallest file in bytes. Default 1: empty files are refused. */
  minSize?: number;
  /** Most files in total, counting `count` already held. */
  maxFiles?: number;
  /** Files already chosen; they count toward maxFiles. */
  count?: number;
  multiple?: boolean;
}

const EXT_MIME: Record<string, string> = {
  pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp",
  avif: "image/avif", svg: "image/svg+xml", heic: "image/heic", mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm",
  mp3: "audio/mpeg", wav: "audio/wav", m4a: "audio/mp4", csv: "text/csv", txt: "text/plain", md: "text/markdown",
  json: "application/json", zip: "application/zip", doc: "application/msword", xls: "application/vnd.ms-excel",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

function rules(accept: string | undefined) {
  return (accept ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Does a file (or a dragged item, which only has a MIME type) match the
 * accept string? `null` means it cannot be told yet: an extension rule
 * and a dragged item of unknown type. Drop decides.
 */
export function matchesAccept(file: { name?: string; type: string }, accept: string | undefined): boolean | null {
  const list = rules(accept);
  if (list.length === 0) return true;
  const type = file.type.toLowerCase();
  const name = file.name?.toLowerCase();
  let unknown = false;
  for (const rule of list) {
    if (rule.startsWith(".")) {
      if (name !== undefined) {
        if (name.endsWith(rule)) return true;
      } else if (type) {
        if (EXT_MIME[rule.slice(1)] === type) return true;
      } else unknown = true;
    } else if (rule.endsWith("/*")) {
      if (type.startsWith(rule.slice(0, -1))) return true;
    } else if (type === rule) return true;
  }
  return unknown || (name === undefined && !type) ? null : false;
}

/** "PDF, CSV and images": the accept string the way a person says it. */
export function describeAcceptedTypes(accept: string | undefined, locale = "en"): string {
  const words = rules(accept).map((rule) => {
    if (rule.startsWith(".")) return rule.slice(1).toUpperCase();
    if (rule.endsWith("/*")) return `${rule.slice(0, -2)}s`;
    const sub = rule.split("/")[1] ?? rule;
    const ext = Object.entries(EXT_MIME).find(([, mime]) => mime === rule)?.[0];
    return (ext ?? sub).toUpperCase();
  });
  return formatList([...new Set(words)], locale);
}

/** What kind of file a MIME type names, in words: "PNG image", "MP4 video", "PDF". */
export function describeType(type: string): string {
  if (!type) return "File";
  const [major, minor = ""] = type.split("/");
  const ext = Object.entries(EXT_MIME).find(([, mime]) => mime === type)?.[0] ?? minor.replace(/^x-/, "").split(/[.+]/).pop() ?? "";
  const label = ext.toUpperCase();
  if (major === "image" || major === "video" || major === "audio") return `${label} ${major}`;
  return label || "File";
}

/** Sentences of checkFiles rejections. Sizes and counts come formatted in the locale. */
export interface FileCheckMessages {
  /** The accept string in words; default describeAcceptedTypes. */
  acceptedTypes: (accept: string | undefined, locale: string) => string;
  type: (name: string, types: string) => string;
  tooLarge: (name: string, size: string, limit: string) => string;
  empty: (name: string) => string;
  tooSmall: (name: string, size: string, min: string) => string;
  /** max and already are raw numbers for plurals; maxText and alreadyText are formatted. already is 0 when nothing counts. */
  count: (name: string, max: number, maxText: string, already: number, alreadyText: string) => string;
}

export const defaultFileCheckMessages: FileCheckMessages = {
  acceptedTypes: describeAcceptedTypes,
  type: (name, types) => `${name} is not a type this accepts. Use ${types}.`,
  tooLarge: (name, size, limit) => `${name} is ${size}. The limit is ${limit}.`,
  empty: (name) => `${name} is empty.`,
  tooSmall: (name, size, min) => `${name} is ${size}. The minimum is ${min}.`,
  count: (name, max, maxText, already, alreadyText) =>
    `${name} was not added: ${max === 1 ? "one file" : `up to ${maxText} files`}${already ? `, ${alreadyText} already added` : ""}.`,
};

export interface FileCheckResult {
  accepted: File[];
  rejected: FileRejection[];
}

/** Splits files into accepted and rejected, each rejection with a reason and a sentence that says what to do. Pass messages to translate the sentences. */
export function checkFiles(
  files: readonly File[],
  options: FileRules = {},
  locale = "en",
  messages?: Partial<FileCheckMessages>,
): FileCheckResult {
  const { accept, maxSize, minSize = 1, maxFiles, count = 0, multiple = true } = options;
  const m = { ...defaultFileCheckMessages, ...messages };
  const size = (n: number) => formatBytes(n, locale);
  const num = (n: number) => formatNumber(n, locale);
  const limit = Math.max(0, (multiple ? (maxFiles ?? Infinity) : 1) - (multiple ? count : 0));
  const accepted: File[] = [];
  const rejected: FileRejection[] = [];
  for (const file of files) {
    if (matchesAccept(file, accept) === false) {
      rejected.push({ file, reason: "type", message: m.type(file.name, m.acceptedTypes(accept, locale)) });
    } else if (maxSize !== undefined && file.size > maxSize) {
      rejected.push({ file, reason: "size", message: m.tooLarge(file.name, size(file.size), size(maxSize)) });
    } else if (file.size < minSize) {
      rejected.push({ file, reason: "size", message: minSize <= 1 ? m.empty(file.name) : m.tooSmall(file.name, size(file.size), size(minSize)) });
    } else if (accepted.length >= limit) {
      const max = multiple ? (maxFiles ?? 0) : 1;
      const already = multiple ? count : 0;
      rejected.push({ file, reason: "count", message: m.count(file.name, max, num(max), already, num(already)) });
    } else {
      accepted.push(file);
    }
  }
  return { accepted, rejected };
}

/** The path inside a dropped or picked folder, else the name. */
export function getRelativePath(file: File): string {
  return (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
}

type Entry = {
  isFile: boolean;
  isDirectory: boolean;
  name: string;
  fullPath: string;
  file?: (cb: (file: File) => void, err?: (e: unknown) => void) => void;
  createReader?: () => { readEntries: (cb: (entries: Entry[]) => void, err?: (e: unknown) => void) => void };
};

async function walk(entry: Entry): Promise<File[]> {
  if (entry.isFile && entry.file) {
    const file = await new Promise<File>((resolve, reject) => entry.file!(resolve, reject));
    const path = entry.fullPath.replace(/^\//, "");
    if (path && path !== file.name) Object.defineProperty(file, "webkitRelativePath", { value: path, configurable: true });
    return [file];
  }
  if (entry.isDirectory && entry.createReader) {
    const reader = entry.createReader();
    const all: Entry[] = [];
    // readEntries returns batches of up to 100 until it returns none.
    for (;;) {
      const batch = await new Promise<Entry[]>((resolve, reject) => reader.readEntries(resolve, reject));
      if (batch.length === 0) break;
      all.push(...batch);
    }
    return (await Promise.all(all.filter((e) => !e.name.startsWith(".")).map(walk))).flat();
  }
  return [];
}

/** Files from a drop, reading into dropped folders (their files keep their paths). */
export async function readDroppedFiles(data: DataTransfer): Promise<File[]> {
  const items = Array.from(data.items ?? []);
  const entries = items
    .map((item) => (item.kind === "file" ? ((item.webkitGetAsEntry?.() ?? null) as unknown as Entry | null) : null))
    .filter((e): e is Entry => e !== null);
  if (!entries.some((e) => e.isDirectory)) return Array.from(data.files);
  return (await Promise.all(entries.map(walk))).flat();
}

export interface DragPreviewItem {
  /** MIME type of the dragged item; "" when the browser does not say (folders, some files). */
  type: string;
  status: "accept" | "reject" | "unknown";
  reason?: "type" | "count";
}

/** What can be told about dragged files before they are dropped: types and count. Browsers hide names and sizes until the drop. */
export function previewDrag(data: DataTransfer | null, options: FileRules = {}): DragPreviewItem[] {
  if (!data) return [];
  const { accept, maxFiles, count = 0, multiple = true } = options;
  const items = Array.from(data.items ?? []).filter((i) => i.kind === "file");
  const limit = Math.max(0, (multiple ? (maxFiles ?? Infinity) : 1) - (multiple ? count : 0));
  let taken = 0;
  return items.map((item) => {
    const match = matchesAccept({ type: item.type }, accept);
    if (match === false) return { type: item.type, status: "reject", reason: "type" };
    if (taken >= limit) return { type: item.type, status: "reject", reason: "count" };
    taken++;
    return { type: item.type, status: match === null ? "unknown" : "accept" };
  });
}

export function hasFiles(data: DataTransfer | null) {
  return !!data && Array.from(data.types ?? []).includes("Files");
}

export interface UseFileDropOptions extends FileRules {
  disabled?: boolean;
  /** Called with every dropped file (folders already read), before checks. */
  onDropFiles: (files: File[]) => void;
}

/**
 * Drag-over state for any element: counts nested enter and leave events,
 * ignores dragged text and links, previews what will be refused.
 */
export function useFileDrop({ disabled, onDropFiles, ...options }: UseFileDropOptions) {
  const depth = React.useRef(0);
  const [preview, setPreview] = React.useState<DragPreviewItem[] | null>(null);
  const handlers = {
    onDragEnter: (event: React.DragEvent<HTMLElement>) => {
      if (!hasFiles(event.dataTransfer)) return;
      event.preventDefault();
      depth.current++;
      if (!disabled) setPreview(previewDrag(event.dataTransfer, options));
    },
    onDragOver: (event: React.DragEvent<HTMLElement>) => {
      if (!hasFiles(event.dataTransfer)) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = disabled ? "none" : "copy";
    },
    onDragLeave: (event: React.DragEvent<HTMLElement>) => {
      if (!hasFiles(event.dataTransfer)) return;
      depth.current = Math.max(0, depth.current - 1);
      if (depth.current === 0) setPreview(null);
    },
    onDrop: (event: React.DragEvent<HTMLElement>) => {
      if (!hasFiles(event.dataTransfer)) return;
      event.preventDefault();
      depth.current = 0;
      setPreview(null);
      if (disabled) return;
      void readDroppedFiles(event.dataTransfer).then(onDropFiles);
    },
  };
  const rejectedCount = preview?.filter((p) => p.status === "reject").length ?? 0;
  const state: "idle" | "accept" | "reject" | "partial" = !preview
    ? "idle"
    : preview.length > 0 && rejectedCount === preview.length
      ? "reject"
      : rejectedCount > 0
        ? "partial"
        : "accept";
  return { preview, state, handlers };
}

/** The same rules object until one of the rules changes, so effects that read it don't re-run every render. */
function useStableRules({ accept, maxSize, minSize, maxFiles, count, multiple }: FileRules): FileRules {
  return React.useMemo(() => ({ accept, maxSize, minSize, maxFiles, count, multiple }), [accept, maxSize, minSize, maxFiles, count, multiple]);
}

// ── Dropzone ─────────────────────────────────────────────────────────────

export interface DropzoneRenderState {
  state: "idle" | "accept" | "reject" | "partial";
  preview: DragPreviewItem[] | null;
}

export type FileAddMethod = "dropped" | "pasted" | "chosen";

export interface DropzoneLabels {
  /** Sentences of refused files (see checkFiles). */
  fileCheck?: Partial<FileCheckMessages>;
  /** The accept string in words, in the hint and the drag preview. */
  acceptedTypes: (accept: string | undefined, locale: string) => string;
  /** A dragged item's type in words: "PNG image". */
  typeName: (mime: string) => string;
  /** Counts come formatted (nText) and raw (n) for plurals. */
  added: (nText: string, n: number, how: FileAddMethod) => string;
  notAdded: (nText: string, n: number, firstReason: string) => string;
  sizeLimit: (size: string) => string;
  maxFiles: (nText: string, n: number) => string;
  oneFile: string;
  releaseToAdd: (nText: string, n: number) => string;
  partial: (acceptedText: string, totalText: string) => string;
  rejectAll: (n: number) => string;
  /** Main line; browse is the styled "browse" word. */
  title: (options: { directory: boolean; multiple: boolean; browse: React.ReactNode }) => React.ReactNode;
  browse: string;
  paste: string;
  invalid: string;
  /** Drag preview: a group of n of the same type. */
  groupCount: (nText: string) => string;
  /** Drag preview: types is null without an accept string. */
  notAccepted: (types: string | null) => string;
  overLimit: (maxText: string) => string;
  checkedOnDrop: string;
  /** DropzoneRejections. */
  rejectedTitle: (nText: string, n: number) => string;
  dismiss: string;
  reasons: Record<FileRejection["reason"], string>;
}

export const defaultDropzoneLabels: DropzoneLabels = {
  acceptedTypes: describeAcceptedTypes,
  typeName: describeType,
  added: (nText, n, how) => `${nText} ${n === 1 ? "file" : "files"} ${how}.`,
  notAdded: (nText, _n, first) => `${nText} not added. ${first}`,
  sizeLimit: (size) => `up to ${size}`,
  maxFiles: (nText) => `${nText} files max`,
  oneFile: "one file",
  releaseToAdd: (nText, n) => `Release to add ${n === 1 ? "this file" : `${nText} files`}`,
  partial: (a, total) => `${a} of ${total} can be added`,
  rejectAll: (n) => (n === 1 ? "This file can't be added" : "These files can't be added"),
  title: ({ directory, multiple, browse }) => (
    <>
      Drop {directory ? "a folder" : multiple ? "files" : "a file"} here or {browse}
    </>
  ),
  browse: "browse",
  paste: "or paste from the clipboard",
  invalid: "Invalid.",
  groupCount: (nText) => `${nText} × `,
  notAccepted: (types) => `· not ${types ?? "accepted"}`,
  overLimit: (maxText) => `· over the ${maxText}-file limit`,
  checkedOnDrop: "· checked on drop",
  rejectedTitle: (nText, n) => (n === 1 ? "1 file was not added" : `${nText} files were not added`),
  dismiss: "Dismiss",
  reasons: { type: "Type", size: "Size", count: "Limit" },
};

export interface DropzoneProps extends Omit<React.ComponentProps<"div">, "onDrop" | "children" | "title"> {
  accept?: string;
  maxSize?: number;
  minSize?: number;
  maxFiles?: number;
  /** Files already chosen; they count toward maxFiles. */
  count?: number;
  multiple?: boolean;
  /** Pick a whole folder (webkitdirectory). Dropped folders are always read. */
  directory?: boolean;
  disabled?: boolean;
  /** Accept files pasted while the dropzone has focus, or anywhere on the page with "document". Default true. */
  paste?: boolean | "document";
  /** Called with the files that passed the checks. */
  onFilesAccepted?: (files: File[]) => void;
  /** Called with the files that did not, each with a reason and a sentence. */
  onFilesRejected?: (rejections: FileRejection[]) => void;
  /** List the last refused files under the area until dismissed. Default true. */
  showRejections?: boolean;
  /** Main line. Default "Drop files here or browse". */
  title?: React.ReactNode;
  /** Second line. Default: accepted types, size limit, count limit. */
  hint?: React.ReactNode;
  /** Replace the upload glyph with any icon (lucide, an icon font span, an img). Sized to 20px. */
  icon?: React.ReactNode;
  /** Replace the area's content; a function receives the drag state. */
  children?: React.ReactNode | ((state: DropzoneRenderState) => React.ReactNode);
  /** Name for the native input, for plain form posts. */
  name?: string;
  size?: "sm" | "md" | "lg";
  /** Every string, for translation; title and hint still win. Defaults in defaultDropzoneLabels. */
  labels?: Partial<DropzoneLabels>;
}

/**
 * A large area to drop, browse or paste files. While files hover over it
 * it says how many will be added and which will be refused and why
 * (type, count); after the drop it lists every refused file by name with
 * the reason (type, size, count). Click, Enter or Space opens the picker.
 */
export function Dropzone({
  accept,
  maxSize,
  minSize,
  maxFiles,
  count,
  multiple = true,
  directory = false,
  disabled = false,
  paste = true,
  onFilesAccepted,
  onFilesRejected,
  showRejections = true,
  title,
  hint,
  icon,
  children,
  name,
  size = "md",
  labels: labelsProp,
  className,
  id,
  "aria-describedby": describedBy,
  "aria-invalid": invalid,
  ...props
}: DropzoneProps) {
  const { locale } = useLocale();
  const t = { ...defaultDropzoneLabels, ...labelsProp };
  const num = (n: number) => formatNumber(n, locale);
  // Read in the add callback without making it change every render.
  const wording = React.useRef(t);
  React.useLayoutEffect(() => {
    wording.current = t;
  });
  const inputRef = React.useRef<HTMLInputElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const [rejections, setRejections] = React.useState<FileRejection[]>([]);
  const field = useFieldControl({ id, "aria-describedby": describedBy, "aria-invalid": invalid });
  const isInvalid = (field["aria-invalid"] ?? invalid) === true || (field["aria-invalid"] ?? invalid) === "true";
  const invalidId = React.useId();
  const fileRules = useStableRules({ accept, maxSize, minSize, maxFiles, count, multiple });

  const add = React.useCallback(
    (files: File[], how: FileAddMethod) => {
      if (disabled || files.length === 0) return;
      const w = wording.current;
      const { accepted, rejected } = checkFiles(files, fileRules, locale, { acceptedTypes: w.acceptedTypes, ...w.fileCheck });
      if (accepted.length) onFilesAccepted?.(accepted);
      if (rejected.length) onFilesRejected?.(rejected);
      setRejections(rejected);
      const n = (v: number) => formatNumber(v, locale);
      announce(
        [
          accepted.length ? w.added(n(accepted.length), accepted.length, how) : "",
          rejected.length ? w.notAdded(n(rejected.length), rejected.length, rejected[0]!.message) : "",
        ]
          .filter(Boolean)
          .join(" "),
      );
    },
    [disabled, fileRules, locale, onFilesAccepted, onFilesRejected],
  );

  const drop = useFileDrop({ ...fileRules, disabled, onDropFiles: (files) => add(files, "dropped") });

  React.useEffect(() => {
    if (paste !== "document" || disabled) return;
    const onPaste = (event: ClipboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, [contenteditable='true']")) return;
      const files = Array.from(event.clipboardData?.files ?? []);
      if (files.length) {
        event.preventDefault();
        add(files, "pasted");
      }
    };
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, [paste, disabled, add]);

  const limits = [
    accept && t.acceptedTypes(accept, locale),
    maxSize !== undefined && t.sizeLimit(formatBytes(maxSize, locale)),
    multiple && maxFiles !== undefined && t.maxFiles(num(maxFiles), maxFiles),
    !multiple && t.oneFile,
  ]
    .filter(Boolean)
    .join(" · ");

  const over = drop.state !== "idle";
  const preview = drop.preview ?? [];
  const accepted = preview.filter((p) => p.status !== "reject").length;
  const headline =
    drop.state === "accept"
      ? t.releaseToAdd(num(preview.length), preview.length)
      : drop.state === "partial"
        ? t.partial(num(accepted), num(preview.length))
        : drop.state === "reject"
          ? t.rejectAll(preview.length)
          : null;

  return (
    <div
      data-slot="dropzone"
      data-state={disabled ? "disabled" : drop.state}
      className={cn("grid gap-2", className)}
      {...drop.handlers}
      onPaste={(event) => {
        if (!paste || paste === "document") return;
        const files = Array.from(event.clipboardData?.files ?? []);
        if (files.length) {
          event.preventDefault();
          add(files, "pasted");
        }
      }}
      {...props}
    >
      <input
        ref={inputRef}
        type="file"
        name={name}
        accept={accept}
        multiple={multiple || directory}
        disabled={disabled}
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
        {...(directory ? ({ webkitdirectory: "", directory: "" } as Record<string, string>) : {})}
        onChange={(event) => {
          add(Array.from(event.target.files ?? []), "chosen");
          event.target.value = "";
        }}
      />
      <button
        ref={triggerRef}
        type="button"
        data-slot="dropzone-area"
        data-state={drop.state}
        disabled={disabled}
        // aria-invalid isn't supported on a button: the state is spoken through the description
        // (a hidden "Invalid." plus the field's error) and styled from data-invalid.
        aria-describedby={[field["aria-describedby"] ?? describedBy, isInvalid && invalidId].filter(Boolean).join(" ") || undefined}
        data-invalid={isInvalid ? "" : undefined}
        id={field.id ?? id}
        onClick={() => inputRef.current?.click()}
        className={cn(
          "group/dropzone relative grid w-full place-items-center gap-1.5 rounded-2xl border-2 border-dashed border-input text-center",
          size === "sm" ? "px-4 py-5" : size === "lg" ? "px-8 py-14" : "px-6 py-9",
          "transition-[border-color,background-color,box-shadow] motion-hover hover:border-foreground/50 hover:bg-foreground/[0.04] focus-ring",
          "data-[state=accept]:border-solid data-[state=accept]:border-foreground data-[state=accept]:bg-foreground/[0.06]",
          "data-[state=partial]:border-solid data-[state=partial]:border-warning data-[state=partial]:bg-foreground/[0.06]",
          "data-[state=reject]:border-solid data-[state=reject]:border-destructive data-[state=reject]:bg-destructive/6",
          "data-invalid:border-destructive disabled:cursor-not-allowed disabled:opacity-50",
        )}
      >
        {typeof children === "function" ? (
          children({ state: drop.state, preview: drop.preview })
        ) : children ? (
          children
        ) : (
          <>
            <span
              data-slot="dropzone-icon"
              aria-hidden="true"
              className={cn(
                "mb-1 grid size-11 place-content-center rounded-full bg-raised text-foreground transition-[translate,background-color,color] motion-release",
                "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-5 [&_img]:size-5",
                over && "-translate-y-1 bg-foreground text-background",
                drop.state === "reject" && "translate-y-0 bg-destructive text-destructive-foreground",
              )}
            >
              {icon ?? <UploadIcon />}
            </span>
            <span className="text-body-sm font-semibold text-foreground text-balance" aria-live="off">
              {headline ??
                title ??
                t.title({
                  directory,
                  multiple,
                  browse: (
                    <span className="underline decoration-primary decoration-2 underline-offset-4 group-hover/dropzone:decoration-[3px]">{t.browse}</span>
                  ),
                })}
            </span>
            {over ? (
              <DragPreviewList preview={preview} accept={accept} maxFiles={multiple ? maxFiles : 1} labels={t} />
            ) : (
              (hint ?? limits) && <span className="text-caption text-pretty text-muted-foreground">{hint ?? limits}</span>
            )}
            {!over && paste && !disabled && <span className="text-caption text-muted-foreground max-sm:hidden">{t.paste}</span>}
          </>
        )}
      </button>
      {isInvalid ? <span id={invalidId} hidden>{t.invalid}</span> : null}
      {showRejections && rejections.length > 0 && (
        <DropzoneRejections rejections={rejections} labels={t} onDismiss={() => {
          setRejections([]);
          triggerRef.current?.focus();
        }} />
      )}
    </div>
  );
}

function DragPreviewList({ preview, accept, maxFiles, labels: t }: { preview: DragPreviewItem[]; accept?: string; maxFiles?: number; labels: DropzoneLabels }) {
  const { locale } = useLocale();
  // Group identical rows: "3 × PNG image".
  const groups = new Map<string, { item: DragPreviewItem; n: number }>();
  for (const item of preview) {
    const key = `${item.type}|${item.status}|${item.reason ?? ""}`;
    const g = groups.get(key);
    if (g) g.n++;
    else groups.set(key, { item, n: 1 });
  }
  return (
    <ul data-slot="dropzone-preview" aria-hidden="true" className="flex max-w-full flex-wrap justify-center gap-1.5 pt-1">
      {[...groups.values()].map(({ item, n }) => (
        <li
          key={`${item.type}${item.status}${item.reason}`}
          data-status={item.status}
          className={cn(
            "flex animate-snap-in items-center gap-1 rounded-full border border-border bg-background px-2.5 py-0.5 text-caption font-medium",
            item.status === "reject" ? "border-destructive/40 text-destructive" : "text-foreground",
          )}
        >
          {item.status === "reject" ? <CloseIcon className="size-3" /> : <CheckIcon className="size-3" />}
          {n > 1 && t.groupCount(formatNumber(n, locale))}
          {t.typeName(item.type)}
          {item.status === "reject" && (
            <span className="text-muted-foreground">
              {item.reason === "type"
                ? t.notAccepted(accept ? t.acceptedTypes(accept, locale) : null)
                : t.overLimit(maxFiles === undefined ? "undefined" : formatNumber(maxFiles, locale))}
            </span>
          )}
          {item.status === "unknown" && <span className="text-muted-foreground">{t.checkedOnDrop}</span>}
        </li>
      ))}
    </ul>
  );
}

export interface DropzoneRejectionsProps extends React.ComponentProps<"div"> {
  rejections: FileRejection[];
  onDismiss?: () => void;
  /** Uses rejectedTitle, dismiss and reasons. Defaults in defaultDropzoneLabels. */
  labels?: Partial<DropzoneLabels>;
}

/** Refused files by name, each with its reason. Use it on its own with checkFiles. */
export function DropzoneRejections({ rejections, onDismiss, labels, className, ...props }: DropzoneRejectionsProps) {
  const { locale } = useLocale();
  const t = { ...defaultDropzoneLabels, ...labels };
  return (
    <div
      data-slot="dropzone-rejections"
      className={cn("grid gap-2 rounded-xl border border-destructive/40 bg-destructive/5 p-3 animate-snap-in", className)}
      {...props}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-label text-foreground">
          {t.rejectedTitle(formatNumber(rejections.length, locale), rejections.length)}
        </p>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="h-7 rounded-full px-3 text-caption font-semibold text-muted-foreground pressable focus-ring hover:bg-accent hover:text-foreground pointer-coarse:h-9"
          >
            {t.dismiss}
          </button>
        )}
      </div>
      <ul className="grid gap-1">
        {rejections.map((r, i) => (
          <li key={`${r.file.name}-${i}`} data-reason={r.reason} className="flex gap-2 text-caption">
            <span className="shrink-0 rounded-full bg-destructive px-2 text-caption font-semibold text-destructive-foreground">{t.reasons[r.reason]}</span>

            <span className="min-w-0 text-muted-foreground">{r.message}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
