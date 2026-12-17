"use client";

import { matchesAccept, RASTER_IMAGE_TYPES } from "../lib/files.ts";
import * as React from "react";
import { Crosshair, ImagePlus, Images, Replace, Trash2 } from "lucide-react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { Button } from "./button.tsx";
import { Input } from "./input.tsx";
import { Field, FieldDescription, FieldLabel } from "./field.tsx";
import { formatPercent } from "../lib/format.ts";
import { useLocale } from "./locale-provider.tsx";

export interface CoverImagePickerLabels {
  notImage: string;
  uploadError: string;
  uploaded: string;
  uploadFailed: string;
  dropPrompt: string;
  upload: string;
  browse: string;
  hint: string;
  uploading: string;
  /** Focal point button; x and y come formatted as percentages in the locale. */
  focalPoint: (x: string, y: string) => string;
  focalHint: string;
  altMissing: string;
  done: string;
  focalButton: string;
  replace: string;
  library: string;
  removed: string;
  remove: string;
  crops: string;
  square: string;
  portrait: string;
  card: string;
  altText: string;
  altPlaceholder: string;
  altDescription: string;
  caption: string;
  captionPlaceholder: string;
  credit: string;
  creditPlaceholder: string;
}

export const defaultCoverImagePickerLabels: CoverImagePickerLabels = {
  notImage: "That file is not an image.",
  uploadError: "Upload failed. Try again.",
  uploaded: "Cover image uploaded",
  uploadFailed: "Cover image upload failed",
  dropPrompt: "Drop an image, or",
  upload: "Upload cover",
  browse: "Choose from library",
  hint: "Wide images work best, at least 1600 px across.",
  uploading: "Uploading cover",
  focalPoint: (x, y) =>
    `Focal point, ${x} across, ${y} down. Use the arrow keys to move it.`,
  focalHint: "Click or drag to the subject",
  altMissing: "Alt text missing",
  done: "Done",
  focalButton: "Focal point",
  replace: "Replace",
  library: "Library",
  removed: "Cover image removed",
  remove: "Remove",
  crops: "How crops look",
  square: "Square",
  portrait: "Portrait",
  card: "Card",
  altText: "Alt text",
  altPlaceholder: "What the image shows",
  altDescription:
    "Read aloud by screen readers and shown when the image cannot load.",
  caption: "Caption",
  captionPlaceholder: "Morning light over the harbour",
  credit: "Credit",
  creditPlaceholder: "Photo: Ana López",
};

export interface CoverImageValue {
  src: string;
  alt: string;
  /** Horizontal focal point, 0 (left) to 1 (right). Crops keep it in frame. */
  focalX: number;
  /** Vertical focal point, 0 (top) to 1 (bottom). */
  focalY: number;
  caption?: string;
  /** Photographer or source: "Photo: Ana López / Unsplash". */
  credit?: string;
}

export interface CoverImagePickerProps
  extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  value?: CoverImageValue | null;
  defaultValue?: CoverImageValue | null;
  onValueChange?: (value: CoverImageValue | null) => void;
  /** Store the file and resolve with its URL. Report progress (0 to 1) if you can. */
  onUpload?: (
    file: File,
    options: { onProgress: (fraction: number) => void }
  ) => Promise<string>;
  /** Open your media library or a stock photo search; call onValueChange with the pick. */
  onBrowse?: () => void;
  /** Label of the browse button. Default "Choose from library". */
  browseLabel?: string;
  /** Width over height of the main preview. Default 16 / 9. */
  ratio?: number;
  /** Show small crops (square, portrait) so the focal point's effect is visible. Default true. */
  cropPreviews?: boolean;
  /** Show caption and credit fields. Default true. */
  showCaption?: boolean;
  disabled?: boolean;
  /** Every string, for translation. browseLabel wins over labels.browse. Defaults in defaultCoverImagePickerLabels. */
  labels?: Partial<CoverImagePickerLabels>;
}

const pct = (n: number) => `${Math.round(n * 100)}%`;
const clamp = (n: number) => Math.min(1, Math.max(0, n));

