"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { CheckIcon, ChevronRightIcon, CopyIcon, DownloadIcon, ExternalLinkIcon } from "../lib/icons.tsx";
import { Slot } from "../lib/slot.tsx";
import { StatusGlyph } from "../lib/status.tsx";
import { Elapsed } from "./elapsed.tsx";
import { formatNumber } from "../lib/format.ts";
import { useLocale } from "./locale-provider.tsx";
import { sanitizeFrameUrl } from "../lib/url.ts";

export type ArtifactStatus = "generating" | "ready" | "failed";

/** Every string of Artifact and its parts. Part props like `label` still win. */
export interface ArtifactLabels {
  /** Announced when generation ends; the title is read from ArtifactTitle. */
  ready: (title: string) => string;
  failed: (title: string) => string;
  /** Used in announcements when there is no title. */
  artifact: string;
  generating: string;
  failedStatus: string;
  version: string;
  previousVersion: string;
  nextVersion: string;
  /** "v2 of 3": the version part comes styled. `fmt` formats a number in the locale. */
  versionOf: (version: React.ReactNode, count: number, fmt: (n: number) => string) => React.ReactNode;
  /** "v2". */
  versionShort: (version: number, fmt: (n: number) => string) => string;
  copy: string;
  copied: string;
  copyFailed: string;
  download: (filename: string) => string;
  openInNewTab: string;
}

export const defaultArtifactLabels: ArtifactLabels = {
  ready: (title) => `${title} is ready`,
  failed: (title) => `${title} failed`,
  artifact: "Artifact",
  generating: "Generating",
  failedStatus: "Failed",
  version: "Version",
  previousVersion: "Previous version",
  nextVersion: "Next version",
  versionOf: (version, count, f) => (
    <>
      {version} of {f(count)}
    </>
  ),
  versionShort: (v, f) => `v${f(v)}`,
  copy: "Copy",
  copied: "Copied",
  copyFailed: "Could not copy",
  download: (filename) => `Download ${filename}`,
  openInNewTab: "Open in new tab",
};

interface ArtifactContextValue {
  status: ArtifactStatus;
  startedAt?: Date | number;
  titleId: string;
  labels: ArtifactLabels;
}

const useArtifactLabels = () => React.useContext(ArtifactContext)?.labels ?? defaultArtifactLabels;

const ArtifactContext = React.createContext<ArtifactContextValue | null>(null);

function useArtifact(part: string) {
  const ctx = React.useContext(ArtifactContext);
  if (!ctx) throw new Error(`<${part}> must be used inside <Artifact>`);
  return ctx;
}

export interface ArtifactProps extends React.ComponentProps<"section"> {
  status?: ArtifactStatus;
  /** When generation started; the header shows how long it has taken. */
  startedAt?: Date | number;
  /** Every string of the parts, for translation. Defaults in defaultArtifactLabels. */
  labels?: Partial<ArtifactLabels>;
}

/**
 * Something the agent made: a document, a file, a preview. It has a name,
 * versions and the actions a person takes on a finished thing.
 */
export function Artifact({ status = "ready", startedAt, labels: labelsProp, className, ...props }: ArtifactProps) {
  const labels = React.useMemo(() => ({ ...defaultArtifactLabels, ...labelsProp }), [labelsProp]);
  const wording = React.useRef(labels);
  // Read by effects and callbacks; updated after render, never during it.
  React.useLayoutEffect(() => {
    wording.current = labels;
  });
  const id = React.useId();
  const titleId = `${id}-title`;
  const ref = React.useRef<HTMLElement>(null);
  const previous = React.useRef(status);
  React.useEffect(() => {
    if (previous.current === "generating" && status !== "generating") {
      const t = wording.current;
      const title = ref.current?.querySelector(`[id="${titleId}"]`)?.textContent ?? t.artifact;
      announce(status === "ready" ? t.ready(title) : t.failed(title));
    }
    previous.current = status;
  }, [status, titleId]);
  const value = React.useMemo(() => ({ status, startedAt, titleId, labels }), [status, startedAt, titleId, labels]);
  return (
    <ArtifactContext value={value}>
      <section
        ref={ref}
        data-slot="artifact"
        data-status={status}
        aria-labelledby={titleId}
        aria-busy={status === "generating" || undefined}
        className={cn(
          "grid overflow-hidden rounded-2xl border bg-card text-card-foreground transition-colors motion-hover",
          status === "failed" ? "border-destructive/50" : status === "generating" ? "border-ai-border" : "border-border",
          className,
        )}
        {...props}
      />
    </ArtifactContext>
  );
}

