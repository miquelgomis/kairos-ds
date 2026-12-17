"use client";

import { matchesAccept, RASTER_IMAGE_TYPES } from "../lib/files.ts";
import * as React from "react";
import {
  Node as TiptapNode,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  mergeAttributes,
  type ReactNodeViewProps,
} from "@tiptap/react";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ImageUp,
  Replace,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { sanitizeImageSrc } from "../lib/url.ts";
import { popoverSurface } from "../lib/surface.ts";
import { Button } from "./button.tsx";
import { Checkbox } from "./checkbox.tsx";
import { Input } from "./input.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.tsx";
import { Textarea } from "./textarea.tsx";
import {
  getEditorLabels,
  queueUpload,
  sanitizeUrl,
  takeQueuedUpload,
} from "./rich-text-editor.tsx";

export interface ImageUploadResult {
  src: string;
  alt?: string;
}

/** Store the file and resolve with its public URL. Report progress (0 to 1) if you can. */
export type ImageUploadHandler = (
  file: File,
  options: { onProgress: (fraction: number) => void; signal: AbortSignal }
) => Promise<string | ImageUploadResult>;

export type ImageBlockSize = "small" | "medium" | "large";
export type ImageBlockAlign = "left" | "center" | "right";

export interface EditorImageBlockLabels {
  upload: string;
  imageAddress: string;
  /** Shown when the typed image address can't be used. */
  invalidImageUrl: string;
  /** Link placeholder when there is also an upload button. */
  pasteLinkAlt: string;
  pasteLink: string;
  add: string;
  cancel: string;
  noImage: string;
  uploading: string;
  retry: string;
  toolbar: string;
  /** The letter on each size button. */
  sizeShort: Record<ImageBlockSize, string>;
  /** Screen-reader text after the size letter. */
  sizeSuffix: string;
  align: (align: ImageBlockAlign) => string;
  replace: string;
  remove: string;
  addAlt: string;
  decorative: string;
  altText: string;
  markedDecorative: string;
  altSaved: string;
  altPlaceholder: string;
  altHint: string;
  decorativeOption: string;
  save: string;
  caption: string;
  captionPlaceholder: string;
  /** Announcements and the fallback error of the imageBlock node. */
  uploaded: string;
  uploadFailed: string;
  uploadError: string;
}

export const defaultEditorImageBlockLabels: EditorImageBlockLabels = {
  upload: "Upload image",
  imageAddress: "Image address",
  invalidImageUrl: "Enter a full image address, like example.com/photo.jpg",
  pasteLinkAlt: "or paste an image link",
  pasteLink: "Paste an image link",
  add: "Add",
  cancel: "Cancel",
  noImage: "No image",
  uploading: "Uploading image",
  retry: "Retry",
  toolbar: "Image",
  sizeShort: { small: "S", medium: "M", large: "L" },
  sizeSuffix: " size",
  align: (a) => `Align ${a}`,
  replace: "Replace image",
  remove: "Remove image",
  addAlt: "Add alt text",
  decorative: "Decorative",
  altText: "Alt text",
  markedDecorative: "Marked as decorative",
  altSaved: "Alt text saved",
  altPlaceholder: "A red bicycle leaning on a blue door",
  altHint: "Describe what the image shows for people who cannot see it.",
  decorativeOption: "Decorative, screen readers skip it",
  save: "Save",
  caption: "Caption",
  captionPlaceholder: "Add a caption",
  uploaded: "Image uploaded",
  uploadFailed: "Image upload failed",
  uploadError: "Upload failed",
};

export interface ImageBlockAttrs {
  src: string | null;
  alt: string;
  caption: string;
  size: ImageBlockSize;
  align: ImageBlockAlign;
  /** The writer said the image is decorative: an empty alt is intended. */
  decorative: boolean;
}

