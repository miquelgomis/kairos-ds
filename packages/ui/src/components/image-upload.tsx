"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatBytes } from "../lib/format.ts";
import { ImageIcon, PlusIcon, StarIcon, TrashIcon } from "../lib/icons.tsx";
import { checkFiles, useFileDrop, type FileRejection, DropzoneRejections } from "./dropzone.tsx";
import { useLocale } from "./locale-provider.tsx";
import { SortableGrid, SortableGridHandle, SortableGridItem, SortableGridItemActions } from "./sortable-grid.tsx";

// ── Object URLs ──────────────────────────────────────────────────────────

/**
 * Preview URLs for File objects. Each file gets one URL, made on first use;
 * URLs of files that leave are revoked after the commit, and all of them on
 * unmount, so previews never leak memory.
 */
export function useObjectUrls(files: readonly (File | Blob | null | undefined)[]) {
  const cache = React.useRef(new Map<Blob, string>());
  const pending = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const get = (file: Blob | null | undefined) => {
    if (!file || typeof URL === "undefined" || typeof URL.createObjectURL !== "function") return undefined;
    let url = cache.current.get(file);
    if (!url) {
      url = URL.createObjectURL(file);
      cache.current.set(file, url);
    }
    return url;
  };
  // Revoke the URLs of files that are gone.
  React.useEffect(() => {
    const live = new Set(files.filter(Boolean) as Blob[]);
    for (const [file, url] of cache.current) {
      if (!live.has(file)) {
        URL.revokeObjectURL(url);
        cache.current.delete(file);
      }
    }
  });
  // Revoke everything on unmount. Deferred, so a Strict Mode remount can keep them.
  React.useEffect(() => {
    clearTimeout(pending.current);
    const map = cache.current;
    return () => {
      pending.current = setTimeout(() => {
        for (const url of map.values()) URL.revokeObjectURL(url);
        map.clear();
      }, 0);
    };
  }, []);
  return get;
}

/** One preview URL for one file or blob; revoked when it changes and on unmount. */
export function useObjectUrl(file: File | Blob | null | undefined) {
  const get = useObjectUrls([file]);
  return get(file);
}

// ── ImageUpload ──────────────────────────────────────────────────────────

export interface ImageUploadItem {
  id: string;
  /** A file just added; previewed through an object URL. */
  file?: File;
  /** An image already stored (a URL). Used when there is no file. */
  src?: string;
  /** Alt text, written by the person. */
  alt: string;
  status?: "idle" | "uploading" | "done" | "error";
  /** 0 to 1, while uploading. */
  progress?: number;
  error?: string;
}

export interface ImageUploadProps extends Omit<React.ComponentProps<"div">, "onChange" | "defaultValue"> {
  value: ImageUploadItem[];
  onChange: (items: ImageUploadItem[]) => void;
  /** Default "image/*". */
  accept?: string;
  maxSize?: number;
  /** Most images. Default 12. */
  maxFiles?: number;
  onFilesRejected?: (rejections: FileRejection[]) => void;
  /** Show an alt text field under each image. Default true. */
  altText?: boolean;
  /** Width over height of the tiles. Default 1. */
  ratio?: number;
  /** Smallest tile width. Default "8.5rem". */
  minItemWidth?: string;
  /** Name of the first image's role. Default "Cover". */
  coverLabel?: string;
  /** Makes ids for new images. Default: crypto.randomUUID or a counter. */
  createId?: () => string;
  disabled?: boolean;
}

let counter = 0;
const defaultId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `image-${++counter}`);

/**
 * Photos for a product, a listing, a post: drop or pick images, see them
 * at once, drag (or use the keyboard) to set the order, make one the cover,
 * write alt text for each. The first image is the cover.
 */