export function ArtifactHeader({ className, ...props }: React.ComponentProps<"header">) {
  return (
    <header
      data-slot="artifact-header"
      className={cn("flex min-h-14 flex-wrap items-center gap-x-3 gap-y-2 border-b border-border py-2.5 pr-2.5 pl-4", className)}
      {...props}
    />
  );
}

export function ArtifactTitle({ className, children, ...props }: React.ComponentProps<"h3">) {
  const { titleId } = useArtifact("ArtifactTitle");
  return (
    <h3 data-slot="artifact-title" id={titleId} className={cn("min-w-0 truncate font-display text-heading-4", className)} {...props}>
      {children}
    </h3>
  );
}

/**
 * What kind of thing it is, as an icon from any source: an SVG (lucide,
 * heroicons…), an icon font span marked `data-icon`, or an `<img>`. Decorative.
 */
export function ArtifactIcon({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="artifact-icon"
      aria-hidden="true"
      className={cn(
        "grid size-9 shrink-0 place-content-center rounded-lg bg-ai-muted text-ai",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4 [&_img]:size-4",
        className,
      )}
      {...props}
    />
  );
}

/** Kind, size, language: one quiet line. Shows generation time or failure while not ready. */
export function ArtifactMeta({ className, children, ...props }: React.ComponentProps<"p">) {
  const { status, startedAt, labels } = useArtifact("ArtifactMeta");
  return (
    <p data-slot="artifact-meta" className={cn("flex items-center gap-2 text-caption tabular-nums text-muted-foreground", className)} {...props}>
      {status === "generating" ? (
        <>
          <StatusGlyph status="running" label="" />
          <span className="font-medium text-ai">{labels.generating}</span>
          {startedAt !== undefined ? <Elapsed since={startedAt} /> : null}
        </>
      ) : status === "failed" ? (
        <>
          <StatusGlyph status="error" label="" />
          <span className="font-medium text-destructive">{labels.failedStatus}</span>
        </>
      ) : (
        children
      )}
    </p>
  );
}

export interface ArtifactVersionsProps extends Omit<React.ComponentProps<"div">, "onChange"> {
  /** Number of versions. */
  count: number;
  /** 1-based version shown. */
  value: number;
  onValueChange: (version: number) => void;
}

/** Step between versions the agent produced: ‹ v2 of 3 ›. */
export function ArtifactVersions({ count, value, onValueChange, className, ...props }: ArtifactVersionsProps) {
  const t = useArtifactLabels();
  const { locale } = useLocale();
  const fmt = (n: number) => formatNumber(n, locale);
  // Whole versions only, and the one shown always within 1…count: never "v99 of 3" or NaN.
  const total = Number.isFinite(count) ? Math.floor(count) : 0;
  if (total < 2) return null;
  const current = Number.isFinite(value) ? Math.min(Math.max(Math.round(value), 1), total) : 1;
  const btn =
    "inline-grid size-8 place-content-center rounded-full text-muted-foreground pressable hover:bg-accent hover:text-foreground focus-ring disabled:pointer-events-none disabled:opacity-50";
  return (
    <div data-slot="artifact-versions" role="group" aria-label={t.version} className={cn("flex items-center text-caption tabular-nums", className)} {...props}>
      <button type="button" aria-label={t.previousVersion} disabled={current <= 1} onClick={() => onValueChange(current - 1)} className={btn}>
        <ChevronRightIcon aria-hidden="true" className="size-3.5 rotate-180 rtl:rotate-0" />
      </button>
      <span className="px-1 text-muted-foreground">
        {t.versionOf(<span className="font-semibold text-foreground">{t.versionShort(current, fmt)}</span>, total, fmt)}
      </span>
      <button type="button" aria-label={t.nextVersion} disabled={current >= total} onClick={() => onValueChange(current + 1)} className={btn}>
        <ChevronRightIcon aria-hidden="true" className="size-3.5 rtl:rotate-180" />
      </button>
    </div>
  );
}

