"use client";

import { matchesAccept } from "../lib/files.ts";
import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { iconHost } from "./icon.tsx";
import { CloseIcon, PaperclipIcon } from "../lib/icons.tsx";
import { Attachment, Attachments, formatBytes } from "./attachment.tsx";
import { Button, type ButtonProps } from "./button.tsx";
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "./popover.tsx";
import { formatNumber } from "../lib/format.ts";
import { useLocale } from "./locale-provider.tsx";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export type PromptAttachmentStatus = "uploading" | "ready" | "error";

/** A file in the composer. `name` is what is shown (pasted screenshots get a readable one). Hand `previewUrl` on to the sent message: the composer stops owning it once sent. */
export interface PromptAttachment {
  id: string;
  file: File;
  name: string;
  size: number;
  type: string;
  /** Object URL for images, created by the composer. */
  previewUrl?: string;
  status: PromptAttachmentStatus;
  /** Upload progress, 0–1. */
  progress?: number;
  error?: string;
  /** Where the upload landed, if `onUpload` returned it. */
  url?: string;
  /** Description of an image, written by the person. */
  alt?: string;
}

/** What a send carries. */
export interface PromptMessage {
  text: string;
  attachments: PromptAttachment[];
}

export type AttachmentRejectionReason = "type" | "size" | "count";

export interface AttachmentRejection {
  file: File;
  reason: AttachmentRejectionReason;
  /** A sentence ready to show, saying what to do instead. */
  message: string;
}

