"use client";

import { DEFAULT_IMAGE_MAX_SIZE, RASTER_IMAGE_TYPES } from "../lib/files.ts";
import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatBytes, formatNumber } from "../lib/format.ts";
import { ImageIcon, PlusIcon, StarIcon, TrashIcon } from "../lib/icons.tsx";
import { checkFiles, useFileDrop, type DropzoneLabels, type FileRejection, DropzoneRejections } from "./dropzone.tsx";
import { useObjectUrl, useObjectUrls } from "../lib/object-url.ts";
import { useLocale } from "./locale-provider.tsx";
import { SortableGrid, SortableGridHandle, SortableGridItem, SortableGridItemActions } from "./sortable-grid.tsx";

// Object URL hooks live in lib/object-url.ts (AvatarUpload uses them without the sortable grid).
export { useObjectUrl, useObjectUrls };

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

/** Numbers come formatted in the locale (…Text) and raw (n) for plurals. */
export interface ImageUploadLabels {
  /** The first image's role. coverLabel wins. */
  cover: string;
  added: (nText: string, n: number, firstIsCover: boolean) => string;
  notAdded: (nText: string, n: number, firstReason: string) => string;
  /** Name of an image without alt text or file name. */
  fallbackName: (positionText: string) => string;
  removed: (name: string, newCover: string | null) => string;
  nowCover: (name: string) => string;
  list: string;
  reorder: (name: string, positionText: string, isCover: boolean, cover: string) => string;
  makeCover: (name: string, cover: string) => string;
  remove: (name: string) => string;
  uploading: (name: string) => string;
  uploadFailed: string;
  addFirst: string;
  addMore: string;
  addHint: string;
  count: (countText: string, maxText: string) => string;
  sizeLimit: (size: string) => string;
  orderHint: (cover: string) => string;
  missingAlt: (nText: string, n: number) => string;
  altLabel: (positionText: string, fileName?: string) => string;
  altPlaceholder: string;
  /** Sentences of refused files and the rejection list. */
  dropzone?: Partial<DropzoneLabels>;
}

export const defaultImageUploadLabels: ImageUploadLabels = {
  cover: "Cover",
  added: (nText, n, first) => `${nText} ${n === 1 ? "image" : "images"} added.${first ? " The first is the cover." : ""}`,
  notAdded: (nText, _n, first) => `${nText} not added. ${first}`,
  fallbackName: (p) => `Image ${p}`,
  removed: (name, newCover) => `${name} removed.${newCover ? ` ${newCover} is now the cover.` : ""}`,
  nowCover: (name) => `${name} is now the cover.`,
  list: "Images",
  reorder: (name, p, isCover, cover) => `Reorder ${name}, position ${p}${isCover ? `, ${cover.toLowerCase()}` : ""}`,
  makeCover: (name, cover) => `Make ${name} the ${cover.toLowerCase()}`,
  remove: (name) => `Remove ${name}`,
  uploading: (name) => `Uploading ${name}`,
  uploadFailed: "Upload failed",
  addFirst: "Add images",
  addMore: "Add more",
  addHint: "or drop, or paste",
  count: (c, m) => `${c}/${m} images`,
  sizeLimit: (size) => `up to ${size} each`,
  orderHint: (cover) => `first is the ${cover.toLowerCase()} · drag to reorder`,
  missingAlt: (nText) => `${nText} without alt text`,
  altLabel: (p, fileName) => `Alt text for image ${p}${fileName ? `, ${fileName}` : ""}`,
  altPlaceholder: "Describe the image",
};

