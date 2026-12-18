"use client";

import * as React from "react";
import { Check, ImageOff, TriangleAlert, X } from "lucide-react";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { sanitizeImageSrc } from "../lib/url.ts";
import { useLocale } from "./locale-provider.tsx";
import {
  SeoLengthMeter,
  truncateForPreview,
  type SeoLengthMeterLabels,
} from "./seo-preview.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs.tsx";

/**
 * The shapes a shared link takes. Each crops the same og:image differently:
 * large 1.91:1, wide 2:1, square 1:1, message 1.91:1 in a narrow bubble, chat
 * at the image's own shape.
 */
export type OgFormat = "large" | "wide" | "square" | "message" | "chat";

export const ogFormats: readonly OgFormat[] = [
  "large",
  "wide",
  "square",
  "message",
  "chat",
];

/** Width ÷ height each format crops to. `null`: shown at the image's own shape. */
export const ogFormatRatio: Record<OgFormat, number | null> = {
  large: 1.91,
  wide: 2,
  square: 1,
  message: 1.91,
  chat: null,
};

/** The recommended og:image size and the minimum most apps accept for a large card. */
export const OG_IMAGE_RECOMMENDED = { width: 1200, height: 630 } as const;
export const OG_IMAGE_MINIMUM = { width: 600, height: 315 } as const;

export type OgIssue =
  | "noImage"
  | "imageError"
  | "tooSmall"
  | "belowRecommended"
  | "aspect"
  | "noAlt";

export type OgIssueSeverity = "error" | "warning";

export const ogIssueSeverity: Record<OgIssue, OgIssueSeverity> = {
  noImage: "error",
  imageError: "error",
  tooSmall: "error",
  belowRecommended: "warning",
  aspect: "warning",
  noAlt: "warning",
};

export interface OgImage {
  src: string;
  /** og:image:width. Read from the image once it loads when left out. */
  width?: number;
  /** og:image:height. */
  height?: number;
}

export interface OgPreviewLabels {
  untitled: string;
  /** The format tabs, for assistive tech. */
  views: string;
  /** The tab that shows every format. */
  all: string;
  formats: Record<OgFormat, { name: string; usedBy: string }>;
  /** Ratio badge of the chat format, which keeps the image's shape. */
  ownShape: string;
  /** Badge when a format shows no image. */
  textOnly: string;
  /** Badge on the format X uses, from `twitterCard`. */
  xCard: string;
  /** How much a format cuts from this image; pct comes formatted ("48%"). */
  crop: {
    none: string;
    width: (pct: string) => string;
    height: (pct: string) => string;
  };
  /** Legend of the safe-area overlay. */
  safeArea: string;
  checks: string;
  /** "1200 × 630 px · 1.91:1"; numbers come formatted. */
  imageInfo: (width: string, height: string, ratio: string) => string;
  imageSizeUnknown: string;
  noProblems: string;
  /** Spoken before each issue. */
  severity: Record<OgIssueSeverity, string>;
  issues: {
    noImage: string;
    imageError: string;
    tooSmall: (width: string, height: string) => string;
    belowRecommended: (width: string, height: string) => string;
    aspect: (ratio: string, pct: string) => string;
    noAlt: string;
  };
  title: string;
  description: string;
  /** Strings of the two length meters. */
  meter?: Partial<SeoLengthMeterLabels>;
}