export interface UploadContext {
  signal: AbortSignal;
  /** Report progress, 0–1. */
  onProgress: (progress: number) => void;
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */


const kindNames: Record<string, string> = { "image/*": "images", "video/*": "videos", "audio/*": "audio", "text/*": "text files" };

/** "images, PDF" from "image/*,.pdf". */
export function describeAccept(accept: string | undefined): string | undefined {
  if (!accept) return undefined;
  const parts = accept
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .map((r) => kindNames[r] ?? (r.startsWith(".") ? r.slice(1).toUpperCase() : (r.split("/")[1] ?? r).toUpperCase()));
  return [...new Set(parts)].join(", ");
}

const isFileDrag = (event: React.DragEvent) => Array.from(event.dataTransfer?.types ?? []).includes("Files");

let counter = 0;
const nextId = () => `att-${Date.now().toString(36)}-${(counter++).toString(36)}`;

/** Screenshots arrive as "image.png"; give them a name a person can tell apart. */
function pastedName(file: File, labels: PromptInputLabels) {
  if (!/^image\.(png|jpe?g|gif|webp)$/i.test(file.name)) return file.name;
  return labels.screenshotName(new Date(), file.name.split(".").pop() ?? "");
}

type Fmt = (n: number) => string;

/** Every string of PromptInput and its parts. Functions that show numbers take `fmt`, which formats a number in the locale. */
export interface PromptInputLabels {
  dropToAttach: string;
  /** Words for an accept string: "images, PDF". Default describeAccept (English). */
  describeAccept: (accept: string) => string;
  /** The drop hint's size part. */
  sizeLimit: (size: string) => string;
  rejectedType: (name: string, accepted: string) => string;
  rejectedSize: (name: string, size: string, limit: string) => string;
  rejectedCount: (name: string, maxFiles: number, fmt: Fmt) => string;
  attached: (count: number, fmt: Fmt) => string;
  uploadFailed: string;
  retrying: (name: string) => string;
  blockedFailed: (count: number, fmt: Fmt) => string;
  blockedUploading: (count: number, fmt: Fmt) => string;
  /** Name of a pasted screenshot. */
  screenshotName: (time: Date, extension: string) => string;
  prompt: string;
  placeholder: string;
  attachFiles: string;
  filesToSend: string;
  dismiss: string;
  describe: (name: string) => string;
  editDescription: (name: string) => string;
  /** The alt-text button. */
  alt: string;
  descriptionOf: (name: string) => string;
  describeImage: string;
  describePlaceholder: string;
  done: string;
  stop: string;
  send: string;
  /** Shown and spoken when onSend or onSubmit rejects or resolves to false; the text and files stay. */
  sendFailed: string;
}

const plural = (n: number, word: string, f: Fmt) => `${f(n)} ${word}${n === 1 ? "" : "s"}`;

export const defaultPromptInputLabels: PromptInputLabels = {
  dropToAttach: "Drop to attach",
  describeAccept: (accept) => describeAccept(accept) ?? "",
  sizeLimit: (size) => `up to ${size} each`,
  rejectedType: (name, accepted) => `${name} can't be attached: only ${accepted} are accepted.`,
  rejectedSize: (name, size, limit) => `${name} is ${size}; the limit is ${limit}.`,
  rejectedCount: (name, max, f) => `${name} wasn't added: a message holds up to ${plural(max, "file", f)}.`,
  attached: (n, f) => `${plural(n, "file", f)} attached.`,
  uploadFailed: "Upload failed",
  retrying: (name) => `Retrying ${name}`,
  blockedFailed: (n, f) => `Remove or retry ${plural(n, "failed file", f)} before sending.`,
  blockedUploading: (n, f) => `Waiting for ${plural(n, "upload", f)} to finish.`,
  screenshotName: (d, ext) => {
    const pad = (n: number) => String(n).padStart(2, "0");
    return `Screenshot ${pad(d.getHours())}.${pad(d.getMinutes())}.${pad(d.getSeconds())}.${ext}`;
  },
  prompt: "Prompt",
  placeholder: "Ask, or describe a change…",
  attachFiles: "Attach files",
  filesToSend: "Files to send",
  dismiss: "Dismiss",
  describe: (name) => `Describe ${name}`,
  editDescription: (name) => `Edit description of ${name}`,
  alt: "Alt",
  descriptionOf: (name) => `Description of ${name}`,
  describeImage: "Describe this image",
  describePlaceholder: "What someone who can't see it should know",
  done: "Done",
  stop: "Stop",
  send: "Send",
  sendFailed: "The message could not be sent. It is still here: try again.",
};

/** A file, optionally with the name to show for it. */
export type IncomingFile = File | { file: File; name: string };


/* -------------------------------------------------------------------------- */
/* Drop area: lets a whole conversation or panel accept files                 */
/* -------------------------------------------------------------------------- */

interface DropTarget {
  addFiles: (files: IncomingFile[]) => void;
  hint?: string;
  label?: string;
  disabled: boolean;
}

interface DropAreaContextValue {
  register: (target: DropTarget) => () => void;
}

const DropAreaContext = React.createContext<DropAreaContextValue | null>(null);

function useFileDrag(onFiles: (files: File[]) => void, enabled: boolean) {
  const [dragging, setDragging] = React.useState(false);
  const depth = React.useRef(0);
  React.useEffect(() => {
    if (!dragging) return;
    const reset = () => {
      depth.current = 0;
      setDragging(false);
    };
    window.addEventListener("dragend", reset);
    window.addEventListener("drop", reset);
    return () => {
      window.removeEventListener("dragend", reset);
      window.removeEventListener("drop", reset);
    };
  }, [dragging]);
  const handlers = {
    onDragEnter: (event: React.DragEvent) => {
      if (!enabled || !isFileDrag(event)) return;
      event.preventDefault();
      depth.current++;
      setDragging(true);
    },
    onDragOver: (event: React.DragEvent) => {
      if (!enabled || !isFileDrag(event)) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "copy";
    },
    onDragLeave: (event: React.DragEvent) => {
      if (!enabled || !isFileDrag(event)) return;
      depth.current = Math.max(0, depth.current - 1);
      if (depth.current === 0) setDragging(false);
    },
    onDrop: (event: React.DragEvent) => {
      if (!enabled || !isFileDrag(event)) return;
      event.preventDefault();
      event.stopPropagation();
      depth.current = 0;
      setDragging(false);
      onFiles(Array.from(event.dataTransfer.files));
    },
  };
  return { dragging, handlers };
}

/** The "Drop to attach" sheet shown while files are dragged over a target. Visual only: dragging is a pointer gesture. */
export function DropOverlay({
  hint,
  label = defaultPromptInputLabels.dropToAttach,
  className,
  ...props
}: React.ComponentProps<"div"> & { hint?: string; /** Default "Drop to attach". */ label?: string }) {
  return (
    <div
      data-slot="drop-overlay"
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 z-30 grid place-content-center justify-items-center gap-1.5 rounded-[inherit] border-2 border-dashed border-ai bg-background/95 p-4 text-center animate-fade-in",
        className,
      )}
      {...props}
    >
      <PaperclipIcon className="size-5 text-ai" />
      <span className="font-display text-heading-4 text-foreground">{label}</span>
      {hint ? <span className="text-caption text-muted-foreground">{hint}</span> : null}
    </div>
  );
}

