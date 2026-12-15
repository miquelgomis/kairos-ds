"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatBytes, formatNumber } from "../lib/format.ts";
import { CloseIcon } from "../lib/icons.tsx";
import { checkFiles, useFileDrop, type FileCheckMessages, type FileRejection } from "./dropzone.tsx";
import { useFieldControl } from "./field.tsx";
import { controlClasses } from "./input.tsx";
import { useLocale } from "./locale-provider.tsx";

export type FileInputAddMethod = "added" | "pasted" | "chosen";

export interface FileInputLabels {
  /** Text when nothing is chosen. The placeholder prop wins. */
  placeholder: string;
  /** The button. The buttonLabel prop wins. */
  chooseOne: string;
  chooseMany: string;
  /** names come joined with commas. */
  added: (names: string, how: FileInputAddMethod) => string;
  /** Several files chosen; nText is formatted in the locale. */
  count: (nText: string, n: number) => string;
  reject: string;
  release: string;
  required: string;
  invalid: string;
  removeOne: (name: string) => string;
  removeMany: (nText: string, n: number) => string;
  cleared: string;
  /** Sentences of refused files (see checkFiles). */
  fileCheck?: Partial<FileCheckMessages>;
}

export const defaultFileInputLabels: FileInputLabels = {
  placeholder: "No file chosen",
  chooseOne: "Choose file",
  chooseMany: "Choose files",
  added: (names, how) => `${names} ${how}.`,
  count: (nText) => `${nText} files`,
  reject: "Can't add this",
  release: "Release to add",
  required: "Required.",
  invalid: "Invalid.",
  removeOne: (name) => `Remove ${name}`,
  removeMany: (nText) => `Remove ${nText} files`,
  cleared: "File choice cleared.",
};

export interface FileInputProps extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  accept?: string;
  multiple?: boolean;
  maxSize?: number;
  maxFiles?: number;
  /** Chosen files (controlled). */
  value?: File[];
  defaultValue?: File[];
  onFilesChange?: (files: File[]) => void;
  onFilesRejected?: (rejections: FileRejection[]) => void;
  /** Text when nothing is chosen. Default "No file chosen". */
  placeholder?: string;
  /** Text of the button. Default "Choose file" (or "Choose files"). */
  buttonLabel?: string;
  /** An icon before the button label, from any source. Decorative. */
  buttonIcon?: React.ReactNode;
  disabled?: boolean;
  /** Name of the native input, so a plain form post carries the files. */
  name?: string;
  required?: boolean;
  id?: string;
  size?: "sm" | "md" | "lg";
  /** Every string, for translation; placeholder and buttonLabel still win. Defaults in defaultFileInputLabels. */
  labels?: Partial<FileInputLabels>;
}

/**
 * A file control the size of a text input: a "Choose file" button and the
 * chosen names. Files can also be dragged onto it or pasted into it.
 */