export const defaultOgPreviewLabels: OgPreviewLabels = {
  untitled: "Untitled",
  views: "Share preview formats",
  all: "All formats",
  formats: {
    large: {
      name: "Large card",
      usedBy: "Facebook, LinkedIn and most link previews",
    },
    wide: {
      name: "Wide card",
      usedBy: "X with a summary_large_image card",
    },
    square: {
      name: "Square thumbnail",
      usedBy: "X with a summary card, compact previews, small images in messengers",
    },
    message: {
      name: "Message bubble",
      usedBy: "Typically WhatsApp, iMessage and Telegram with a large image",
    },
    chat: {
      name: "Chat unfurl",
      usedBy: "Typically Slack, Discord and Teams: the whole image, scaled down",
    },
  },
  ownShape: "Own shape",
  textOnly: "Text only",
  xCard: "X uses this",
  crop: {
    none: "Shows the whole image",
    width: (pct) => `Cuts ${pct} of the width`,
    height: (pct) => `Cuts ${pct} of the height`,
  },
  safeArea:
    "Dashed outlines: what the square (1:1) and wide (2:1) crops keep. The shaded sides are lost in the square thumbnail.",
  checks: "Checks",
  imageInfo: (width, height, ratio) => `Image ${width} × ${height} px · ${ratio}:1`,
  imageSizeUnknown: "Image size not known yet",
  noProblems: "Ready to share",
  severity: { error: "Problem", warning: "Worth fixing" },
  issues: {
    noImage:
      "No og:image: apps show a text-only card, or pick any image from the page.",
    imageError: "The image did not load: apps will show a text-only card.",
    tooSmall: (width, height) =>
      `Smaller than ${width} × ${height}: most apps show a small thumbnail instead of a large card.`,
    belowRecommended: (width, height) =>
      `Smaller than the recommended ${width} × ${height}: it may look soft on sharp screens.`,
    aspect: (ratio, pct) =>
      `The image is ${ratio}:1, far from 1.91:1: the large card cuts ${pct} of it.`,
    noAlt:
      "No image description (og:image:alt): people using screen readers in the app hear nothing about it.",
  },
  title: "Title",
  description: "Description",
};

/**
 * The part of an image a centred, cover-fitted frame keeps, as fractions of
 * the image's width and height. Bad ratios give the whole image.
 */
export function ogCrop(
  imageRatio: number,
  frameRatio: number
): { width: number; height: number } {
  if (!(imageRatio > 0) || !(frameRatio > 0) || !Number.isFinite(imageRatio) || !Number.isFinite(frameRatio))
    return { width: 1, height: 1 };
  return imageRatio >= frameRatio
    ? { width: frameRatio / imageRatio, height: 1 }
    : { width: 1, height: imageRatio / frameRatio };
}

const positive = (n: unknown): n is number =>
  typeof n === "number" && Number.isFinite(n) && n > 0;

const str = (v: unknown): string => (typeof v === "string" ? v : "");