export interface PromptInputDropAreaProps extends React.ComponentProps<"div"> {
  /** Turn off dropping on this area. */
  disabled?: boolean;
}

/**
 * Makes a larger region (the whole conversation, a chat panel) accept
 * dropped files for the PromptInput inside it. The overlay covers the
 * area while files hover over it.
 */
export function PromptInputDropArea({ disabled = false, className, children, ...props }: PromptInputDropAreaProps) {
  const target = React.useRef<DropTarget | null>(null);
  const [hint, setHint] = React.useState<string>();
  const [label, setLabel] = React.useState<string>();
  const register = React.useCallback((t: DropTarget) => {
    target.current = t;
    setHint(t.hint);
    setLabel(t.label);
    return () => {
      if (target.current === t) target.current = null;
    };
  }, []);
  const ctx = React.useMemo(() => ({ register }), [register]);
  const { dragging, handlers } = useFileDrag((files) => target.current?.addFiles(files), !disabled);
  return (
    <DropAreaContext value={ctx}>
      <div
        data-slot="prompt-input-drop-area"
        data-dragging={dragging || undefined}
        className={cn("relative", className)}
        {...handlers}
        {...props}
      >
        {children}
        {dragging ? <DropOverlay hint={hint} label={label} /> : null}
      </div>
    </DropAreaContext>
  );
}

/* -------------------------------------------------------------------------- */
/* PromptInput                                                                */
/* -------------------------------------------------------------------------- */

interface PromptInputContextValue {
  status: "idle" | "streaming";
  value: string;
  setValue: (value: string) => void;
  submit: () => void;
  /** Why the last send failed; null once a send succeeds or a new one starts. */
  sendError: string | null;
  /** True while an async onSend or onSubmit is pending. */
  sending: boolean;
  stop?: () => void;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  attachments: PromptAttachment[];
  rejections: AttachmentRejection[];
  addFiles: (files: IncomingFile[]) => void;
  removeAttachment: (id: string) => void;
  retryAttachment: (id: string) => void;
  setAttachmentAlt: (id: string, alt: string) => void;
  dismissRejections: () => void;
  openPicker: () => void;
  /** Why sending is blocked, or null. */
  blocked: string | null;
  canSend: boolean;
  disabled: boolean;
  labels: PromptInputLabels;
}

const PromptInputContext = React.createContext<PromptInputContextValue | null>(null);

function usePromptInput(part: string) {
  const ctx = React.useContext(PromptInputContext);
  if (!ctx) throw new Error(`<${part}> must be used inside <PromptInput>`);
  return ctx;
}

/** The composer's state, for building your own parts. */
export function usePromptInputContext() {
  return usePromptInput("usePromptInputContext");
}