export interface EditorImageBlockProps
  extends Omit<React.ComponentProps<"figure">, "onChange"> {
  attrs: ImageBlockAttrs;
  onChange?: (attrs: Partial<ImageBlockAttrs>) => void;
  onRemove?: () => void;
  /** Pick a file to replace or fill the image. */
  onPickFile?: () => void;
  /** Local preview shown while uploading. */
  previewSrc?: string | null;
  /** 0 to 1 while uploading; null when not. */
  progress?: number | null;
  error?: string | null;
  onRetry?: () => void;
  /** Controls (size, alignment, alt text, caption) are shown. Default true. */
  editable?: boolean;
  /** Draws the selected ring (the editor's node selection). */
  selected?: boolean;
  /** Every string, for translation. Defaults in defaultEditorImageBlockLabels. */
  labels?: Partial<EditorImageBlockLabels>;
}

const sizeClass: Record<ImageBlockSize, string> = {
  small: "w-1/2 min-w-40",
  medium: "w-3/4 min-w-48",
  large: "w-full",
};
const alignClass: Record<ImageBlockAlign, string> = {
  left: "me-auto",
  center: "mx-auto",
  right: "ms-auto",
};

/**
 * An image inside a post: upload progress in place, a caption, size and
 * alignment, and alt text that is asked for until it is written (or the
 * image is marked decorative).
 */