export function ArtifactActions({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="artifact-actions" className={cn("ml-auto flex items-center gap-0.5", className)} {...props} />;
}

export interface ArtifactActionProps extends React.ComponentProps<"button"> {
  /** Accessible name; also the tooltip text via `title`. */
  label: string;
  asChild?: boolean;
}

/** An icon button in the header. Disabled until the artifact is ready. */
export function ArtifactAction({ label, asChild = false, disabled, className, children, ...props }: ArtifactActionProps) {
  const { status } = useArtifact("ArtifactAction");
  const Comp = asChild ? Slot : "button";
  const off = disabled ?? status !== "ready";
  return (
    <Comp
      data-slot="artifact-action"
      aria-label={label}
      title={label}
      {...(asChild ? { "aria-disabled": off || undefined, tabIndex: off ? -1 : undefined } : { type: "button" as const, disabled: off })}
      className={cn(
        "inline-grid size-9 place-content-center rounded-full text-muted-foreground pressable",
        "hover:bg-accent hover:text-foreground focus-ring",
        "disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4 [&_img]:size-4",
        className,
      )}
      {...props}
    >
      {children}
    </Comp>
  );
}

export interface ArtifactCopyProps extends Omit<ArtifactActionProps, "label" | "asChild" | "value"> {
  /** Text to copy, or a function that returns it at click time. */
  value: string | (() => string);
  label?: string;
}

export function ArtifactCopy({ value, label: labelProp, onClick, ...props }: ArtifactCopyProps) {
  const t = useArtifactLabels();
  const label = labelProp ?? t.copy;
  const [copied, setCopied] = React.useState(false);
  React.useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);
  return (
    <ArtifactAction
      data-slot="artifact-copy"
      label={copied ? t.copied : label}
      onClick={async (event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        try {
          await navigator.clipboard.writeText(typeof value === "function" ? value() : value);
          setCopied(true);
          announce(t.copied);
        } catch {
          announce(t.copyFailed);
        }
      }}
      {...props}
    >
      {copied ? <CheckIcon /> : <CopyIcon />}
    </ArtifactAction>
  );
}

export interface ArtifactDownloadProps extends Omit<ArtifactActionProps, "label" | "asChild" | "type"> {
  /** File name to save as. */
  filename: string;
  /** Content to save, or a URL with `href`. */
  data?: string | Blob | (() => string | Blob);
  href?: string;
  /** MIME type when `data` is a string. Default text/plain. */
  type?: string;
  label?: string;
}

export function ArtifactDownload({ filename, data, href: hrefProp, type = "text/plain", label, onClick, disabled, ...props }: ArtifactDownloadProps) {
  const t = useArtifactLabels();
  // A URL from elsewhere is followed only when it is http(s), blob: or relative; with nothing safe to save, the action is off.
  const href = hrefProp === undefined ? undefined : (sanitizeFrameUrl(hrefProp) ?? undefined);
  const unusable = href === undefined && data === undefined;
  return (
    <ArtifactAction
      data-slot="artifact-download"
      label={label ?? t.download(filename)}
      disabled={disabled ?? (unusable ? true : undefined)}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        const a = document.createElement("a");
        let url = href;
        if (!url && data !== undefined) {
          const content = typeof data === "function" ? data() : data;
          url = URL.createObjectURL(typeof content === "string" ? new Blob([content], { type }) : content);
        }
        if (!url) return;
        a.href = url;
        a.download = filename;
        a.click();
        if (!href) setTimeout(() => URL.revokeObjectURL(url), 0);
      }}
      {...props}
    >
      <DownloadIcon />
    </ArtifactAction>
  );
}

export interface ArtifactOpenProps extends Omit<React.ComponentProps<"a">, "children"> {
  href: string;
  label?: string;
}

/** Opens the artifact in a new tab. */
export function ArtifactOpen({ href: hrefProp, label, ...props }: ArtifactOpenProps) {
  const t = useArtifactLabels();
  // data:, javascript: and other schemes never become a link: nothing is rendered.
  const href = sanitizeFrameUrl(hrefProp);
  if (href === null) return null;
  return (
    <ArtifactAction label={label ?? t.openInNewTab} asChild>
      <a data-slot="artifact-open" href={href} target="_blank" rel="noreferrer" {...props}>
        <ExternalLinkIcon />
      </a>
    </ArtifactAction>
  );
}

/** The body. While generating it shows what exists so far; when failed, put the error here. */
export function ArtifactContent({ className, ...props }: React.ComponentProps<"div">) {
  const { status } = useArtifact("ArtifactContent");
  return (
    <div
      data-slot="artifact-content"
      data-status={status}
      className={cn(
        "relative min-h-24 overflow-auto p-4 text-body-sm",
        status === "generating" && "text-muted-foreground",
        status === "failed" && "text-destructive",
        className,
      )}
      {...props}
    />
  );
}

export function ArtifactFooter({ className, ...props }: React.ComponentProps<"footer">) {
  return (
    <footer
      data-slot="artifact-footer"
      className={cn("flex items-center gap-2 border-t border-border px-4 py-2.5 text-caption text-muted-foreground", className)}
      {...props}
    />
  );
}