export interface PromptInputProps extends Omit<React.ComponentProps<"form">, "onSubmit"> {
  /** "streaming" turns the submit button into Stop. */
  status?: "idle" | "streaming";
  /**
   * Receives the trimmed prompt; when files are attached, the whole
   * message comes as the second argument. Text and attachments clear
   * unless you return false. Return a promise to clear only once it
   * resolves: a rejection (or false) keeps the message and says so.
   */
  onSubmit?: (prompt: string, message?: PromptMessage) => unknown;
  /** Receives every send as `{ text, attachments }`. Takes precedence over onSubmit. */
  onSend?: (message: PromptMessage) => unknown;
  /** Called by the Stop button while streaming. */
  onStop?: () => void;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** File types the composer takes, as in <input accept>: "image/*,.pdf". */
  accept?: string;
  /** Largest file in bytes. */
  maxSize?: number;
  /** Most files per message. Default 10. */
  maxFiles?: number;
  /**
   * Upload a file as soon as it is added. Report progress through
   * `onProgress`; honour `signal` (aborted on remove). Resolve with the
   * stored URL, or throw an Error whose message is shown.
   * Without it, files are ready at once and sent as File objects.
   */
  onUpload?: (file: File, context: UploadContext) => Promise<{ url?: string } | void>;
  /** Called with files that were turned away, and why. */
  onReject?: (rejections: AttachmentRejection[]) => void;
  /** Called whenever the attachment list changes. */
  onAttachmentsChange?: (attachments: PromptAttachment[]) => void;
  /** Allow sending while uploads are still running. Default false. */
  allowSendWhileUploading?: boolean;
  /** Disable attaching (button, drop and paste). */
  attachmentsDisabled?: boolean;
  /** Every string of the composer and its parts, for translation. Defaults in defaultPromptInputLabels. */
  labels?: Partial<PromptInputLabels>;
}

/**
 * Where a person instructs an agent. Enter sends, Shift+Enter adds a
 * line. Files arrive by the attach button, by dropping them on the
 * composer (or on a surrounding PromptInputDropArea), or by pasting a
 * screenshot; they upload while the person writes.
 */
