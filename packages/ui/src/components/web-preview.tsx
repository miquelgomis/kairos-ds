"use client";

import * as React from "react";
import { ToggleGroup as ToggleGroupPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { ExternalLinkIcon, ReloadIcon } from "../lib/icons.tsx";
import { Elapsed } from "./elapsed.tsx";
import { formatNumber } from "../lib/format.ts";
import { useLocale } from "./locale-provider.tsx";
import { sanitizeFrameUrl } from "../lib/url.ts";


export type WebPreviewDevice = "desktop" | "tablet" | "mobile";

const deviceWidth: Record<WebPreviewDevice, number | undefined> = { desktop: undefined, tablet: 768, mobile: 390 };
export interface WebPreviewLabels {
  reload: string;
  address: string;
  loading: string;
  width: string;
  devices: Record<WebPreviewDevice, string>;
  /** A device button's name; width is in pixels, formatted in the locale, or undefined for full width. */
  device: (name: string, width?: string) => string;
  openInNewTab: string;
  /** Shown instead of the frame, and when a typed address is refused: only http(s), blob: and relative addresses load. */
  blocked: string;
}

export const defaultWebPreviewLabels: WebPreviewLabels = {
  reload: "Reload",
  address: "Address",
  loading: "Loading",
  width: "Width",
  devices: { desktop: "Desktop", tablet: "Tablet", mobile: "Mobile" },
  device: (name, width) => `${name}${width ? `, ${width} pixels` : ""}`,
  openInNewTab: "Open in new tab",
  blocked: "This address can't be shown here. Only http and https pages load.",
};

function DeviceGlyph({ device }: { device: WebPreviewDevice }) {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" aria-hidden="true">
      {device === "desktop" ? <path d="M2 3.5h12v7.5H2zM6 13.5h4M8 11v2.5" /> : null}
      {device === "tablet" ? <rect x="3.5" y="2" width="9" height="12" rx="1.25" /> : null}
      {device === "mobile" ? <rect x="5" y="2" width="6" height="12" rx="1.25" /> : null}
    </svg>
  );
}

export interface WebPreviewProps extends Omit<React.ComponentProps<"section">, "onLoad"> {
  /** The page to show. Controlled: change it to navigate. */
  src: string;
  /** Names the frame for assistive tech, e.g. "Preview of the checkout page". */
  title: string;
  /** Called when the person submits a new address in the URL bar. Omit to make the bar read-only. */
  onNavigate?: (url: string) => void;
  device?: WebPreviewDevice;
  defaultDevice?: WebPreviewDevice;
  onDeviceChange?: (device: WebPreviewDevice) => void;
  /** Frame height in px. Default 480. */
  height?: number;
  /** iframe sandbox. Default "allow-scripts allow-forms allow-popups". */
  sandbox?: string;
  /** Called when the frame finishes loading. */
  onLoad?: () => void;
  /** Every string, for translation. Defaults in defaultWebPreviewLabels. */
  labels?: Partial<WebPreviewLabels>;
}

const noopSubscribe = () => () => {};

/**
 * The time `key` last changed (first read: now). The clock is read in getSnapshot, not in render,
 * and never on the server: null there and in the hydrating render, since Next.js (cacheComponents)
 * cannot prerender a Client Component that reads the clock while it renders.
 */
function useChangedAt(key: unknown): number | null {
  const last = React.useRef<{ key: unknown; at: number } | null>(null);
  const read = () => {
    if (!last.current || !Object.is(last.current.key, key)) last.current = { key, at: Date.now() };
    return last.current.at;
  };
  return React.useSyncExternalStore(noopSubscribe, read, () => null);
}

/**
 * A frame for a page the agent built or opened, with an address bar,
 * reload, device widths and an honest loading state: how long it has been
 * loading, not a spinner.
 */