/**
 * The cover (feature) image of a post: upload, drop or pick from a library,
 * set the focal point so every crop keeps the subject, write alt text and a
 * credit, replace or remove.
 */
export function CoverImagePicker({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  onUpload,
  onBrowse,
  browseLabel,
  ratio = 16 / 9,
  cropPreviews = true,
  showCaption = true,
  disabled = false,
  labels: labelsProp,
  className,
  ...props
}: CoverImagePickerProps) {
  const t = { ...defaultCoverImagePickerLabels, ...labelsProp };
  const { locale } = useLocale();
  const pctText = (n: number) =>
    formatPercent(n, locale, { maximumFractionDigits: 0 });
  const [internal, setInternal] = React.useState<CoverImageValue | null>(
    defaultValue
  );
  const value = valueProp !== undefined ? valueProp : internal;
  const set = (next: CoverImageValue | null) => {
    if (valueProp === undefined) setInternal(next);
    onValueChange?.(next);
  };
  const inputRef = React.useRef<HTMLInputElement>(null);
  const frameRef = React.useRef<HTMLDivElement>(null);
  const [progress, setProgress] = React.useState<number | null>(null);
  const [preview, setPreview] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [focusing, setFocusing] = React.useState(false);
  const [dragOver, setDragOver] = React.useState(false);
  // The value as of now and which upload is the latest: a slow upload must not undo an alt typed, a
  // Remove pressed, or a newer replacement made while it ran.
  const valueRef = React.useRef(value);
  valueRef.current = value;
  const uploadSeq = React.useRef(0);
  const focalButtonRef = React.useRef<HTMLButtonElement>(null);
  if (disabled && focusing) setFocusing(false);

  const take = async (file: File | undefined) => {
    if (!file || matchesAccept(file, RASTER_IMAGE_TYPES) !== true) {
      if (file) setError(t.notImage);
      return;
    }
    setError(null);
    const local = URL.createObjectURL(file);
    if (!onUpload) {
      set({
        src: local,
        alt: value?.alt ?? "",
        focalX: 0.5,
        focalY: 0.5,
        caption: value?.caption,
        credit: value?.credit,
      });
      return;
    }
    const seq = ++uploadSeq.current;
    const latest = () => seq === uploadSeq.current;
    setPreview(local);
    setProgress(0);
    try {
      const src = await onUpload(file, {
        onProgress: (f) => latest() && setProgress(clamp(f)),
      });
      if (!latest()) return;
      const now = valueRef.current;
      set({
        src,
        alt: now?.alt ?? "",
        focalX: 0.5,
        focalY: 0.5,
        caption: now?.caption,
        credit: now?.credit,
      });
      announce(t.uploaded);
    } catch (reason) {
      if (!latest()) return;
      setError(reason instanceof Error ? reason.message : t.uploadError);
      announce(t.uploadFailed, "assertive");
    } finally {
      if (latest()) {
        setProgress(null);
        setPreview(null);
      }
      URL.revokeObjectURL(local);
    }
  };

  const moveFocal = (x: number, y: number) =>
    !disabled && value && set({ ...value, focalX: clamp(x), focalY: clamp(y) });
  const pointTo = (clientX: number, clientY: number) => {
    const r = frameRef.current?.getBoundingClientRect();
    if (!r || !value) return;
    moveFocal((clientX - r.left) / r.width, (clientY - r.top) / r.height);
  };

  const fileInput = (
    <input
      ref={inputRef}
      type="file"
      accept={RASTER_IMAGE_TYPES}
      hidden
      tabIndex={-1}
      aria-hidden="true"
      onChange={(event) => {
        void take(event.target.files?.[0]);
        event.target.value = "";
      }}
    />
  );

  // While a replacement uploads, its local preview shows, not the image it replaces.
  const src = preview ?? value?.src ?? null;

  if (!src) {
    return (
      <div
        data-slot="cover-image-picker"
        data-state="empty"
        className={cn("grid gap-2", className)}
        {...props}
      >
        <div
          data-slot="cover-image-picker-dropzone"
          data-drag-over={dragOver || undefined}
          className={cn(
            "grid w-full min-w-0 place-items-center gap-3 rounded-2xl border-2 border-dashed border-border p-6 text-center transition-colors motion-hover",
            "data-drag-over:border-foreground data-drag-over:bg-foreground/5"
          )}
          style={{ aspectRatio: String(ratio) }}
          onDragOver={(event) => {
            if (disabled) return;
            event.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragOver(false);
            if (!disabled) void take(event.dataTransfer.files[0]);
          }}
        >
          <div className="grid justify-items-center gap-3">
            <ImagePlus
              aria-hidden
              strokeWidth={1.75}
              className="size-6 text-muted-foreground"
            />
            <p className="text-body-sm text-muted-foreground">
              {t.dropPrompt}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={disabled}
                onClick={() => inputRef.current?.click()}
              >
                {t.upload}
              </Button>
              {onBrowse ? (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={disabled}
                  onClick={onBrowse}
                >
                  <Images aria-hidden strokeWidth={1.75} />
                  {browseLabel ?? t.browse}
                </Button>
              ) : null}
            </div>
            <p className="text-caption text-muted-foreground">
              {t.hint}
            </p>
          </div>
        </div>
        {error ? (
          <p role="alert" className="text-body-sm text-destructive">
            {error}
          </p>
        ) : null}
        {fileInput}
      </div>
    );
  }

  const focalX = value?.focalX ?? 0.5;
  const focalY = value?.focalY ?? 0.5;
  const position = `${pct(focalX)} ${pct(focalY)}`;
  const missingAlt = value && !value.alt.trim();

  return (
    <div
      data-slot="cover-image-picker"
      data-state={
        progress !== null ? "uploading" : focusing ? "focal" : "ready"
      }
      className={cn("grid gap-3", className)}
      {...props}
    >
      <div
        ref={frameRef}
        data-slot="cover-image-picker-frame"
        className={cn(
          "relative overflow-hidden rounded-2xl bg-foreground/5",
          focusing && "cursor-crosshair"
        )}
        style={{ aspectRatio: String(ratio) }}
        onPointerDown={(event) => {
          if (!focusing) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          pointTo(event.clientX, event.clientY);
        }}
        onPointerMove={(event) => {
          if (focusing && event.buttons === 1)
            pointTo(event.clientX, event.clientY);
        }}
      >
        <img
          src={src}
          alt={value?.alt ?? ""}
          draggable={false}
          className={cn(
            "size-full object-cover select-none",
            progress !== null && "opacity-60"
          )}
          style={{ objectPosition: position }}
        />
        {progress !== null ? (
          <div
            role="progressbar"
            aria-label={t.uploading}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
            className="absolute inset-x-4 bottom-4 h-1.5 overflow-hidden rounded-full bg-foreground/15"
          >
            <div
              className="h-full rounded-full bg-foreground transition-[width] motion-layout"
              style={{ width: `${Math.max(4, progress * 100)}%` }}
            />
          </div>
        ) : null}
        {focusing && value ? (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-ink/30"
            />
            <button
              type="button"
              data-slot="cover-image-picker-focal"
              autoFocus
              aria-label={t.focalPoint(pctText(focalX), pctText(focalY))}
              className="absolute grid size-10 place-items-center rounded-full border-2 border-ink-foreground bg-ink/40 text-ink-foreground shadow-sm focus-ring [&_svg]:size-5"
              style={{
                left: `calc(${pct(focalX)} - 1.25rem)`,
                top: `calc(${pct(focalY)} - 1.25rem)`,
              }}
              onKeyDown={(event) => {
                const step = event.shiftKey ? 0.1 : 0.02;
                const moves: Record<string, [number, number]> = {
                  ArrowLeft: [-step, 0],
                  ArrowRight: [step, 0],
                  ArrowUp: [0, -step],
                  ArrowDown: [0, step],
                };
                const m = moves[event.key];
                if (m) {
                  event.preventDefault();
                  moveFocal(focalX + m[0], focalY + m[1]);
                } else if (event.key === "Enter" || event.key === "Escape") {
                  event.preventDefault();
                  setFocusing(false);
                  // The handle goes away: focus returns to the button that opened it, never to <body>.
                  requestAnimationFrame(() => focalButtonRef.current?.focus());
                }
              }}
            >
              <Crosshair aria-hidden strokeWidth={1.75} />
            </button>
            <p className="pointer-events-none absolute inset-x-0 top-3 text-center text-caption font-semibold text-ink-foreground">
              {t.focalHint}
            </p>
          </>
        ) : null}
        {missingAlt && !focusing ? (
          <span className="absolute bottom-3 left-3 rounded-full bg-warning px-2.5 py-1 text-caption font-semibold text-warning-foreground">
            {t.altMissing}
          </span>
        ) : null}
      </div>

      {value ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={focusing ? "secondary" : "outline"}
            aria-pressed={focusing}
            disabled={disabled}
            ref={focalButtonRef}
            onClick={() => setFocusing((f) => !f)}
          >
            <Crosshair aria-hidden strokeWidth={1.75} />
            {focusing ? t.done : t.focalButton}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
          >
            <Replace aria-hidden strokeWidth={1.75} />
            {t.replace}
          </Button>
          {onBrowse ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={disabled}
              onClick={onBrowse}
            >
              <Images aria-hidden strokeWidth={1.75} />
              {t.library}
            </Button>
          ) : null}
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="ms-auto text-destructive hover:bg-destructive/10 hover:text-destructive"
            disabled={disabled}
            onClick={() => {
              // A Remove wins over an upload still running.
              uploadSeq.current++;
              setProgress(null);
              setPreview(null);
              set(null);
              setFocusing(false);
              announce(t.removed);
            }}
          >
            <Trash2 aria-hidden strokeWidth={1.75} />
            {t.remove}
          </Button>
        </div>
      ) : null}

      {value && cropPreviews ? (
        <div
          data-slot="cover-image-picker-crops"
          aria-label={t.crops}
          role="group"
          className="flex items-end gap-3"
        >
          {[
            { key: "square", label: t.square, r: 1, w: "w-16" },
            { key: "portrait", label: t.portrait, r: 4 / 5, w: "w-14" },
            { key: "card", label: t.card, r: 3 / 2, w: "w-24" },
          ].map((c) => (
            <figure key={c.key} className="grid gap-1">
              <img
                src={src}
                alt=""
                className={cn("rounded-lg object-cover", c.w)}
                style={{ aspectRatio: String(c.r), objectPosition: position }}
              />
              <figcaption className="text-caption text-muted-foreground">
                {c.label}
              </figcaption>
            </figure>
          ))}
        </div>
      ) : null}

      {value ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field invalid={false} className="sm:col-span-2">
            <FieldLabel>{t.altText}</FieldLabel>
            <Input
              value={value.alt}
              disabled={disabled}
              placeholder={t.altPlaceholder}
              onChange={(event) => set({ ...value, alt: event.target.value })}
            />
            <FieldDescription>
              {t.altDescription}
            </FieldDescription>
          </Field>
          {showCaption ? (
            <>
              <Field>
                <FieldLabel>{t.caption}</FieldLabel>
                <Input
                  value={value.caption ?? ""}
                  disabled={disabled}
                  placeholder={t.captionPlaceholder}
                  onChange={(event) =>
                    set({ ...value, caption: event.target.value })
                  }
                />
              </Field>
              <Field>
                <FieldLabel>{t.credit}</FieldLabel>
                <Input
                  value={value.credit ?? ""}
                  disabled={disabled}
                  placeholder={t.creditPlaceholder}

                  onChange={(event) =>
                    set({ ...value, credit: event.target.value })
                  }
                />
              </Field>
            </>
          ) : null}
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="text-body-sm text-destructive">
          {error}
        </p>
      ) : null}
      {fileInput}
    </div>
  );
}