export function PromptInput({
  status = "idle",
  onSubmit,
  onSend,
  onStop,
  value: valueProp,
  defaultValue = "",
  onValueChange,
  accept,
  maxSize,
  maxFiles = 10,
  onUpload,
  onReject,
  onAttachmentsChange,
  allowSendWhileUploading = false,
  attachmentsDisabled = false,
  labels: labelsProp,
  className,
  children,
  ...props
}: PromptInputProps) {
  const labels = React.useMemo(() => ({ ...defaultPromptInputLabels, ...labelsProp }), [labelsProp]);
  const { locale } = useLocale();
  const fmt = React.useCallback((n: number) => formatNumber(n, locale), [locale]);
  const wording = React.useRef({ labels, fmt });
  React.useLayoutEffect(() => {
    wording.current = { labels, fmt };
  });
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue);
  const value = valueProp ?? uncontrolled;
  // The text as it is now, read when an async send settles (it may have been edited meanwhile).
  const currentValue = React.useRef(value);
  React.useLayoutEffect(() => {
    currentValue.current = value;
  });
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [attachments, setAttachmentsState] = React.useState<PromptAttachment[]>([]);
  const [rejections, setRejections] = React.useState<AttachmentRejection[]>([]);
  const latest = React.useRef<PromptAttachment[]>([]);
  const controllers = React.useRef(new Map<string, AbortController>());
  const callbacks = React.useRef({ onUpload, onReject, onAttachmentsChange });
  React.useLayoutEffect(() => {
    callbacks.current = { onUpload, onReject, onAttachmentsChange };
  });

  const setAttachments = React.useCallback((update: (prev: PromptAttachment[]) => PromptAttachment[]) => {
    const next = update(latest.current);
    latest.current = next;
    setAttachmentsState(next);
    callbacks.current.onAttachmentsChange?.(next);
  }, []);

  const patch = React.useCallback(
    (id: string, changes: Partial<PromptAttachment>) => setAttachments((list) => list.map((a) => (a.id === id ? { ...a, ...changes } : a))),
    [setAttachments],
  );

  const upload = React.useCallback(
    (attachment: PromptAttachment) => {
      const run = callbacks.current.onUpload;
      if (!run) return;
      const controller = new AbortController();
      controllers.current.set(attachment.id, controller);
      run(attachment.file, { signal: controller.signal, onProgress: (p) => patch(attachment.id, { progress: Math.min(1, Math.max(0, p)) }) })
        .then((result) => {
          if (controller.signal.aborted) return;
          patch(attachment.id, { status: "ready", progress: 1, url: result ? result.url : undefined });
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          patch(attachment.id, { status: "error", error: error instanceof Error && error.message ? error.message : wording.current.labels.uploadFailed });
        })
        .finally(() => controllers.current.delete(attachment.id));
    },
    [patch],
  );

  const addFiles = React.useCallback(
    (incoming: IncomingFile[]) => {
      if (attachmentsDisabled || !incoming.length) return;
      const rejected: AttachmentRejection[] = [];
      const accepted: PromptAttachment[] = [];
      let room = maxFiles - latest.current.length;
      const { labels: t, fmt: f } = wording.current;
      for (const entry of incoming) {
        const file = entry instanceof File ? entry : entry.file;
        const name = entry instanceof File ? file.name : entry.name;
        if (!matchesAccept(file, accept)) {
          rejected.push({ file, reason: "type", message: t.rejectedType(file.name, t.describeAccept(accept ?? "")) });
        } else if (maxSize !== undefined && file.size > maxSize) {
          rejected.push({ file, reason: "size", message: t.rejectedSize(file.name, formatBytes(file.size), formatBytes(maxSize)) });
        } else if (room <= 0) {
          rejected.push({ file, reason: "count", message: t.rejectedCount(file.name, maxFiles, f) });
        } else {
          room--;
          accepted.push({
            id: nextId(),
            file,
            name,
            size: file.size,
            type: file.type,
            previewUrl: file.type.startsWith("image/") && typeof URL.createObjectURL === "function" ? URL.createObjectURL(file) : undefined,
            status: callbacks.current.onUpload ? "uploading" : "ready",
            progress: callbacks.current.onUpload ? 0 : undefined,
          });
        }
      }
      setRejections(rejected);
      if (rejected.length) callbacks.current.onReject?.(rejected);
      if (accepted.length) {
        setAttachments((list) => [...list, ...accepted]);
        accepted.forEach(upload);
      }
      const spoken = [
        accepted.length ? t.attached(accepted.length, f) : "",
        rejected.map((r) => r.message).join(" "),
      ]
        .filter(Boolean)
        .join(" ");
      if (spoken) announce(spoken);
    },
    [attachmentsDisabled, maxFiles, accept, maxSize, setAttachments, upload],
  );

  const removeAttachment = React.useCallback(
    (id: string) => {
      controllers.current.get(id)?.abort();
      const gone = latest.current.find((a) => a.id === id);
      if (gone?.previewUrl) URL.revokeObjectURL?.(gone.previewUrl);
      setAttachments((list) => list.filter((a) => a.id !== id));
    },
    [setAttachments],
  );

  const retryAttachment = React.useCallback(
    (id: string) => {
      const item = latest.current.find((a) => a.id === id);
      if (!item) return;
      patch(id, { status: "uploading", progress: 0, error: undefined });
      upload(item);
      announce(wording.current.labels.retrying(item.name));
    },
    [patch, upload],
  );

  const setAttachmentAlt = React.useCallback((id: string, alt: string) => patch(id, { alt }), [patch]);

  // Revoke previews and stop uploads still in the composer when it unmounts.
  React.useEffect(() => {
    const live = controllers.current;
    return () => {
      for (const c of live.values()) c.abort();
      for (const a of latest.current) if (a.previewUrl) URL.revokeObjectURL?.(a.previewUrl);
    };
  }, []);

  const uploading = attachments.filter((a) => a.status === "uploading").length;
  const failed = attachments.filter((a) => a.status === "error").length;
  const blocked =
    failed > 0
      ? labels.blockedFailed(failed, fmt)
      : uploading > 0 && !allowSendWhileUploading
        ? labels.blockedUploading(uploading, fmt)
        : null;
  const canSend = (value.trim().length > 0 || attachments.length > 0) && !blocked;

  const setValue = React.useCallback(
    (next: string) => {
      setUncontrolled(next);
      onValueChange?.(next);
    },
    [onValueChange],
  );

  const [sendError, setSendError] = React.useState<string | null>(null);
  const [sending, setSending] = React.useState(false);
  const sendingRef = React.useRef(false);

  const submit = React.useCallback(() => {
    const prompt = value.trim();
    if (status === "streaming" || sendingRef.current) return;
    if (!prompt && !latest.current.length) return;
    if (blocked) {
      announce(blocked);
      return;
    }
    const message: PromptMessage = { text: prompt, attachments: latest.current };
    const sentValue = value;
    const sentIds = new Set(message.attachments.map((a) => a.id));
    const clear = (settledLater = false) => {
      // After an async send, a draft typed or files added while it was pending were never sent: keep them.
      if (!settledLater || currentValue.current === sentValue) setValue("");
      // Previews now belong to the sent message: do not revoke them.
      setAttachments((list) => (settledLater ? list.filter((a) => !sentIds.has(a.id)) : []));
      setRejections([]);
    };
    const fail = () => {
      const text = wording.current.labels.sendFailed;
      setSendError(text);
      announce(text, "assertive");
    };
    setSendError(null);
    let result: unknown;
    try {
      result = onSend ? onSend(message) : message.attachments.length ? onSubmit?.(prompt, message) : onSubmit?.(prompt);
    } catch {
      // A handler that throws before returning failed like one that rejects: keep the message and say so.
      fail();
      return;
    }
    if (typeof result === "object" && result !== null && typeof (result as PromiseLike<unknown>).then === "function") {
      // Keep the message until the send is known to have worked.
      sendingRef.current = true;
      setSending(true);
      Promise.resolve(result as PromiseLike<unknown>)
        .then(
          (resolved) => {
            if (resolved !== false) clear(true);
          },
          fail,
        )
        .finally(() => {
          sendingRef.current = false;
          setSending(false);
        });
      return;
    }
    if (result !== false) clear();
  }, [value, status, blocked, onSubmit, onSend, setValue, setAttachments]);

  const openPicker = React.useCallback(() => inputRef.current?.click(), []);
  const dismissRejections = React.useCallback(() => setRejections([]), []);

  const hint = [accept ? labels.describeAccept(accept) : null, maxSize !== undefined ? labels.sizeLimit(formatBytes(maxSize)) : null].filter(Boolean).join(" · ") || undefined;
  const dropLabel = labels.dropToAttach;

  // Inside a drop area, the area takes drops for us.
  const area = React.useContext(DropAreaContext);
  React.useEffect(
    () => area?.register({ addFiles, hint, label: dropLabel, disabled: attachmentsDisabled }),
    [area, addFiles, hint, dropLabel, attachmentsDisabled],
  );
  const { dragging, handlers } = useFileDrag(addFiles, !area && !attachmentsDisabled);

  const ctx = React.useMemo(
    () => ({
      status,
      value,
      setValue,
      submit,
      sendError,
      sending,
      stop: onStop,
      textareaRef,
      attachments,
      rejections,
      addFiles,
      removeAttachment,
      retryAttachment,
      setAttachmentAlt,
      dismissRejections,
      openPicker,
      blocked,
      canSend,
      disabled: attachmentsDisabled,
      labels,
    }),
    [status, value, setValue, submit, sendError, sending, onStop, attachments, rejections, addFiles, removeAttachment, retryAttachment, setAttachmentAlt, dismissRejections, openPicker, blocked, canSend, attachmentsDisabled, labels],
  );

  return (
    <PromptInputContext value={ctx}>
      <form
        data-slot="prompt-input"
        data-status={status}
        data-dragging={dragging || undefined}
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        className={cn(
          "relative grid min-w-0 grid-cols-[minmax(0,1fr)] cursor-text gap-2 rounded-2xl border border-input bg-card p-3 shadow-sm",
          "transition-[border-color,box-shadow] motion-hover hover:border-foreground",
          "has-focus-visible:border-ring has-focus-visible:outline-2 has-focus-visible:outline-solid has-focus-visible:outline-offset-2 has-focus-visible:outline-ring focus-within:border-ring",
          // while the agent answers, a hairline runs along the top edge (ambient only under expressive)
          "data-[status=streaming]:before:absolute data-[status=streaming]:before:inset-x-3 data-[status=streaming]:before:-top-px data-[status=streaming]:before:h-px data-[status=streaming]:before:origin-left data-[status=streaming]:before:bg-ai data-[status=streaming]:before:animate-draw-x data-[status=streaming]:before:content-['']",
          className,
        )}
        onPointerDown={(event) => {
          if (event.target === event.currentTarget) {
            event.preventDefault();
            textareaRef.current?.focus();
          }
        }}
        {...handlers}
        {...props}
      >
        {children}
        <input
          ref={inputRef}
          type="file"
          data-slot="prompt-input-file-input"
          multiple={maxFiles > 1}
          accept={accept}
          tabIndex={-1}
          aria-hidden="true"
          className="hidden"
          onChange={(event) => {
            addFiles(Array.from(event.target.files ?? []));
            event.target.value = "";
          }}
        />
        {dragging ? <DropOverlay hint={hint} label={dropLabel} /> : null}
      </form>
    </PromptInputContext>
  );
}