export function EditorImageBlock({
  attrs,
  onChange,
  onRemove,
  onPickFile,
  previewSrc,
  progress = null,
  error,
  onRetry,
  editable = true,
  selected = false,
  labels: labelsProp,
  className,
  ...props
}: EditorImageBlockProps) {
  const t = { ...defaultEditorImageBlockLabels, ...labelsProp };
  const [urlDraft, setUrlDraft] = React.useState("");
  const [urlError, setUrlError] = React.useState(false);
  const [altOpen, setAltOpen] = React.useState(false);
  const [altDraft, setAltDraft] = React.useState(attrs.alt);
  const [decorativeDraft, setDecorativeDraft] = React.useState(
    attrs.decorative
  );
  const altId = `${React.useId().replace(/[^\w-]/g, "")}-alt`;
  const src = sanitizeImageSrc(attrs.src) ?? previewSrc ?? null;
  const uploading = progress !== null;
  const missingAlt = !attrs.alt.trim() && !attrs.decorative;

  if (!src) {
    return (
      <figure
        data-slot="editor-image-block"
        data-state="empty"
        contentEditable={false}
        className={cn(
          "not-prose grid place-items-center gap-3 rounded-2xl border-2 border-dashed border-border p-6 text-center",
          selected && "border-ring",
          className
        )}
        {...props}
      >
        <ImageUp
          aria-hidden
          strokeWidth={1.75}
          className="size-6 text-muted-foreground"
        />
        {editable ? (
          <>
            {onPickFile ? (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={onPickFile}
              >
                {t.upload}
              </Button>
            ) : null}
            <form
              className="flex w-full max-w-sm gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                // A bare address gets https:// (as EmbedBlock and LinkEditor do); anything else says why.
                const typed = urlDraft.trim();
                const withScheme = /^[a-z][a-z0-9+.-]*:|^\//i.test(typed) ? typed : `https://${typed}`;
                const url = sanitizeUrl(withScheme);
                if (typed && url && /^(https?:\/\/[^/\s]+\.|\/)/i.test(url)) {
                  setUrlError(false);
                  onChange?.({ src: url });
                } else setUrlError(true);
              }}
            >
              <Input
                aria-label={t.imageAddress}
                placeholder={onPickFile ? t.pasteLinkAlt : t.pasteLink}
                value={urlDraft}
                onChange={(event) => {
                  setUrlDraft(event.target.value);
                  setUrlError(false);
                }}
                aria-invalid={urlError || undefined}
                className="h-8"
              />
              <Button type="submit" size="sm" variant="outline">
                {t.add}
              </Button>
            </form>
            {urlError ? (
              <p role="alert" className="text-body-sm text-destructive">
                {t.invalidImageUrl}
              </p>
            ) : null}
            {onRemove ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={onRemove}
              >
                {t.cancel}
              </Button>
            ) : null}
          </>
        ) : (
          <figcaption className="text-body-sm text-muted-foreground">
            {t.noImage}
          </figcaption>
        )}
      </figure>
    );
  }

  return (
    <figure
      data-slot="editor-image-block"
      data-state={error ? "error" : uploading ? "uploading" : "ready"}
      data-size={attrs.size}
      data-align={attrs.align}
      className={cn(
        "not-prose group/image relative grid max-w-full gap-2",
        sizeClass[attrs.size],
        alignClass[attrs.align],
        className
      )}
      {...props}
    >
      <div
        className={cn(
          "relative overflow-hidden rounded-lg bg-foreground/5",
          selected && "outline-2 outline-offset-2 outline-ring"
        )}
      >
        <img
          src={src}
          alt={attrs.decorative ? "" : attrs.alt}
          draggable={false}
          className={cn("block h-auto w-full", uploading && "opacity-60")}
        />
        {uploading ? (
          <div
            data-slot="editor-image-block-progress"
            role="progressbar"
            aria-label={t.uploading}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
            className="absolute inset-x-3 bottom-3 h-1.5 overflow-hidden rounded-full bg-foreground/15"
          >
            <div
              className="h-full rounded-full bg-foreground transition-[width] motion-layout"
              style={{ width: `${Math.max(4, progress * 100)}%` }}
            />
          </div>
        ) : null}
        {error ? (
          <div
            role="alert"
            className="absolute inset-x-3 bottom-3 flex flex-wrap items-center gap-2 rounded-lg bg-destructive px-3 py-2 text-body-sm text-destructive-foreground"
          >
            <TriangleAlert aria-hidden strokeWidth={1.75} className="size-4" />
            <span className="flex-1">{error}</span>
            {onRetry && editable ? (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={onRetry}
              >
                {t.retry}
              </Button>
            ) : null}
          </div>
        ) : null}
        {editable && !uploading ? (
          <div
            data-slot="editor-image-block-toolbar"
            role="toolbar"
            aria-label={t.toolbar}
            contentEditable={false}
            className={cn(
              popoverSurface,
              "absolute top-2 right-2 z-10 flex items-center gap-0.5 p-1 shadow-sm transition-opacity motion-hover",
              "opacity-0 group-hover/image:opacity-100 group-focus-within/image:opacity-100",
              selected && "opacity-100"
            )}
          >
            {(["small", "medium", "large"] as const).map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={attrs.size === s}
                className="h-7 rounded-md px-2 text-caption font-semibold text-muted-foreground pressable focus-ring hover:bg-accent hover:text-foreground aria-pressed:bg-foreground/10 aria-pressed:text-foreground"
                onClick={() => onChange?.({ size: s })}
              >
                {t.sizeShort[s]}
                <span className="sr-only">{t.sizeSuffix}</span>
              </button>
            ))}
            {attrs.size !== "large" ? (
              <>
                <span
                  aria-hidden="true"
                  className="mx-0.5 h-4 w-px bg-border"
                />
                {(
                  [
                    ["left", AlignLeft],
                    ["center", AlignCenter],
                    ["right", AlignRight],
                  ] as const
                ).map(([a, Icon]) => (
                  <button
                    key={a}
                    type="button"
                    aria-label={t.align(a)}
                    aria-pressed={attrs.align === a}
                    className="grid size-7 place-items-center rounded-md text-muted-foreground pressable focus-ring hover:bg-accent hover:text-foreground aria-pressed:bg-foreground/10 aria-pressed:text-foreground [&_svg]:size-4"
                    onClick={() => onChange?.({ align: a })}
                  >
                    <Icon aria-hidden strokeWidth={1.75} />
                  </button>
                ))}
              </>
            ) : null}
            <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-border" />
            {onPickFile ? (
              <button
                type="button"
                aria-label={t.replace}
                className="grid size-7 place-items-center rounded-md text-muted-foreground pressable focus-ring hover:bg-accent hover:text-foreground [&_svg]:size-4"
                onClick={onPickFile}
              >
                <Replace aria-hidden strokeWidth={1.75} />
              </button>
            ) : null}
            {onRemove ? (
              <button
                type="button"
                aria-label={t.remove}
                className="grid size-7 place-items-center rounded-md text-muted-foreground pressable focus-ring hover:bg-destructive/10 hover:text-destructive [&_svg]:size-4"
                onClick={onRemove}
              >
                <Trash2 aria-hidden strokeWidth={1.75} />
              </button>
            ) : null}
          </div>
        ) : null}
        {/* The alt-text badge shares the bottom edge with the error banner: while an upload has failed it gives way
            (the only next step is Retry or Replace), so the two never overlap, even at the small size. */}
        {editable && !uploading && !error ? (
          <Popover
            open={altOpen}
            onOpenChange={(open) => {
              setAltOpen(open);
              if (open) {
                setAltDraft(attrs.alt);
                setDecorativeDraft(attrs.decorative);
              }
            }}
          >
            <PopoverTrigger asChild>
              <button
                type="button"
                data-slot="editor-image-block-alt"
                data-missing={missingAlt || undefined}
                contentEditable={false}
                className={cn(
                  "absolute bottom-2 left-2 inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-caption font-semibold pressable focus-ring [&_svg]:size-3.5",
                  missingAlt
                    ? "bg-warning text-warning-foreground"
                    : "bg-card/90 text-foreground opacity-0 group-hover/image:opacity-100 group-focus-within/image:opacity-100"
                )}
              >
                {missingAlt ? (
                  <TriangleAlert aria-hidden strokeWidth={2} />
                ) : null}
                {missingAlt
                  ? t.addAlt
                  : attrs.decorative
                  ? t.decorative
                  : t.altText}
              </button>
            </PopoverTrigger>
            <PopoverContent
              align="start"
              className="w-[min(20rem,calc(100vw-1rem))]"
            >
              <form
                className="grid gap-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  onChange?.({
                    alt: decorativeDraft ? "" : altDraft.trim(),
                    decorative: decorativeDraft,
                  });
                  setAltOpen(false);
                  announce(decorativeDraft ? t.markedDecorative : t.altSaved);
                }}
              >
                <div className="grid gap-1.5">
                  <label htmlFor={altId} className="text-label">
                    {t.altText}
                  </label>
                  <Textarea
                    id={altId}
                    aria-describedby={`${altId}-hint`}
                    autoFocus
                    rows={3}
                    disabled={decorativeDraft}
                    value={altDraft}
                    placeholder={t.altPlaceholder}
                    onChange={(event) => setAltDraft(event.target.value)}
                    className="min-h-20"
                  />
                  <span
                    id={`${altId}-hint`}
                    className="text-caption text-muted-foreground"
                  >
                    {t.altHint}
                  </span>
                </div>
                <label className="flex items-center gap-2 text-body-sm">
                  <Checkbox
                    checked={decorativeDraft}
                    onCheckedChange={(v) => setDecorativeDraft(v === true)}
                  />
                  {t.decorativeOption}
                </label>
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setAltOpen(false)}
                  >
                    {t.cancel}
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={!decorativeDraft && !altDraft.trim()}
                  >
                    {t.save}
                  </Button>
                </div>
              </form>
            </PopoverContent>
          </Popover>
        ) : null}
      </div>
      {editable ? (
        <input
          data-slot="editor-image-block-caption"
          aria-label={t.caption}
          placeholder={t.captionPlaceholder}
          value={attrs.caption}
          onChange={(event) => onChange?.({ caption: event.target.value })}
          className="w-full rounded-xs bg-transparent text-center text-caption text-muted-foreground outline-none placeholder:text-muted-foreground/70 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
        />
      ) : attrs.caption ? (
        <figcaption className="text-center text-caption text-muted-foreground">
          {attrs.caption}
        </figcaption>
      ) : null}
    </figure>
  );
}