export function ImageUpload({
  value,
  onChange,
  accept = "image/*",
  maxSize,
  maxFiles = 12,
  onFilesRejected,
  altText = true,
  ratio = 1,
  minItemWidth = "8.5rem",
  coverLabel = "Cover",
  createId = defaultId,
  disabled = false,
  className,
  ...props
}: ImageUploadProps) {
  const { locale } = useLocale();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const addRef = React.useRef<HTMLButtonElement>(null);
  const [rejections, setRejections] = React.useState<FileRejection[]>([]);
  const urlOf = useObjectUrls(value.map((i) => i.file));
  const full = value.length >= maxFiles;

  const add = (files: File[]) => {
    if (disabled || files.length === 0) return;
    const { accepted, rejected } = checkFiles(files, { accept, maxSize, maxFiles, count: value.length }, locale);
    if (accepted.length) onChange([...value, ...accepted.map((file) => ({ id: createId(), file, alt: "", status: "idle" as const }))]);
    setRejections(rejected);
    if (rejected.length) onFilesRejected?.(rejected);
    announce(
      [
        accepted.length ? `${accepted.length} ${accepted.length === 1 ? "image" : "images"} added.${value.length === 0 ? " The first is the cover." : ""}` : "",
        rejected.length ? `${rejected.length} not added. ${rejected[0]!.message}` : "",
      ]
        .filter(Boolean)
        .join(" "),
    );
  };

  const drop = useFileDrop({ accept, maxSize, maxFiles, count: value.length, disabled, onDropFiles: add });

  const label = (item: ImageUploadItem, index: number) => item.alt.trim() || item.file?.name || `Image ${index + 1}`;

  const remove = (id: string) => {
    const index = value.findIndex((i) => i.id === id);
    const item = value[index]!;
    const next = value.filter((i) => i.id !== id);
    onChange(next);
    announce(`${label(item, index)} removed.${index === 0 && next[0] ? ` ${label(next[0], 0)} is now the cover.` : ""}`);
    // Focus the neighbour's remove button, else the add tile.
    requestAnimationFrame(() => {
      const neighbour = next[Math.min(index, next.length - 1)];
      const el = neighbour && document.querySelector<HTMLElement>(`[data-image-remove="${CSS.escape(neighbour.id)}"]`);
      (el ?? addRef.current)?.focus();
    });
  };

  const makeCover = (id: string) => {
    const index = value.findIndex((i) => i.id === id);
    if (index <= 0) return;
    const next = [value[index]!, ...value.slice(0, index), ...value.slice(index + 1)];
    onChange(next);
    announce(`${label(value[index]!, index)} is now the cover.`);
  };

  const missingAlt = altText ? value.filter((i) => !i.alt.trim()).length : 0;

  return (
    <div
      data-slot="image-upload"
      data-state={disabled ? "disabled" : drop.state}
      className={cn("grid gap-2 rounded-lg", drop.state !== "idle" && "outline-2 outline-offset-4 outline-dashed", drop.state === "accept" && "outline-foreground", drop.state === "partial" && "outline-warning", drop.state === "reject" && "outline-destructive", className)}
      {...drop.handlers}
      onPaste={(event) => {
        const files = Array.from(event.clipboardData?.files ?? []);
        if (files.length) {
          event.preventDefault();
          add(files);
        }
      }}
      {...props}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple
        disabled={disabled}
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
        onChange={(event) => {
          add(Array.from(event.target.files ?? []));
          event.target.value = "";
        }}
      />
      <SortableGrid
        aria-label="Images"
        items={value}
        onReorder={(next, detail) => {
          onChange(next);
          if (detail.phase === "drop" && detail.to === 0 && detail.from !== 0) announce(`${label(next[0]!, 0)} is now the cover.`);
        }}
        minItemWidth={minItemWidth}
        disabled={disabled}
      >
        {value.map((item, index) => {
          const src = item.file ? urlOf(item.file) : item.src;
          const name = label(item, index);
          return (
            <SortableGridItem
              key={item.id}
              id={item.id}
              label={name}
              ratio={null}
              data-slot="image-upload-item"
              data-cover={index === 0 || undefined}
              data-status={item.status ?? "idle"}
              className="grid content-start overflow-visible border-0 bg-transparent shadow-none"
            >
              <div
                className={cn(
                  "relative overflow-hidden rounded-xl border border-border bg-foreground/15 shadow-xs",
                  // the cover: a 2px foreground outline (emphasis, not colour)
                  index === 0 && "outline-2 outline-offset-2 outline-foreground",
                  item.status === "error" && "border-destructive/60",
                )}
                style={{ aspectRatio: String(ratio) }}
              >
                <SortableGridHandle label={`Reorder ${name}, position ${index + 1}${index === 0 ? `, ${coverLabel.toLowerCase()}` : ""}`}>
                  {src ? (
                    <img src={src} alt="" draggable={false} className="pointer-events-none size-full object-cover" />
                  ) : (
                    <ImageIcon className="m-auto size-6 text-muted-foreground" />
                  )}
                </SortableGridHandle>
                {index === 0 && (
                  <span
                    data-slot="image-upload-cover"
                    className="pointer-events-none absolute bottom-2 start-2 z-[1] animate-snap-in rounded-full bg-foreground px-2 py-0.5 text-caption font-semibold text-background"
                  >
                    {coverLabel}
                  </span>
                )}
                <SortableGridItemActions className="opacity-0 transition-opacity motion-hover group-hover/tile:opacity-100 group-focus-within/tile:opacity-100 pointer-coarse:opacity-100">
                  {index > 0 && (
                    <TileButton label={`Make ${name} the ${coverLabel.toLowerCase()}`} onClick={() => makeCover(item.id)} disabled={disabled}>
                      <StarIcon />
                    </TileButton>
                  )}
                  <TileButton label={`Remove ${name}`} data-image-remove={item.id} onClick={() => remove(item.id)} disabled={disabled}>
                    <TrashIcon />
                  </TileButton>
                </SortableGridItemActions>
                {item.status === "uploading" && (
                  <span
                    role="progressbar"
                    aria-label={`Uploading ${name}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round((item.progress ?? 0) * 100)}
                    className="absolute inset-x-2 bottom-2 z-[1] h-1.5 overflow-hidden rounded-full bg-background/80"
                  >
                    <span className="block h-full origin-left rounded-full bg-foreground transition-[scale] motion-layout rtl:origin-right" style={{ scale: `${item.progress ?? 0} 1` }} />
                  </span>
                )}
                {item.status === "error" && (
                  <span className="absolute inset-x-2 bottom-2 z-[1] truncate rounded-full bg-destructive px-2 py-0.5 text-caption font-medium text-destructive-foreground">
                    {item.error ?? "Upload failed"}
                  </span>
                )}
              </div>
              {altText && (
                <AltField
                  value={item.alt}
                  index={index}
                  fileName={item.file?.name}
                  disabled={disabled}
                  onChange={(alt) => onChange(value.map((i) => (i.id === item.id ? { ...i, alt } : i)))}
                />
              )}
            </SortableGridItem>
          );
        })}
        {!full && (
          <li className="list-none">
            <button
              ref={addRef}
              type="button"
              data-slot="image-upload-add"
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
              style={{ aspectRatio: String(ratio) }}
              className={cn(
                "grid w-full place-content-center justify-items-center gap-1 rounded-xl border-2 border-dashed border-input px-2 text-center text-caption text-muted-foreground",
                "transition-colors motion-hover hover:border-foreground/50 hover:bg-foreground/[0.04] hover:text-foreground focus-ring disabled:opacity-50",
                drop.state === "accept" && "border-solid border-foreground bg-foreground/[0.06] text-foreground",
              )}
            >
              <span aria-hidden="true" className="mb-1 grid size-9 place-content-center rounded-full bg-raised text-foreground">
                <PlusIcon className="size-4" />
              </span>
              <span className="text-label text-foreground">{value.length === 0 ? "Add images" : "Add more"}</span>
              <span className="text-caption">or drop, or paste</span>
            </button>
          </li>
        )}
      </SortableGrid>
      <p data-slot="image-upload-summary" className="flex flex-wrap gap-x-3 gap-y-1 text-caption text-muted-foreground tabular-nums">
        <span>
          {value.length}/{maxFiles} images
        </span>
        {maxSize !== undefined && <span>up to {formatBytes(maxSize, locale)} each</span>}
        {value.length > 1 && <span>first is the {coverLabel.toLowerCase()} · drag to reorder</span>}
        {missingAlt > 0 && <span className="font-semibold text-foreground">{missingAlt} without alt text</span>}
      </p>
      {rejections.length > 0 && <DropzoneRejections rejections={rejections} onDismiss={() => setRejections([])} />}
    </div>
  );
}

function TileButton({ label, className, ...props }: React.ComponentProps<"button"> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "grid size-8 place-content-center rounded-full bg-popover text-foreground shadow-sm pressable focus-ring",
        "hover:bg-raised [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    />
  );
}

function AltField({ value, index, fileName, disabled, onChange }: { value: string; index: number; fileName?: string; disabled?: boolean; onChange: (v: string) => void }) {
  const id = React.useId();
  return (
    <div data-slot="image-upload-alt" className="mt-1.5 grid">
      <label htmlFor={id} className="sr-only">
        Alt text for image {index + 1}
        {fileName ? `, ${fileName}` : ""}
      </label>
      <input
        id={id}
        value={value}
        disabled={disabled}
        placeholder="Describe the image"
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "h-8 w-full min-w-0 rounded-lg border border-transparent bg-transparent px-2 text-caption text-foreground transition-[border-color] motion-hover",
          "placeholder:text-muted-foreground hover:border-input focus-visible:border-ring focus-ring",
        )}
      />
    </div>
  );
}