export function PromptInputTextarea({
  className,
  onKeyDown,
  onPaste,
  placeholder,
  "aria-label": ariaLabel,
  ...props
}: React.ComponentProps<"textarea">) {
  const { value, setValue, submit, textareaRef, addFiles, disabled, labels } = usePromptInput("PromptInputTextarea");
  return (
    <textarea
      ref={textareaRef}
      data-slot="prompt-input-textarea"
      name="prompt"
      rows={1}
      value={value}
      aria-label={ariaLabel ?? labels.prompt}
      placeholder={placeholder ?? labels.placeholder}
      onChange={(event) => setValue(event.target.value)}
      onPaste={(event) => {
        onPaste?.(event);
        if (event.defaultPrevented || disabled) return;
        const files = Array.from(event.clipboardData?.files ?? []);
        if (!files.length) return;
        // Office apps put an image of the selection next to its text: the text wins.
        // (Some browsers give a copied file's name as text: that's still a file paste.)
        const text = Array.from(event.clipboardData?.types ?? []).includes("text/plain")
          ? event.clipboardData.getData("text/plain")
          : "";
        if (text && !files.some((file) => file.name === text.trim())) return;
        // A pasted screenshot or copied file becomes an attachment, not text.
        event.preventDefault();
        addFiles(files.map((file) => ({ file, name: pastedName(file, labels) })));
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented) return;
        // Safari ends an IME composition with an Enter whose keyCode is 229 and isComposing false.
        if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && event.keyCode !== 229) {
          event.preventDefault();
          submit();
        }
      }}
      className={cn(
        "field-sizing-content max-h-60 min-h-6 w-full resize-none bg-transparent px-1 text-body text-foreground outline-none placeholder:text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

export function PromptInputToolbar({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="prompt-input-toolbar" className={cn("flex items-center gap-2", className)} {...props} />;
}

/** Opens the file picker. Files also arrive by drop and paste. */
export function PromptInputAttach({ className, children, onClick, "aria-label": ariaLabel, ...props }: React.ComponentProps<"button">) {
  const { openPicker, disabled, labels } = usePromptInput("PromptInputAttach");
  return (
    <button
      type="button"
      data-slot="prompt-input-attach"
      aria-label={children ? ariaLabel : (ariaLabel ?? labels.attachFiles)}
      title={ariaLabel ?? labels.attachFiles}
      disabled={disabled}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) openPicker();
      }}
      className={cn(
        "inline-flex h-8 min-w-8 items-center justify-center gap-1.5 rounded-full px-2.5 text-body-sm font-medium text-muted-foreground",
        "pressable focus-ring hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-50",
        iconHost,
        className,
      )}
      {...props}
    >
      <PaperclipIcon />
      {children}
    </button>
  );
}