/* -------------------------------------------------------------------------------------------------
 * The node
 * -----------------------------------------------------------------------------------------------*/

function ImageBlockView({
  node,
  updateAttributes,
  deleteNode,
  selected,
  editor,
  extension,
}: ReactNodeViewProps) {
  const attrs = node.attrs as ImageBlockAttrs & { uploadId: string | null };
  const { upload, labels: own } = extension.options as ImageBlockOptions;
  const labels = { ...getEditorLabels(editor).imageBlock, ...own };
  const t = { ...defaultEditorImageBlockLabels, ...labels };
  const fileRef = React.useRef<File | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [preview, setPreview] = React.useState<string | null>(null);
  const [progress, setProgress] = React.useState<number | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [attempt, setAttempt] = React.useState(0);

  // An upload starts per uploadId (and per retry); the node's other props are read live, so a
  // re-render of the node view doesn't restart it.
  const live = React.useRef({ upload, updateAttributes, alt: attrs.alt, t });
  React.useLayoutEffect(() => {
    live.current = { upload, updateAttributes, alt: attrs.alt, t };
  });
  const uploadId = attrs.uploadId;
  React.useEffect(() => {
    if (!uploadId) return;
    const { upload, updateAttributes } = live.current;
    fileRef.current ??= takeQueuedUpload(uploadId) ?? null;
    const file = fileRef.current;
    if (!file || !upload) {
      updateAttributes({ uploadId: null });
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    setProgress(0);
    setError(null);
    const controller = new AbortController();
    upload(file, {
      onProgress: (f) => setProgress(Math.min(1, Math.max(0, f))),
      signal: controller.signal,
    })
      .then((result) => {
        if (controller.signal.aborted) return;
        const r = typeof result === "string" ? { src: result } : result;
        setProgress(null);
        updateAttributes({
          src: r.src,
          uploadId: null,
          ...(r.alt && !live.current.alt ? { alt: r.alt } : {}),
        });
        announce(live.current.t.uploaded);
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return;
        setProgress(null);
        setError(reason instanceof Error ? reason.message : live.current.t.uploadError);
        announce(live.current.t.uploadFailed, "assertive");
      });
    return () => {
      controller.abort();
      URL.revokeObjectURL(url);
    };
  }, [uploadId, attempt]);

  return (
    <NodeViewWrapper data-drag-handle="" className="my-[1.5em] flex">
      <EditorImageBlock
        attrs={attrs}
        selected={selected}
        editable={editor.isEditable}
        previewSrc={preview}
        progress={progress}
        error={error}
        onRetry={() => setAttempt((n) => n + 1)}
        onChange={(next) => updateAttributes(next)}
        onRemove={deleteNode}
        onPickFile={upload ? () => inputRef.current?.click() : undefined}
        labels={labels}
      />
      {upload ? (
        <input
          ref={inputRef}
          type="file"
          accept={RASTER_IMAGE_TYPES}
          hidden
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (!file) return;
            fileRef.current = null;
            updateAttributes({ uploadId: queueUpload(editor, file) });
          }}
        />
      ) : null}
    </NodeViewWrapper>
  );
}