export interface ImageUploadProps extends Omit<React.ComponentProps<"div">, "onChange" | "defaultValue"> {
  value: ImageUploadItem[];
  onChange: (items: ImageUploadItem[]) => void;
  /**
   * Default: raster images (PNG, JPEG, WebP, GIF, AVIF). SVG is opt-in: it can
   * carry script. The check helps the person choosing; check again on the server.
   */
  accept?: string;
  /** In bytes. Default 20 MB. */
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
  /** Every string, for translation. Defaults in defaultImageUploadLabels. */
  labels?: Partial<ImageUploadLabels>;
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
  accept = RASTER_IMAGE_TYPES,
  maxSize = DEFAULT_IMAGE_MAX_SIZE,
  maxFiles = 12,
  onFilesRejected,
  altText = true,
  ratio = 1,
  minItemWidth = "8.5rem",
  coverLabel: coverLabelProp,
  createId = defaultId,
  disabled = false,
  labels: labelsProp,
  className,
  ...props
}: ImageUploadProps) {
  const { locale } = useLocale();
  const t = { ...defaultImageUploadLabels, ...labelsProp };
  const coverLabel = coverLabelProp ?? t.cover;
  const num = (n: number) => formatNumber(n, locale);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const addRef = React.useRef<HTMLButtonElement>(null);
  const [rejections, setRejections] = React.useState<FileRejection[]>([]);
  const urlOf = useObjectUrls(value.map((i) => i.file));
  const full = value.length >= maxFiles;

  const add = (files: File[]) => {
    if (disabled || files.length === 0) return;
    const { accepted, rejected } = checkFiles(files, { accept, maxSize, maxFiles, count: value.length }, locale, {
      ...(t.dropzone?.acceptedTypes ? { acceptedTypes: t.dropzone.acceptedTypes } : {}),
      ...t.dropzone?.fileCheck,
    });
    if (accepted.length) onChange([...value, ...accepted.map((file) => ({ id: createId(), file, alt: "", status: "idle" as const }))]);
    setRejections(rejected);
    if (rejected.length) onFilesRejected?.(rejected);
    announce(
      [
        accepted.length ? t.added(num(accepted.length), accepted.length, value.length === 0) : "",
        rejected.length ? t.notAdded(num(rejected.length), rejected.length, rejected[0]!.message) : "",
      ]
        .filter(Boolean)
        .join(" "),
    );
  };

  const drop = useFileDrop({ accept, maxSize, maxFiles, count: value.length, disabled, onDropFiles: add });

  const label = (item: ImageUploadItem, index: number) => item.alt.trim() || item.file?.name || t.fallbackName(num(index + 1));

  const remove = (id: string) => {
    const index = value.findIndex((i) => i.id === id);
    const item = value[index]!;
    const next = value.filter((i) => i.id !== id);
    onChange(next);
    announce(t.removed(label(item, index), index === 0 && next[0] ? label(next[0], 0) : null));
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
    announce(t.nowCover(label(value[index]!, index)));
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
        aria-label={t.list}
        items={value}
        onReorder={(next, detail) => {
          onChange(next);
          if (detail.phase === "drop" && detail.to === 0 && detail.from !== 0) announce(t.nowCover(label(next[0]!, 0)));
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
                <SortableGridHandle label={t.reorder(name, num(index + 1), index === 0, coverLabel)}>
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
                    <TileButton label={t.makeCover(name, coverLabel)} onClick={() => makeCover(item.id)} disabled={disabled}>
                      <StarIcon />
                    </TileButton>
                  )}
                  <TileButton label={t.remove(name)} data-image-remove={item.id} onClick={() => remove(item.id)} disabled={disabled}>
                    <TrashIcon />
                  </TileButton>
                </SortableGridItemActions>
                {item.status === "uploading" && (
                  <span
                    role="progressbar"
                    aria-label={t.uploading(name)}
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
                    {item.error ?? t.uploadFailed}
                  </span>
                )}
              </div>
              {altText && (
                <AltField
                  value={item.alt}
                  label={t.altLabel(num(index + 1), item.file?.name)}
                  placeholder={t.altPlaceholder}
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
              <span className="text-label text-foreground">{value.length === 0 ? t.addFirst : t.addMore}</span>
              <span className="text-caption">{t.addHint}</span>
            </button>
          </li>
        )}
      </SortableGrid>
      <p data-slot="image-upload-summary" className="flex flex-wrap gap-x-3 gap-y-1 text-caption text-muted-foreground tabular-nums">
        <span>{t.count(num(value.length), num(maxFiles))}</span>
        {maxSize !== undefined && <span>{t.sizeLimit(formatBytes(maxSize, locale))}</span>}
        {value.length > 1 && <span>{t.orderHint(coverLabel)}</span>}
        {missingAlt > 0 && <span className="font-semibold text-foreground">{t.missingAlt(num(missingAlt), missingAlt)}</span>}
      </p>
      {rejections.length > 0 && <DropzoneRejections rejections={rejections} labels={t.dropzone} onDismiss={() => setRejections([])} />}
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

function AltField({ value, label, placeholder, disabled, onChange }: { value: string; label: string; placeholder: string; disabled?: boolean; onChange: (v: string) => void }) {
  const id = React.useId();
  return (
    <div data-slot="image-upload-alt" className="mt-1.5 grid">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        id={id}
        value={value}
        disabled={disabled}
        placeholder={placeholder}

        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "h-8 w-full min-w-0 rounded-lg border border-transparent bg-transparent px-2 text-caption text-foreground transition-[border-color] motion-hover",
          "placeholder:text-muted-foreground hover:border-input focus-visible:border-ring focus-ring",
        )}
      />
    </div>
  );
}