/** The files waiting to be sent, plus any that were turned away and why. Renders nothing when empty. */
export function PromptInputAttachments({ className, ...props }: React.ComponentProps<"div">) {
  const { attachments, rejections, removeAttachment, retryAttachment, setAttachmentAlt, dismissRejections, labels } = usePromptInput("PromptInputAttachments");
  if (!attachments.length && !rejections.length) return null;
  return (
    <div data-slot="prompt-input-attachments" className={cn("grid gap-2", className)} {...props}>
      {attachments.length ? (
        <Attachments aria-label={labels.filesToSend}>
          {attachments.map((a) => (
            <Attachment
              key={a.id}
              name={a.name}
              size={a.size}
              type={a.type}
              previewUrl={a.previewUrl}
              status={a.status}
              progress={a.progress}
              error={a.error}
              onRemove={() => removeAttachment(a.id)}
              onRetry={a.status === "error" ? () => retryAttachment(a.id) : undefined}
              actions={a.previewUrl ? <AltTextEditor name={a.name} alt={a.alt ?? ""} onChange={(alt) => setAttachmentAlt(a.id, alt)} labels={labels} /> : null}
            />
          ))}
        </Attachments>
      ) : null}
      {rejections.length ? (
        <div data-slot="prompt-input-rejections" className="flex items-start gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-body-sm text-destructive">
          <ul className="grid min-w-0 flex-1 gap-0.5">
            {rejections.map((r, i) => (
              <li key={i} data-reason={r.reason}>
                {r.message}
              </li>
            ))}
          </ul>
          <button
            type="button"
            aria-label={labels.dismiss}
            onClick={dismissRejections}
            className="grid size-6 shrink-0 place-content-center rounded-full text-muted-foreground pressable focus-ring hover:bg-accent hover:text-foreground"
          >
            <CloseIcon className="size-3.5" />
          </button>
        </div>
      ) : null}
    </div>
  );
}

