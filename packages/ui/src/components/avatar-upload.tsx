"use client";

import { DEFAULT_IMAGE_MAX_SIZE, RASTER_IMAGE_TYPES } from "../lib/files.ts";
import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { ImageIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { checkFiles, useFileDrop, type FileCheckMessages, type FileRejection } from "./dropzone.tsx";
import { formatPercent } from "../lib/format.ts";

import { useObjectUrl } from "../lib/object-url.ts";
import { useLocale } from "./locale-provider.tsx";
import { Slider } from "./slider.tsx";

export interface CropArea {
  /** Source rectangle in the image's own pixels. */
  x: number;
  y: number;
  size: number;
}

/** Draws the crop to a square canvas and returns it as a Blob. */
export async function cropImage(
  image: HTMLImageElement,
  area: CropArea,
  options: { size?: number; type?: string; quality?: number } = {},
): Promise<Blob | null> {
  const { size = 512, type = "image/png", quality = 0.92 } = options;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, area.x, area.y, area.size, area.size, 0, 0, size, size);
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

export interface AvatarUploadLabels {
  /** Accessible name of the picture. The label prop wins. */
  picture: string;
  /** The picture's name when there is none. */
  none: (label: string) => string;
  loaded: string;
  cancelled: string;
  updated: string;
  removed: string;
  replace: string;
  upload: string;
  remove: string;
  dropReject: string;
  dropAccept: string;
  dropHint: string;
  cropArea: string;
  framing: string;
  framingHint: string;
  zoom: string;
  cancel: string;
  apply: string;
  /** The file passed the type and size checks but is not an image the browser can open. */
  unreadable: (name: string) => string;
  /** Sentences of refused files (see checkFiles). */
  fileCheck?: Partial<FileCheckMessages>;
}

export const defaultAvatarUploadLabels: AvatarUploadLabels = {
  picture: "Profile picture",
  none: (label) => `${label}: none`,
  loaded: "Image loaded. Move and zoom it to frame your picture, then apply.",
  cancelled: "Cancelled. The picture did not change.",
  updated: "Picture updated.",
  removed: "Picture removed.",
  replace: "Replace",
  upload: "Upload picture",
  remove: "Remove",
  dropReject: "This file can't be used",
  dropAccept: "Release to use this image",
  dropHint: "Drop or paste an image too",
  cropArea: "crop area",
  framing: "Picture framing",
  framingHint: "Drag or use the arrow keys to move. Zoom with the slider or + and −.",
  zoom: "Zoom",
  cancel: "Cancel",
  apply: "Apply",
  unreadable: (name) => `${name} can't be opened as an image. Try another file.`,
};

export interface AvatarUploadProps extends Omit<React.ComponentProps<"div">, "onChange" | "defaultValue"> {
  /** The current picture's URL. */
  src?: string;
  /** Called with the cropped image, or null when the picture is removed. */
  onChange: (blob: Blob | null) => void;
  /** Shown when there is no picture: initials or an icon. */
  fallback?: React.ReactNode;
  shape?: "circle" | "square";
  /** Preview size in px. Default 72. */
  size?: number;
  /** Side of the output image in px. Default 512. */
  outputSize?: number;
  /** Output MIME type. Default "image/png"; "image/webp" or "image/jpeg" are smaller. */
  outputType?: string;
  /**
   * Default: raster images (PNG, JPEG, WebP, GIF, AVIF). SVG is opt-in: it can
   * carry script. The check helps the person choosing; check again on the server.
   */
  accept?: string;
  /** In bytes. Default 20 MB. */
  maxSize?: number;
  onFilesRejected?: (rejections: FileRejection[]) => void;
  /** Accessible name of the picture. Default "Profile picture". */
  label?: string;
  disabled?: boolean;
  /** Every string, for translation. label still wins over labels.picture. Defaults in defaultAvatarUploadLabels. */
  labels?: Partial<AvatarUploadLabels>;
}

const MAX_ZOOM = 4;

/**
 * A profile picture: pick, drop or paste an image, then frame it. Drag the
 * image (or use the arrow keys) to move it, the slider (or + and −) to
 * zoom; Apply crops it on a canvas and hands back a Blob.
 */
export function AvatarUpload({
  src,
  onChange,
  fallback,
  shape = "circle",
  size = 72,
  outputSize = 512,
  outputType = "image/png",
  accept = RASTER_IMAGE_TYPES,
  maxSize = DEFAULT_IMAGE_MAX_SIZE,
  onFilesRejected,
  label: labelProp,
  disabled = false,
  labels: labelsProp,
  className,
  ...props
}: AvatarUploadProps) {
  const { locale } = useLocale();
  const t = { ...defaultAvatarUploadLabels, ...labelsProp };
  const label = labelProp ?? t.picture;
  const inputRef = React.useRef<HTMLInputElement>(null);
  const chooseRef = React.useRef<HTMLButtonElement>(null);
  const [file, setFile] = React.useState<File | null>(null);
  const [result, setResult] = React.useState<Blob | null>(null);
  const [removed, setRemoved] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const resultUrl = useObjectUrl(result);
  const shown = removed ? undefined : (resultUrl ?? src);

  // A new src from outside wins over the local preview.
  const [prevSrc, setPrevSrc] = React.useState(src);
  if (src !== prevSrc) {
    setPrevSrc(src);
    setResult(null);
    setRemoved(false);
  }

  const pick = (files: File[]) => {
    if (disabled || files.length === 0) return;
    const { accepted, rejected } = checkFiles(files.slice(0, 1), { accept, maxSize, multiple: false }, locale, t.fileCheck);
    if (rejected.length) {
      setError(rejected[0]!.message);
      onFilesRejected?.(rejected);
      announce(rejected[0]!.message);
      return;
    }
    setError(null);
    setFile(accepted[0]!);
    announce(t.loaded);
  };

  const drop = useFileDrop({ accept, maxSize, multiple: false, disabled, onDropFiles: pick });
  const radius = shape === "circle" ? "rounded-full" : "rounded-2xl";

  return (
    <div
      data-slot="avatar-upload"
      data-state={file ? "editing" : drop.state !== "idle" ? drop.state : shown ? "filled" : "empty"}
      className={cn("grid gap-3", className)}
      {...drop.handlers}
      onPaste={(event) => {
        const files = Array.from(event.clipboardData?.files ?? []);
        if (files.length) {
          event.preventDefault();
          pick(files);
        }
      }}
      {...props}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
        disabled={disabled}
        onChange={(event) => {
          pick(Array.from(event.target.files ?? []));
          event.target.value = "";
        }}
      />
      {file ? (
        <AvatarCropper
          file={file}
          shape={shape}
          outputSize={outputSize}
          outputType={outputType}
          labels={t}
          onCancel={() => {
            setFile(null);
            announce(t.cancelled);
            requestAnimationFrame(() => chooseRef.current?.focus());
          }}
          onError={() => {
            // A file that passes the checks but does not decode: close the editor and say so, like a refused file.
            const message = t.unreadable(file.name);
            setFile(null);
            setError(message);
            onFilesRejected?.([{ file, reason: "type", message }]);
            announce(message);
            requestAnimationFrame(() => chooseRef.current?.focus());
          }}
          onApply={(blob) => {
            setFile(null);
            setResult(blob);
            setRemoved(false);
            onChange(blob);
            announce(t.updated);
            requestAnimationFrame(() => chooseRef.current?.focus());
          }}
        />
      ) : (
        <div className="flex items-center gap-4">
          <span
            data-slot="avatar-upload-preview"
            role="img"
            aria-label={shown ? label : t.none(label)}
            className={cn(
              "grid shrink-0 place-content-center overflow-hidden bg-raised text-foreground [&_svg]:shrink-0 [&_[data-icon]]:shrink-0",
              radius,
              drop.state === "accept" && "outline-2 outline-offset-2 outline-foreground",
              drop.state === "reject" && "outline-2 outline-offset-2 outline-destructive",
            )}
            style={{ width: size, height: size }}
          >
            {shown ? <img src={shown} alt="" className="size-full object-cover" /> : (fallback ?? <ImageIcon className="size-5" />)}
          </span>
          <div className="grid gap-1.5">
            <div className="flex flex-wrap gap-2">
              <Button ref={chooseRef} type="button" size="sm" variant="secondary" disabled={disabled} onClick={() => inputRef.current?.click()}>
                {shown ? t.replace : t.upload}
              </Button>
              {shown && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={disabled}
                  onClick={() => {
                    setResult(null);
                    setRemoved(true);
                    onChange(null);
                    announce(t.removed);
                    chooseRef.current?.focus();
                  }}
                >
                  {t.remove}
                </Button>
              )}
            </div>
            <p className="text-caption text-muted-foreground">
              {drop.state === "reject" ? t.dropReject : drop.state !== "idle" ? t.dropAccept : t.dropHint}
            </p>
          </div>
        </div>
      )}
      {error && (
        <p data-slot="avatar-upload-error" role="alert" className="text-caption font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

interface CropperProps {
  file: File;
  shape: "circle" | "square";
  outputSize: number;
  outputType: string;
  onCancel: () => void;
  onApply: (blob: Blob) => void;
  /** The image did not decode. */
  onError: () => void;
  labels: AvatarUploadLabels;
}

function AvatarCropper({ file, shape, outputSize, outputType, onCancel, onApply, onError, labels: t }: CropperProps) {
  const { locale } = useLocale();
  const url = useObjectUrl(file);
  const imgRef = React.useRef<HTMLImageElement>(null);
  const viewRef = React.useRef<HTMLDivElement>(null);
  const [natural, setNatural] = React.useState<{ w: number; h: number } | null>(null);
  const [view, setView] = React.useState(240);
  const [zoom, setZoom] = React.useState(1);
  // Centre of the viewport, in image pixels.
  const [center, setCenter] = React.useState<{ x: number; y: number } | null>(null);
  const [busy, setBusy] = React.useState(false);
  const drag = React.useRef<{ x: number; y: number; cx: number; cy: number } | null>(null);
  const hintId = React.useId();

  React.useLayoutEffect(() => {
    const el = viewRef.current;
    if (el?.clientWidth) setView(el.clientWidth);
    // After the file picker closes the browser restores focus; take it on the next frame.
    const id = requestAnimationFrame(() => el?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(id);
  }, []);

  const base = natural ? Math.max(view / natural.w, view / natural.h) : 1;
  const scale = base * zoom;
  // Visible half-side in image pixels; the centre must keep the viewport covered.
  const clamp = (c: { x: number; y: number }, z = zoom) => {
    if (!natural) return c;
    const half = view / (base * z) / 2;
    return {
      x: Math.min(natural.w - half, Math.max(half, c.x)),
      y: Math.min(natural.h - half, Math.max(half, c.y)),
    };
  };
  const c = center ?? (natural ? { x: natural.w / 2, y: natural.h / 2 } : { x: 0, y: 0 });

  const setZoomClamped = (z: number) => {
    const next = Math.min(MAX_ZOOM, Math.max(1, z));
    setZoom(next);
    setCenter(clamp(c, next));
  };
  const pan = (dx: number, dy: number) => setCenter(clamp({ x: c.x - dx / scale, y: c.y - dy / scale }));

  const apply = async () => {
    const img = imgRef.current;
    if (!img || !natural) return;
    setBusy(true);
    const side = view / scale;
    const blob = await cropImage(img, { x: c.x - side / 2, y: c.y - side / 2, size: side }, { size: outputSize, type: outputType });
    setBusy(false);
    // Without a 2D canvas (some test and server environments) the original file is the best we can return.
    onApply(blob ?? file);
  };

  return (
    <div data-slot="avatar-upload-editor" className="grid w-full max-w-72 gap-3">
      <div
        ref={viewRef}
        tabIndex={0}
        role="group"
        aria-roledescription={t.cropArea}
        aria-label={t.framing}
        aria-describedby={hintId}
        data-slot="avatar-upload-crop"
        onKeyDown={(event) => {
          const step = event.shiftKey ? 40 : 10;
          const keys: Record<string, () => void> = {
            ArrowLeft: () => pan(step, 0),
            ArrowRight: () => pan(-step, 0),
            ArrowUp: () => pan(0, step),
            ArrowDown: () => pan(0, -step),
            "+": () => setZoomClamped(zoom + 0.1),
            "=": () => setZoomClamped(zoom + 0.1),
            "-": () => setZoomClamped(zoom - 0.1),
            Enter: () => void apply(),
            Escape: onCancel,
          };
          const fn = keys[event.key];
          if (fn) {
            event.preventDefault();
            fn();
          }
        }}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture?.(event.pointerId);
          drag.current = { x: event.clientX, y: event.clientY, cx: c.x, cy: c.y };
        }}
        onPointerMove={(event) => {
          const d = drag.current;
          if (!d) return;
          setCenter(clamp({ x: d.cx - (event.clientX - d.x) / scale, y: d.cy - (event.clientY - d.y) / scale }));
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        onWheel={(event) => {
          if (event.ctrlKey || event.metaKey) setZoomClamped(zoom - event.deltaY * 0.01);
        }}
        className="relative aspect-square w-full cursor-move touch-none overflow-hidden rounded-2xl bg-foreground/15 select-none focus-ring"
      >
        {url && (
          <img
            ref={imgRef}
            src={url}
            alt=""
            draggable={false}
            onLoad={(e) => setNatural({ w: e.currentTarget.naturalWidth || 1, h: e.currentTarget.naturalHeight || 1 })}
            onError={onError}
            className="pointer-events-none absolute top-0 left-0 max-w-none origin-top-left"
            style={
              natural
                ? {
                    width: natural.w,
                    height: natural.h,
                    transform: `translate(${view / 2 - c.x * scale}px, ${view / 2 - c.y * scale}px) scale(${scale})`,
                  }
                : { opacity: 0 }
            }
          />
        )}
        {/* The frame: everything outside it is dimmed, so the crop reads at a glance. */}
        <span
          aria-hidden="true"
          className={cn("pointer-events-none absolute inset-0 border border-background/70", shape === "circle" ? "rounded-full" : "rounded-2xl")}
          style={{ boxShadow: "0 0 0 100vmax color-mix(in oklch, var(--color-background) 55%, transparent)" }}
        />
      </div>
      <p id={hintId} className="text-caption text-muted-foreground">
        {t.framingHint}
      </p>
      <Slider
        aria-label={t.zoom}
        min={1}
        max={MAX_ZOOM}
        step={0.01}
        value={[zoom]}
        onValueChange={([z]) => setZoomClamped(z ?? 1)}
        formatValue={(z) => formatPercent(z, locale, { maximumFractionDigits: 0 })}
      />
      <div className="flex justify-end gap-2">
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          {t.cancel}
        </Button>
        <Button type="button" size="sm" pending={busy} disabled={!natural} onClick={() => void apply()}>
          {t.apply}
        </Button>
      </div>
    </div>
  );
}