/** What can be said about an og:image without fetching anything. */
export function checkOgImage({
  src,
  width,
  height,
  failed = false,
  alt,
}: {
  src?: string | null;
  width?: number | null;
  height?: number | null;
  failed?: boolean;
  alt?: string | null;
}): OgIssue[] {
  // A javascript: or other unsafe source is no image at all: no app will show it.
  if (!sanitizeImageSrc(str(src).trim() || null)) return ["noImage"];
  if (failed) return ["imageError"];
  const out: OgIssue[] = [];
  if (positive(width) && positive(height)) {
    if (width < OG_IMAGE_MINIMUM.width || height < OG_IMAGE_MINIMUM.height)
      out.push("tooSmall");
    else if (
      width < OG_IMAGE_RECOMMENDED.width ||
      height < OG_IMAGE_RECOMMENDED.height
    )
      out.push("belowRecommended");
    if (Math.abs(width / height - 1.91) / 1.91 > 0.1) out.push("aspect");
  }
  if (!str(alt).trim()) out.push("noAlt");
  return out;
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export interface OgPreviewProps
  extends Omit<React.ComponentProps<"div">, "title"> {
  /** og:title. */
  title: string;
  /** og:description. */
  description: string;
  /** og:url, the page's full address. Only the host is shown. */
  url: string;
  /** og:site_name. */
  siteName?: string;
  /** og:image: a URL, or the URL with og:image:width / og:image:height. */
  image?: string | OgImage | null;
  /** og:image:alt. */
  imageAlt?: string;
  /** twitter:card. Marks which format X uses. Default summary_large_image. */
  twitterCard?: "summary" | "summary_large_image";
  /** Which formats, in order. Default all five. */
  formats?: readonly OgFormat[];
  /** Tab shown first: one format or all of them. Default "all". */
  defaultView?: OgFormat | "all";
  /** Controlled tab. */
  view?: OgFormat | "all";
  onViewChange?: (view: OgFormat | "all") => void;
  /** Outline what the 1:1 and 2:1 crops keep on the large card. Default false. */
  safeArea?: boolean;
  /** Image checks and length meters under the previews. Default true. */
  checks?: boolean;
  /** Character ranges for the meters. Defaults: title 30–60, description 70–160. */
  limits?: { title?: [number, number]; description?: [number, number] };
  locale?: string;
  /** Every string, for translation. Defaults in defaultOgPreviewLabels. */
  labels?: Partial<OgPreviewLabels>;
}

interface Shared {
  title: string;
  description: string;
  host: string;
  siteName: string;
  src: string | null;
  alt: string;
  ratio: number | null;
  t: OgPreviewLabels;
  onLoad: (e: React.SyntheticEvent<HTMLImageElement>) => void;
  onError: () => void;
}

function Img({
  s,
  className,
}: {
  s: Shared;
  className?: string;
}) {
  if (!s.src) return null;
  return (
    <img
      data-slot="og-preview-image"
      src={s.src}
      alt={s.alt}
      decoding="async"
      onLoad={s.onLoad}
      onError={s.onError}
      className={cn("block", className)}
    />
  );
}

const hostLine = (s: Shared) =>
  s.siteName && s.siteName !== s.host ? `${s.host} · ${s.siteName}` : s.host;

/** Long unbroken strings (a URL as the title) wrap instead of widening the card. */
const wrap = "[overflow-wrap:anywhere]";

function LargeCard({ s, safeArea }: { s: Shared; safeArea: boolean }) {
  const r = s.ratio ?? 1.91;
  const frame = ogCrop(r, 1.91);
  const sq = ogCrop(r, 1);
  const wide = ogCrop(r, 2);
  const rel = (c: { width: number; height: number }) => ({
    width: `${Math.min(1, c.width / frame.width) * 100}%`,
    height: `${Math.min(1, c.height / frame.height) * 100}%`,
  });
  const sqBox = rel(sq);
  return (
    <div
      data-slot="og-preview-large"
      className="w-full max-w-[32rem] overflow-hidden rounded-xl border border-border bg-card"
    >
      {s.src ? (
        <div className="relative aspect-[1.91/1] overflow-hidden bg-foreground/5">
          <Img s={s} className="size-full object-cover" />
          {safeArea ? (
            <div
              data-slot="og-preview-safe-area"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 grid place-items-center"
            >
              <span
                className="absolute inset-y-0 start-0 bg-background/65"
                style={{ width: `calc((100% - ${sqBox.width}) / 2)` }}
              />
              <span
                className="absolute inset-y-0 end-0 bg-background/65"
                style={{ width: `calc((100% - ${sqBox.width}) / 2)` }}
              />
              <span
                className="absolute rounded-xs border-2 border-dashed border-foreground"
                style={sqBox}
              >
                <span className="absolute start-1 top-1 rounded-xs bg-foreground px-1 font-mono text-[0.625rem] leading-4 text-background">
                  1:1
                </span>
              </span>
              <span
                className="absolute border border-dashed border-foreground/80"
                style={rel(wide)}
              >
                <span className="absolute end-1 bottom-1 rounded-xs bg-foreground px-1 font-mono text-[0.625rem] leading-4 text-background">
                  2:1
                </span>
              </span>
            </div>
          ) : null}
        </div>
      ) : null}
      <div className={cn("grid gap-0.5 p-3.5", s.src && "border-t border-border")}>
        <span className="truncate text-caption text-muted-foreground uppercase">
          {s.host}
        </span>
        <span className={cn("line-clamp-2 font-semibold text-pretty", wrap)}>
          {truncateForPreview(s.title || s.t.untitled, 90)}
        </span>
        {s.description ? (
          <span className={cn("line-clamp-1 text-body-sm text-muted-foreground", wrap)}>
            {truncateForPreview(s.description, 160)}
          </span>
        ) : null}
      </div>
    </div>
  );
}

function WideCard({ s }: { s: Shared }) {
  if (!s.src)
    return (
      <div
        data-slot="og-preview-wide"
        className="grid w-full max-w-[32rem] gap-0.5 rounded-2xl border border-border bg-card p-3.5"
      >
        <span className="truncate text-caption text-muted-foreground">{s.host}</span>
        <span className={cn("line-clamp-2 font-semibold", wrap)}>
          {truncateForPreview(s.title || s.t.untitled, 70)}
        </span>
      </div>
    );
  return (
    <div data-slot="og-preview-wide" className="grid w-full max-w-[32rem] gap-1.5">
      <div className="relative aspect-[2/1] overflow-hidden rounded-2xl border border-border bg-foreground/5">
        <Img s={s} className="size-full object-cover" />
        <span
          className={cn(
            "absolute start-2.5 bottom-2.5 max-w-[calc(100%-1.25rem)] truncate rounded-md bg-ink px-2 py-0.5 text-caption text-ink-foreground",
            wrap
          )}
        >
          {truncateForPreview(s.title || s.t.untitled, 70)}
        </span>
      </div>
      <span className="truncate text-caption text-muted-foreground">{s.host}</span>
    </div>
  );
}

function SquareCard({ s }: { s: Shared }) {
  return (
    <div
      data-slot="og-preview-square"
      className="flex w-full max-w-[32rem] overflow-hidden rounded-xl border border-border bg-card"
    >
      {s.src ? (
        <div className="aspect-square w-[min(8rem,32%)] shrink-0 overflow-hidden border-e border-border bg-foreground/5">
          <Img s={s} className="size-full object-cover" />
        </div>
      ) : null}
      <div className="grid min-w-0 content-center gap-0.5 p-3">
        <span className="truncate text-caption text-muted-foreground">{s.host}</span>
        <span className={cn("line-clamp-2 text-body-sm font-semibold", wrap)}>
          {truncateForPreview(s.title || s.t.untitled, 70)}
        </span>
        {s.description ? (
          <span className={cn("line-clamp-2 text-caption text-muted-foreground", wrap)}>
            {truncateForPreview(s.description, 120)}
          </span>
        ) : null}
      </div>
    </div>
  );
}

function MessageBubble({ s, url }: { s: Shared; url: string }) {
  return (
    <div data-slot="og-preview-message" className="flex w-full justify-end">
      <div className="grid w-[min(18rem,100%)] gap-1.5 rounded-2xl rounded-ee-sm bg-raised p-1.5 shadow-xs">
        <div className="overflow-hidden rounded-xl bg-card">
          {s.src ? (
            <div className="aspect-[1.91/1] overflow-hidden bg-foreground/5">
              <Img s={s} className="size-full object-cover" />
            </div>
          ) : null}
          <div className="grid gap-0.5 px-2.5 py-2">
            <span className={cn("line-clamp-2 text-body-sm font-semibold", wrap)}>
              {truncateForPreview(s.title || s.t.untitled, 70)}
            </span>
            {s.description ? (
              <span className={cn("line-clamp-2 text-caption text-muted-foreground", wrap)}>
                {truncateForPreview(s.description, 120)}
              </span>
            ) : null}
            <span className="truncate text-caption text-muted-foreground">{s.host}</span>
          </div>
        </div>
        <span
          dir="ltr"
          className={cn("line-clamp-2 px-1.5 pb-0.5 text-start text-caption text-foreground underline underline-offset-2", wrap)}
        >
          {url}
        </span>
      </div>
    </div>
  );
}

function ChatUnfurl({ s }: { s: Shared }) {
  return (
    <div
      data-slot="og-preview-chat"
      className="grid w-full max-w-[26rem] gap-1 border-s-4 border-rule ps-3"
    >
      <span className="truncate text-caption font-semibold text-foreground">
        {s.siteName || s.host}
      </span>
      <span className={cn("line-clamp-2 text-body-sm font-semibold underline underline-offset-2", wrap)}>
        {truncateForPreview(s.title || s.t.untitled, 90)}
      </span>
      {s.description ? (
        <span className={cn("line-clamp-3 text-body-sm text-muted-foreground", wrap)}>
          {truncateForPreview(s.description, 200)}
        </span>
      ) : null}
      {s.src ? (
        <Img
          s={s}
          className="mt-1.5 h-auto max-h-56 w-auto max-w-full rounded-lg border border-border"
        />
      ) : null}
    </div>
  );
}

/**
 * How a page's OpenGraph image and tags look when the link is shared: the
 * same image as each kind of app crops it (large 1.91:1 card, wide 2:1, square
 * thumbnail, message bubble, chat unfurl), with checks for its size, shape and
 * description. Renders the values you pass; it never fetches the page.
 */
export function OgPreview({
  title: titleProp,
  description: descriptionProp,
  url: urlProp,
  siteName: siteNameProp,
  image,
  imageAlt,
  twitterCard = "summary_large_image",
  formats: formatsProp,
  defaultView = "all",
  view: viewProp,
  onViewChange,
  safeArea = false,
  checks = true,
  limits,
  locale: localeProp,
  labels: labelsProp,
  className,
  ...props
}: OgPreviewProps) {
  const { locale } = useLocale(localeProp);
  const t: OgPreviewLabels = {
    ...defaultOgPreviewLabels,
    ...labelsProp,
    formats: { ...defaultOgPreviewLabels.formats, ...labelsProp?.formats },
    crop: { ...defaultOgPreviewLabels.crop, ...labelsProp?.crop },
    severity: { ...defaultOgPreviewLabels.severity, ...labelsProp?.severity },
    issues: { ...defaultOgPreviewLabels.issues, ...labelsProp?.issues },
  };
  const title = str(titleProp).trim();
  const description = str(descriptionProp).trim();
  const url = str(urlProp).trim();
  const siteName = str(siteNameProp).trim();
  const host = hostOf(url);

  const img = typeof image === "string" ? { src: image } : image && typeof image === "object" ? image : null;
  const src = sanitizeImageSrc(str(img?.src).trim() || null);
  const givenW = positive(img?.width) ? img.width : null;
  const givenH = positive(img?.height) ? img.height : null;

  // What the browser learnt about the image, keyed by src so a new image starts fresh.
  const [probe, setProbe] = React.useState<{
    src: string;
    width?: number;
    height?: number;
    failed?: boolean;
  } | null>(null);
  const known = probe && probe.src === src ? probe : null;
  const failed = !!known?.failed;
  const width = givenW ?? (known?.width || null);
  const height = givenH ?? (known?.height || null);

  React.useEffect(() => {
    if (!src || typeof Image === "undefined") return;
    let live = true;
    const el = new Image();
    el.onload = () => {
      if (!live) return;
      if (el.naturalWidth > 0 && el.naturalHeight > 0)
        setProbe({ src, width: el.naturalWidth, height: el.naturalHeight });
    };
    el.onerror = () => {
      if (live) setProbe({ src, failed: true });
    };
    el.src = src;
    return () => {
      live = false;
      el.onload = null;
      el.onerror = null;
    };
  }, [src]);

  const shown = failed ? null : src;
  const shared: Shared = {
    title,
    description,
    host,
    siteName,
    src: shown,
    alt: str(imageAlt),
    ratio: width && height ? width / height : null,
    t,
    onLoad: (e) => {
      const el = e.currentTarget;
      if (src && el.naturalWidth > 0 && el.naturalHeight > 0)
        setProbe((p) =>
          p?.src === src && p.width ? p : { src, width: el.naturalWidth, height: el.naturalHeight }
        );
    },
    onError: () => {
      if (src) setProbe({ src, failed: true });
    },
  };

  const formats = (formatsProp ?? ogFormats).filter((f, i, all) =>
    ogFormats.includes(f) && all.indexOf(f) === i
  );
  // All five only when formats is left out: an empty list shows none.
  const list = formatsProp === undefined ? ogFormats : formats;
  const valid = (v: unknown): v is OgFormat | "all" =>
    v === "all" || list.includes(v as OgFormat);
  const [internal, setInternal] = React.useState<OgFormat | "all">(
    valid(defaultView) ? defaultView : "all"
  );
  const current = valid(viewProp) ? viewProp : valid(internal) ? internal : "all";
  // Both reports of one click arrive before a re-render: compare with the last view told, not state.
  const shownView = React.useRef(current);
  React.useLayoutEffect(() => {
    shownView.current = current;
  });

  const pct = (n: number) =>
    formatNumber(n, locale, { style: "percent", maximumFractionDigits: 0 });
  const ratioText = (n: number) =>
    formatNumber(n, locale, { maximumFractionDigits: 2 });

  const cropNote = (f: OgFormat): string | null => {
    const a = ogFormatRatio[f];
    if (!shown || !shared.ratio) return null;
    if (a === null) return t.crop.none;
    const c = ogCrop(shared.ratio, a);
    const lostW = 1 - c.width;
    const lostH = 1 - c.height;
    if (lostW < 0.01 && lostH < 0.01) return t.crop.none;
    return lostW >= lostH ? t.crop.width(pct(lostW)) : t.crop.height(pct(lostH));
  };

  const xFormat: OgFormat = twitterCard === "summary" ? "square" : "wide";

  const panel = (f: OgFormat) => {
    const ratio = ogFormatRatio[f];
    const note = cropNote(f);
    return (
      <figure
        key={f}
        data-slot="og-preview-format"
        data-format={f}
        className="m-0 grid min-w-0 content-start gap-3 rounded-2xl border border-border bg-card p-3 sm:p-4"
      >
        <figcaption className="grid gap-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-label text-foreground">{t.formats[f].name}</span>
            <span className="rounded-full border border-border px-2 font-mono text-caption leading-5 text-muted-foreground">
              {ratio === null ? t.ownShape : `${ratioText(ratio)}:1`}
            </span>
            {f === xFormat ? (
              <span className="rounded-full bg-foreground/10 px-2 text-caption leading-5 font-semibold text-foreground">
                {t.xCard}
              </span>
            ) : null}
            {!shown ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-foreground/10 px-2 text-caption leading-5 text-foreground">
                <ImageOff aria-hidden="true" className="size-3" strokeWidth={2} />
                {t.textOnly}
              </span>
            ) : null}
          </span>
          <span className="text-caption text-pretty text-muted-foreground">
            {t.formats[f].usedBy}
            {note ? ` · ${note}` : ""}
          </span>
        </figcaption>
        <div className="grid min-w-0 justify-items-start rounded-xl bg-background p-3 sm:p-4">
          {f === "large" ? (
            <LargeCard s={shared} safeArea={safeArea} />
          ) : f === "wide" ? (
            <WideCard s={shared} />
          ) : f === "square" ? (
            <SquareCard s={shared} />
          ) : f === "message" ? (
            <MessageBubble s={shared} url={url} />
          ) : (
            <ChatUnfurl s={shared} />
          )}
        </div>
        {f === "large" && safeArea && shown ? (
          <p className="text-caption text-pretty text-muted-foreground">{t.safeArea}</p>
        ) : null}
      </figure>
    );
  };

  const issues = checkOgImage({
    src,
    width,
    height,
    failed,
    alt: imageAlt,
  });
  const n = (v: number) => formatNumber(v, locale);
  const issueText = (i: OgIssue): string => {
    switch (i) {
      case "tooSmall":
        return t.issues.tooSmall(n(OG_IMAGE_MINIMUM.width), n(OG_IMAGE_MINIMUM.height));
      case "belowRecommended":
        return t.issues.belowRecommended(
          n(OG_IMAGE_RECOMMENDED.width),
          n(OG_IMAGE_RECOMMENDED.height)
        );
      case "aspect": {
        const r = width && height ? width / height : 1.91;
        const c = ogCrop(r, 1.91);
        return t.issues.aspect(ratioText(r), pct(1 - c.width * c.height));
      }
      default:
        return t.issues[i];
    }
  };
  const [tMin, tMax] = limits?.title ?? [30, 60];
  const [dMin, dMax] = limits?.description ?? [70, 160];

  return (
    <div
      data-slot="og-preview"
      data-view={current}
      className={cn("@container grid min-w-0 gap-4", className)}
      {...props}
    >
      <Tabs
        // A grid item sizes to its content unless told otherwise: min-w-0 lets the tab list scroll on a phone.
        className="min-w-0"
        value={current}
        onValueChange={(v) => {
          // Tabs report the same value again (pointer down, then focus): tell the app once per change.
          if (!valid(v) || v === shownView.current) return;
          shownView.current = v;
          setInternal(v);
          onViewChange?.(v);
        }}
      >
        <TabsList aria-label={t.views}>
          <TabsTrigger value="all">{t.all}</TabsTrigger>
          {list.map((f) => (
            <TabsTrigger key={f} value={f}>
              {t.formats[f].name}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="all" className="min-w-0">
          <div className="grid gap-3 @2xl:grid-cols-2">{list.map(panel)}</div>
        </TabsContent>
        {list.map((f) => (
          <TabsContent key={f} value={f} className="min-w-0">
            {panel(f)}
          </TabsContent>
        ))}
      </Tabs>
      {checks ? (
        <section
          data-slot="og-preview-checks"
          aria-label={t.checks}
          className="grid gap-3 rounded-2xl border border-border bg-card p-4"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <span className="text-label text-foreground">{t.checks}</span>
            {shown ? (
              <span className="font-mono text-caption text-muted-foreground tabular-nums">
                {width && height
                  ? t.imageInfo(n(width), n(height), ratioText(width / height))
                  : t.imageSizeUnknown}
              </span>
            ) : null}
          </div>
          <ul className="grid gap-2">
            {issues.length === 0 ? (
              <li data-check="ok" className="flex items-start gap-2 text-body-sm">
                <span
                  aria-hidden="true"
                  className="mt-0.5 grid size-5 shrink-0 place-content-center rounded-full bg-success text-success-foreground"
                >
                  <Check className="size-3" strokeWidth={2.5} />
                </span>
                {t.noProblems}
              </li>
            ) : (
              issues.map((i) => {
                const severity = ogIssueSeverity[i];
                return (
                  <li
                    key={i}
                    data-check={i}
                    data-severity={severity}
                    className="flex items-start gap-2 text-body-sm text-pretty"
                  >
                    {/* warning is a fill: the glyph sits on a pill, the text stays foreground */}
                    <span
                      aria-hidden="true"
                      className={cn(
                        "mt-0.5 grid size-5 shrink-0 place-content-center rounded-full",
                        severity === "error"
                          ? "bg-destructive text-destructive-foreground"
                          : "bg-warning text-warning-foreground"
                      )}
                    >
                      {severity === "error" ? (
                        <X className="size-3" strokeWidth={2.5} />
                      ) : (
                        <TriangleAlert className="size-3" strokeWidth={2.5} />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="sr-only">{t.severity[severity]}: </span>
                      {issueText(i)}
                    </span>
                  </li>
                );
              })
            )}
          </ul>
          <div className="grid gap-3 border-t border-border pt-3 @lg:grid-cols-2 @lg:gap-6">
            <SeoLengthMeter
              label={t.title}
              length={title.length}
              min={tMin}
              max={tMax}
              locale={locale}
              labels={t.meter}
            />
            <SeoLengthMeter
              label={t.description}
              length={description.length}
              min={dMin}
              max={dMax}
              locale={locale}
              labels={t.meter}
            />
          </div>
        </section>
      ) : null}
    </div>
  );
}