function AltTextEditor({ name, alt, onChange, labels }: { name: string; alt: string; onChange: (alt: string) => void; labels: PromptInputLabels }) {
  const id = React.useId();
  return (
    <Popover>
      <PopoverTrigger
        data-slot="prompt-input-alt"
        data-state-alt={alt ? "set" : "empty"}
        aria-label={alt ? labels.editDescription(name) : labels.describe(name)}
        className={cn(
          "shrink-0 rounded-full px-1.5 text-caption leading-5 font-semibold pressable focus-ring hover:bg-accent",
          alt ? "text-foreground" : "text-muted-foreground",
        )}
      >
        {labels.alt}
        {alt ? " ✓" : ""}
      </PopoverTrigger>
      <PopoverContent align="start" className="grid w-72 gap-2" aria-label={labels.descriptionOf(name)}>
        <label htmlFor={id} className="text-body-sm text-foreground">
          {labels.describeImage}
        </label>
        <textarea
          id={id}
          rows={2}
          defaultValue={alt}
          placeholder={labels.describePlaceholder}
          onChange={(e) => onChange(e.target.value)}
          className="field-sizing-content min-h-14 w-full resize-none rounded-lg border border-input bg-card px-3 py-2 text-body-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
        />
        <PopoverClose className="justify-self-end rounded-full px-3 py-1 text-body-sm font-semibold text-foreground pressable focus-ring hover:bg-accent">
          {labels.done}
        </PopoverClose>
      </PopoverContent>
    </Popover>
  );
}

/** Send while idle; Stop while streaming. Stop is never disabled. */
export function PromptInputSubmit({ className, children, ...props }: ButtonProps) {
  const { status, canSend, blocked, sendError, sending, stop, labels } = usePromptInput("PromptInputSubmit");
  // A failed send is spoken when it happens; this keeps it on screen beside the button.
  const hint = blocked ?? sendError;
  const hintId = React.useId();
  if (status === "streaming") {
    return (
      <Button
        data-slot="prompt-input-stop"
        type="button"
        variant="outline"
        size="sm"
        onClick={() => stop?.()}
        className={cn("ml-auto gap-1.5", className)}
        {...props}
      >
        <span aria-hidden="true" className="size-2.5 rounded-[2px] bg-current" />
        {labels.stop}
      </Button>
    );
  }
  return (
    <>
      {hint ? (
        <span
          id={hintId}
          data-slot={blocked ? "prompt-input-blocked" : "prompt-input-send-error"}
          className={cn("ml-auto truncate text-caption", blocked ? "text-muted-foreground" : "text-destructive")}
        >
          {hint}
        </span>
      ) : null}
      <Button
        data-slot="prompt-input-submit"
        type="submit"
        size="sm"
        // grey until there is something to send, then the human's pink
        variant={canSend ? "primary" : "secondary"}
        disabled={!canSend}
        aria-describedby={hint ? hintId : undefined}
        aria-busy={sending || undefined}
        className={cn(!hint && "ml-auto", className)}
        {...props}
      >
        {children ?? labels.send}
      </Button>
    </>
  );
}