export function WebPreview({
  src,
  title,
  onNavigate,
  device: deviceProp,
  defaultDevice = "desktop",
  onDeviceChange,
  height = 480,
  sandbox = "allow-scripts allow-forms allow-popups",
  onLoad,
  labels,
  className,
  ...props
}: WebPreviewProps) {
  const t = { ...defaultWebPreviewLabels, ...labels };
  const { locale } = useLocale();
  const [uncontrolled, setUncontrolled] = React.useState(defaultDevice);
  const device = deviceProp ?? uncontrolled;
  const [draft, setDraft] = React.useState(src);
  const [reloads, setReloads] = React.useState(0);
  // "src": loading since the src was set, an instant known once hydrated (the server render reads no clock).
  const [loadingFrom, setLoadingFrom] = React.useState<number | null | "src">("src");
  const urlId = React.useId();
  const blockedId = React.useId();
  // The page is not trusted by design: data:, javascript: and other schemes never reach the frame or the link.
  const safeSrc = sanitizeFrameUrl(src);
  const [refused, setRefused] = React.useState(false);
  // Render the frame after hydration: a server-rendered iframe can finish loading before React listens for onLoad.
  const mounted = React.useSyncExternalStore(noopSubscribe, () => true, () => false);

  // A new src resets the address field and starts loading again.
  const srcSince = useChangedAt(src);
  const [prevSrc, setPrevSrc] = React.useState(src);
  if (src !== prevSrc) {
    setPrevSrc(src);
    setDraft(src);
    setRefused(false);
    setLoadingFrom("src");
  }
  const loadingSince = safeSrc === null ? null : loadingFrom === "src" ? (srcSince ?? 0) : loadingFrom;
  const blocked = safeSrc === null || refused;

  const width = deviceWidth[device];

  return (
    <section
      data-slot="web-preview"
      data-device={device}
      data-state={safeSrc === null ? "blocked" : loadingSince === null ? "ready" : "loading"}
      aria-label={title}
      className={cn("grid overflow-hidden rounded-2xl border border-border bg-card text-card-foreground", className)}
      {...props}
    >
      <div data-slot="web-preview-toolbar" className="flex items-center gap-1.5 border-b border-border p-2">
        <button
          type="button"
          data-slot="web-preview-reload"
          aria-label={t.reload}
          onClick={() => {
            setReloads((r) => r + 1);
            setLoadingFrom(Date.now());
          }}
          className="inline-grid size-9 shrink-0 place-content-center rounded-full text-muted-foreground pressable hover:bg-accent hover:text-foreground focus-ring"
        >
          <ReloadIcon aria-hidden="true" className="size-4" />
        </button>
        <form
          data-slot="web-preview-url"
          className="relative flex min-w-0 flex-1 items-center"
          onSubmit={(event) => {
            event.preventDefault();
            const next = draft.trim();
            if (next && next !== src && sanitizeFrameUrl(next) === null) setRefused(true);
            else if (next && next !== src) onNavigate?.(next);
            else if (next === src) {
              setReloads((r) => r + 1);
              setLoadingFrom(Date.now());
            }
          }}
        >
          <label htmlFor={urlId} className="sr-only">{t.address}</label>
          <input
            id={urlId}
            value={draft}
            readOnly={!onNavigate}
            onChange={(event) => {
              setDraft(event.target.value);
              setRefused(false);
            }}
            aria-invalid={blocked || undefined}
            aria-describedby={blocked ? blockedId : undefined}
            spellCheck={false}
            autoComplete="off"
            className={cn(
              "h-9 w-full min-w-0 rounded-lg border border-input bg-background px-3 font-mono text-code text-foreground",
              "transition-[border-color] motion-hover hover:border-foreground focus-visible:border-ring focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring",
              "read-only:hover:border-input",
              loadingSince !== null && "pr-24",
            )}
          />
          {loadingSince !== null ? (
            <span className="pointer-events-none absolute right-3 flex items-center gap-1.5 text-caption text-ai">
              <span aria-hidden="true">{t.loading}</span>
              <Elapsed since={loadingSince} aria-hidden="true" />
            </span>
          ) : null}
        </form>
        <ToggleGroupPrimitive.Root
          type="single"
          data-slot="web-preview-devices"
          aria-label={t.width}
          value={device}
          onValueChange={(value) => {
            if (!value) return;
            setUncontrolled(value as WebPreviewDevice);
            onDeviceChange?.(value as WebPreviewDevice);
          }}
          className="hidden shrink-0 items-center rounded-full bg-foreground/10 p-0.5 sm:flex"
        >
          {(Object.keys(deviceWidth) as WebPreviewDevice[]).map((d) => (
            <ToggleGroupPrimitive.Item
              key={d}
              value={d}
              aria-label={t.device(t.devices[d], deviceWidth[d] ? formatNumber(deviceWidth[d], locale) : undefined)}
              title={t.devices[d]}
              className={cn(
                "inline-grid h-8 w-9 place-content-center rounded-full text-muted-foreground pressable",
                "hover:text-foreground focus-ring",
                "data-[state=on]:bg-card data-[state=on]:text-foreground data-[state=on]:shadow-sm",
                "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
              )}
            >
              <DeviceGlyph device={d} />
            </ToggleGroupPrimitive.Item>
          ))}
        </ToggleGroupPrimitive.Root>
        {safeSrc !== null ? (
        <a
          href={safeSrc}
          target="_blank"
          rel="noreferrer"
          aria-label={t.openInNewTab}
          title={t.openInNewTab}
          data-slot="web-preview-open"
          className="inline-grid size-9 shrink-0 place-content-center rounded-full text-muted-foreground pressable hover:bg-accent hover:text-foreground focus-ring"
        >
          <ExternalLinkIcon aria-hidden="true" className="size-4" />
        </a>
        ) : null}
      </div>
      {blocked ? (
        <p id={blockedId} role="alert" data-slot="web-preview-blocked" className="border-b border-border px-3 py-2 text-caption text-destructive">
          {t.blocked}
        </p>
      ) : null}
      <div data-slot="web-preview-stage" className="relative grid justify-items-center overflow-auto bg-foreground/5" style={{ height }}>
        {mounted && safeSrc !== null ? (
          <iframe
            key={reloads}
            data-slot="web-preview-frame"
            src={safeSrc}
            title={title}
            sandbox={sandbox}
            onLoad={() => {
              setLoadingFrom(null);
              onLoad?.();
            }}
            aria-busy={loadingSince !== null || undefined}
            className={cn(
              "h-full w-full bg-background transition-[width,opacity] motion-layout",
              width !== undefined && "border-x border-border",
              loadingSince !== null && "opacity-60",
            )}
            style={{ maxWidth: width ?? "100%" }}
          />
        ) : null}
      </div>
    </section>
  );
}