export interface ImageBlockOptions {
  /** Upload handler. Without it, images are added by URL and pasted files are ignored. */
  upload: ImageUploadHandler | null;
  HTMLAttributes: Record<string, unknown>;
  /** Strings of the block, for translation. Defaults in defaultEditorImageBlockLabels. */
  labels?: Partial<EditorImageBlockLabels>;
}

/**
 * Tiptap node `imageBlock`: a figure with image, caption, size and alignment.
 * Pasted and dropped image files are uploaded in place when `upload` is set.
 * Serialises to `<figure data-type="image-block" data-size data-align>`.
 */
export const ImageBlockExtension = TiptapNode.create<ImageBlockOptions>({
  name: "imageBlock",
  group: "block",
  atom: true,
  draggable: true,
  selectable: true,

  addOptions() {
    return { upload: null, HTMLAttributes: {}, labels: undefined };

  },

  addAttributes() {
    return {
      src: { default: null },
      alt: { default: "" },
      caption: { default: "" },
      size: {
        default: "large",
        parseHTML: (el) => el.getAttribute("data-size") ?? "large",
      },
      align: {
        default: "center",
        parseHTML: (el) => el.getAttribute("data-align") ?? "center",
      },
      decorative: {
        default: false,
        parseHTML: (el) => el.hasAttribute("data-decorative"),
      },
      uploadId: { default: null, rendered: false, keepOnSplit: false },
    };
  },

  parseHTML() {
    return [
      {
        tag: "figure[data-type=image-block]",
        getAttrs: (el) => {
          const img = (el as HTMLElement).querySelector("img");
          if (!img) return false;
          return {
            src: sanitizeImageSrc(img.getAttribute("src")),
            alt: img.getAttribute("alt") ?? "",
            caption:
              (el as HTMLElement).querySelector("figcaption")?.textContent ??
              "",
          };
        },
      },
      {
        tag: "img[src]",
        getAttrs: (el) => ({
          src: sanitizeImageSrc((el as HTMLElement).getAttribute("src")),
          alt: (el as HTMLElement).getAttribute("alt") ?? "",
          caption: (el as HTMLElement).getAttribute("title") ?? "",
        }),
      },
    ];
  },

  renderHTML({ node, HTMLAttributes }) {
    const { src, alt, caption, size, align, decorative } =
      node.attrs as ImageBlockAttrs;
    const figure = mergeAttributes(this.options.HTMLAttributes, {
      "data-type": "image-block",
      "data-size": size,
      "data-align": align,
      ...(decorative ? { "data-decorative": "" } : {}),
    });
    void HTMLAttributes;
    // Pasted HTML and setContent() can carry any src; only image-safe URLs reach the output.
    const img = ["img", { src: sanitizeImageSrc(src), alt: decorative ? "" : alt }] as const;
    return caption
      ? ["figure", figure, img, ["figcaption", {}, caption]]
      : ["figure", figure, img];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ImageBlockView);
  },

  addProseMirrorPlugins() {
    const editor = this.editor;
    const options = this.options;
    const insertFiles = (files: File[], pos?: number) => {
      const nodes = files.map((file) => ({
        type: "imageBlock",
        attrs: { src: null, uploadId: queueUpload(editor, file) },
      }));
      if (pos === undefined) editor.chain().focus().insertContent(nodes).run();
      else editor.chain().focus().insertContentAt(pos, nodes).run();
    };
    const images = (list: FileList | null | undefined) =>
      Array.from(list ?? []).filter((f) => matchesAccept(f, RASTER_IMAGE_TYPES) === true);
    return [
      new Plugin({
        key: new PluginKey("imageBlockFiles"),
        props: {
          handlePaste: (_view, event) => {
            const files = images(event.clipboardData?.files);
            if (!options.upload || !files.length) return false;
            event.preventDefault();
            insertFiles(files);
            return true;
          },
          handleDrop: (view, event, _slice, moved) => {
            const files = images(event.dataTransfer?.files);
            if (moved || !options.upload || !files.length) return false;
            event.preventDefault();
            const pos = view.posAtCoords({
              left: event.clientX,
              top: event.clientY,
            })?.pos;
            insertFiles(files, pos);
            return true;
          },
        },
      }),
    ];
  },
});