export function FileInput({
  accept,
  multiple = false,
  maxSize,
  maxFiles,
  value: valueProp,
  defaultValue = [],
  onFilesChange,
  onFilesRejected,
  placeholder: placeholderProp,
  buttonLabel,
  buttonIcon,
  disabled = false,
  name,
  required,
  id,
  size = "md",
  className,
  "aria-describedby": describedBy,
  "aria-invalid": invalid,
  labels,
  ...props
}: FileInputProps) {
  const { locale } = useLocale();
  const t = { ...defaultFileInputLabels, ...labels };
  const placeholder = placeholderProp ?? t.placeholder;
  const num = (n: number) => formatNumber(n, locale);
  const [internal, setInternal] = React.useState<File[]>(defaultValue);
  const files = valueProp ?? internal;
  const inputRef = React.useRef<HTMLInputElement>(null);
  const buttonRef = React.useRef<HTMLButtonElement>(null);
  const namesId = React.useId();
  const field = useFieldControl({ id, "aria-describedby": describedBy, "aria-invalid": invalid });
  const isInvalid = (field["aria-invalid"] ?? invalid) === true || (field["aria-invalid"] ?? invalid) === "true";
  const stateId = React.useId();

  const set = (next: File[]) => {
    if (valueProp === undefined) setInternal(next);
    onFilesChange?.(next);
    sync(next);
  };

  // Keep the native input in step, so form posts carry dropped and pasted files too.
  const sync = (next: File[]) => {
    try {
      const input = inputRef.current;
      if (input && typeof DataTransfer !== "undefined") {
        const dt = new DataTransfer();
        next.forEach((f) => dt.items.add(f));
        input.files = dt.files;
      }
    } catch {
      // Older engines cannot assign files; the controlled value still holds them.
    }
  };

  const add = (incoming: File[], how: FileInputAddMethod) => {
    if (disabled || incoming.length === 0) return 0;
    const { accepted, rejected } = checkFiles(incoming, { accept, maxSize, maxFiles, multiple, count: multiple ? files.length : 0 }, locale, t.fileCheck);
    if (accepted.length) set(multiple ? [...files, ...accepted] : accepted.slice(0, 1));
    if (rejected.length) onFilesRejected?.(rejected);
    announce(
      [accepted.length ? t.added(accepted.map((f) => f.name).join(", "), how) : "", rejected.length ? rejected[0]!.message : ""].filter(Boolean).join(" "),
    );
    return accepted.length;
  };

  const drop = useFileDrop({ accept, maxSize, maxFiles, multiple, count: multiple ? files.length : 0, disabled, onDropFiles: (f) => void add(f, "added") });

  const summary =
    files.length === 0
      ? placeholder
      : files.length === 1
        ? files[0]!.name
        : t.count(num(files.length), files.length);
  const total = files.reduce((n, f) => n + f.size, 0);

  return (
    <div
      data-slot="file-input"
      data-state={disabled ? "disabled" : drop.state}
      data-empty={files.length === 0 || undefined}
      className={cn(
        controlClasses,
        "flex items-center gap-2 ps-1",
        size === "sm" ? "h-8 text-caption" : size === "lg" ? "h-11" : "h-9",
        "has-[[data-slot=file-input-button]:focus-visible]:border-ring",
        "data-[state=accept]:border-foreground data-[state=accept]:bg-foreground/[0.06]",
        "data-[state=partial]:border-warning data-[state=reject]:border-destructive data-[state=reject]:bg-destructive/6",
        isInvalid && "border-destructive",
        disabled && "pointer-events-none opacity-50",
        className,
      )}
      {...drop.handlers}
      onPaste={(event) => {
        const pasted = Array.from(event.clipboardData?.files ?? []);
        if (pasted.length) {
          event.preventDefault();
          add(pasted, "pasted");
        }
      }}
      {...props}
    >
      <input
        ref={inputRef}
        type="file"
        name={name}
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        required={required && files.length === 0}
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
        onChange={(event) => {
          const picked = Array.from(event.target.files ?? []);
          // The native input now holds only the picked files; set() rewrites it with the full list.
          if (add(picked, "chosen") === 0) sync(files);
        }}
      />
      <button
        ref={buttonRef}
        type="button"
        data-slot="file-input-button"
        id={field.id ?? id}
        disabled={disabled}
        // A button supports neither aria-invalid nor aria-required: both states are spoken through
        // the description, from the hidden line below, next to the field's error.
        aria-describedby={[namesId, field["aria-describedby"] ?? describedBy, (isInvalid || required) && stateId].filter(Boolean).join(" ")}
        data-invalid={isInvalid ? "" : undefined}
        onClick={() => inputRef.current?.click()}
        className={cn(
          "inline-flex shrink-0 items-center gap-1.5 rounded-full bg-secondary px-3 text-label text-secondary-foreground shadow-xs pressable focus-ring",
          "hover:bg-raised [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5 [&_[data-icon]]:shrink-0",
          size === "sm" ? "h-6" : size === "lg" ? "h-9" : "h-7",
        )}
      >
        {buttonIcon ? <span aria-hidden="true" className="contents">{buttonIcon}</span> : null}
        {buttonLabel ?? (multiple ? t.chooseMany : t.chooseOne)}
      </button>
      <span
        id={namesId}
        data-slot="file-input-value"
        title={files.map((f) => f.name).join("\n") || undefined}
        className={cn("flex min-w-0 flex-1 items-baseline gap-2", files.length === 0 && "text-muted-foreground")}
      >
        <span className="truncate">{drop.state !== "idle" ? (drop.state === "reject" ? t.reject : t.release) : summary}</span>
        {files.length > 0 && drop.state === "idle" && (
          <span className="shrink-0 text-caption text-muted-foreground tabular-nums">{formatBytes(total, locale)}</span>
        )}
      </span>
      {isInvalid || required ? (
        <span id={stateId} hidden>
          {[required && t.required, isInvalid && t.invalid].filter(Boolean).join(" ")}
        </span>
      ) : null}
      {files.length > 0 && !disabled && (
        <button
          type="button"
          data-slot="file-input-clear"
          aria-label={files.length === 1 ? t.removeOne(files[0]!.name) : t.removeMany(num(files.length), files.length)}
          onClick={() => {
            set([]);
            announce(t.cleared);

            buttonRef.current?.focus();
          }}
          className="me-1 grid size-6 shrink-0 place-content-center rounded-full text-muted-foreground pressable focus-ring hover:bg-accent hover:text-foreground"
        >
          <CloseIcon className="size-3.5" />
        </button>
      )}
    </div>
  );
}
