"use client";

import * as React from "react";
import { Globe, Search, Share2 } from "lucide-react";
import { cn } from "../lib/cn.ts";
import { formatDate, formatNumber } from "../lib/format.ts";
import { useLocale } from "./locale-provider.tsx";
import { useHydrationSafeTimeZone } from "./relative-time.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs.tsx";

function graphemes(text: string): string[] {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    return Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text), (s) => s.segment);
  }
  return Array.from(text);
}

/** Cut text at a word boundary before `max` characters and add an ellipsis, the way result pages do. */
export function truncateForPreview(text: string, max: number): string {
  const t = text.trim().replace(/\s+/g, " ");
  // Counted and cut by characters as people see them: an emoji is one and is never split in half.
  const chars = graphemes(t);
  if (chars.length <= max) return t;
  const cut = chars.slice(0, max - 1).join("");
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(
    /[\s,.;:–-]+$/,
    ""
  )}…`;
}

export type SeoLengthStatus = "empty" | "short" | "good" | "long";

export interface SeoLengthMeterLabels {
  status: Record<SeoLengthStatus, string>;
  /** The meter's name: "Title length". */
  length: (label: string) => string;
  /** Spoken value; count comes formatted in the locale. */
  valueText: (count: string, message: string) => string;
}

export const defaultSeoLengthMeterLabels: SeoLengthMeterLabels = {
  status: {
    empty: "Missing",
    short: "A little short",
    good: "Good length",
    long: "Will be cut off",
  },
  length: (label) => `${label} length`,
  valueText: (count, message) => `${count} characters, ${message.toLowerCase()}`,
};

export interface SeoPreviewLabels {
  untitled: string;
  /** Search result without a description. */
  noSnippet: string;
  /** Social card without an image. */
  noImage: string;
  tabs: string;
  searchTab: string;
  socialTab: string;
  title: string;
  description: string;
  /** Strings of the two length meters. */
  meter?: Partial<SeoLengthMeterLabels>;
}

export const defaultSeoPreviewLabels: SeoPreviewLabels = {
  untitled: "Untitled",
  noSnippet: "Search engines will pick a passage from the page.",
  noImage: "No social image: the cover image is used, or nothing",
  tabs: "Preview",
  searchTab: "Search result",
  socialTab: "Social card",
  title: "Title",
  description: "Description",
};

export interface SeoLengthMeterProps
  extends Omit<React.ComponentProps<"div">, "children"> {
  /** "Title", "Description". */
  label: string;
  length: number;
  /** Shorter than this reads thin. */
  min: number;
  /** Longer than this gets cut off. */
  max: number;
  locale?: string;
  /** Every string, for translation. Defaults in defaultSeoLengthMeterLabels. */
  labels?: Partial<SeoLengthMeterLabels>;
}

/** Characters used against the range search engines show in full: too short, good, or cut off. */
export function SeoLengthMeter({
  label,
  length,
  min,
  max,
  locale: localeProp,
  labels: labelsProp,
  className,
  ...props
}: SeoLengthMeterProps) {
  const { locale } = useLocale(localeProp);
  const t = { ...defaultSeoLengthMeterLabels, ...labelsProp };
  const status =
    length === 0
      ? "empty"
      : length < min
      ? "short"
      : length > max
      ? "long"
      : "good";
  const message = t.status[status];
  const scale = max * 1.25;
  return (
    <div
      data-slot="seo-length-meter"
      data-status={status}
      className={cn("grid gap-1.5", className)}
      {...props}
    >
      <div className="flex items-baseline justify-between gap-3 text-caption">
        <span className="font-semibold text-foreground">{label}</span>
        <span
          className={cn(
            "tabular-nums text-muted-foreground",
            status === "long" && "font-semibold text-destructive"
          )}
        >
          {message} · {formatNumber(length, locale)} /{" "}
          {formatNumber(max, locale)}
        </span>
      </div>
      <div
        role="meter"
        aria-label={t.length(label)}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={Math.min(length, max)}
        aria-valuetext={t.valueText(formatNumber(length, locale), message)}
        className="relative h-1.5 overflow-hidden rounded-full bg-foreground/15"
      >
        <span
          aria-hidden="true"
          className="absolute inset-y-0 border-x border-background bg-foreground/15"
          style={{
            left: `${(min / scale) * 100}%`,
            width: `${((max - min) / scale) * 100}%`,
          }}
        />
        <span
          aria-hidden="true"
          className={cn(
            "absolute inset-y-0 left-0 rounded-full transition-[width,background-color] motion-layout",
            status === "long"
              ? "bg-destructive"
              : status === "good"
              ? "bg-success"
              : "bg-warning"
          )}
          style={{ width: `${Math.min(100, (length / scale) * 100)}%` }}
        />
      </div>
    </div>
  );
}

export interface SeoPreviewProps
  extends Omit<React.ComponentProps<"div">, "title"> {
  title: string;
  description: string;
  /** The page's full URL. */
  url: string;
  siteName?: string;
  /** Social image (1200 × 630 works everywhere). */
  image?: string | null;
  /** Site icon for the search result. Any node: an <img>, an SVG, an icon-font span. */
  favicon?: React.ReactNode;
  /** Publication date, shown before the snippet as search engines do for articles. */
  date?: Date | number | string | null;
  /** Which previews. Default both, in tabs. */
  show?: "search" | "social" | "both";
  /** Show length meters under the previews. Default true. */
  meters?: boolean;
  /** Character ranges. Defaults: title 30–60, description 70–160. */
  limits?: { title?: [number, number]; description?: [number, number] };
  locale?: string;
  /** Every string, for translation. Defaults in defaultSeoPreviewLabels. */
  labels?: Partial<SeoPreviewLabels>;
}

function breadcrumb(url: string): { host: string; path: string[] } {
  try {
    const u = new URL(url);
    return {
      host: u.hostname.replace(/^www\./, ""),
      path: u.pathname.split("/").filter(Boolean).map(decodeURIComponent),
    };
  } catch {
    return { host: url, path: [] };
  }
}

export function SeoSearchResult({
  title,
  description,
  url,
  siteName,
  favicon,
  date,
  locale,
  labels,
}: Pick<
  SeoPreviewProps,
  "title" | "description" | "url" | "siteName" | "favicon" | "date" | "labels"
> & { locale: string }) {
  const t = { ...defaultSeoPreviewLabels, ...labels };
  const { host, path } = breadcrumb(url);
  const when = date ? new Date(date) : null;
  // An instant: the provider's zone, or UTC until hydration, so server and client agree.
  const timeZone = useHydrationSafeTimeZone();
  return (
    <div
      data-slot="seo-preview-search"
      className="grid max-w-[37.5rem] gap-1 rounded-2xl border border-border bg-card p-4"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span
          aria-hidden="true"
          className="grid size-7 shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-background [&_img]:size-4 [&_svg:not([class*='size-'])]:size-4"
        >
          {favicon ?? <Globe strokeWidth={1.75} />}
        </span>
        <span className="grid min-w-0 leading-tight">
          <span className="truncate text-body-sm text-foreground">
            {siteName ?? host}
          </span>
          <span className="truncate text-caption text-muted-foreground">
            {[`https://${host}`, ...path].join(" › ")}
          </span>
        </span>
      </div>
      <p className="mt-1 text-[1.25rem] leading-snug font-medium text-pretty text-foreground underline-offset-2">
        {truncateForPreview(title || t.untitled, 60)}
      </p>
      <p className="text-body-sm text-pretty text-muted-foreground">
        {when && !Number.isNaN(when.valueOf()) ? (
          <span>
            {formatDate(when, locale, { dateStyle: "medium", timeZone })} —{" "}
          </span>
        ) : null}
        {description ? (
          truncateForPreview(description, 160)
        ) : (
          <span>{t.noSnippet}</span>
        )}
      </p>
    </div>
  );
}

export function SeoSocialCard({
  title,
  description,
  url,
  siteName,
  image,
  labels,
}: Pick<
  SeoPreviewProps,
  "title" | "description" | "url" | "siteName" | "image" | "labels"
>) {
  const t = { ...defaultSeoPreviewLabels, ...labels };
  const { host } = breadcrumb(url);
  return (
    <div
      data-slot="seo-preview-social"
      className="max-w-[32rem] overflow-hidden rounded-2xl border border-border bg-card"
    >
      <div className="relative aspect-[1.91/1] bg-foreground/5">
        {image ? (
          <img src={image} alt="" className="size-full object-cover" />
        ) : (
          <span className="absolute inset-0 grid place-items-center text-caption text-muted-foreground">
            {t.noImage}
          </span>
        )}
      </div>
      <div className="grid gap-0.5 border-t border-border p-3.5">
        <span className="truncate text-caption text-muted-foreground">
          {siteName ? `${host} · ${siteName}` : host}
        </span>
        <span className="line-clamp-2 font-semibold text-pretty">
          {truncateForPreview(title || t.untitled, 70)}
        </span>
        {description ? (
          <span className="line-clamp-2 text-body-sm text-muted-foreground">
            {truncateForPreview(description, 200)}
          </span>
        ) : null}
      </div>
    </div>
  );
}

/**
 * How a post will look as a search result and as a shared link card, with
 * length guidance for the title and description. Feed it the same values
 * your meta tags get.
 */
export function SeoPreview({
  title,
  description,
  url,
  siteName,
  image,
  favicon,
  date,
  show = "both",
  meters = true,
  limits,
  locale: localeProp,
  labels: labelsProp,
  className,
  ...props
}: SeoPreviewProps) {
  const { locale } = useLocale(localeProp);
  const t = { ...defaultSeoPreviewLabels, ...labelsProp };
  const [tMin, tMax] = limits?.title ?? [30, 60];
  const [dMin, dMax] = limits?.description ?? [70, 160];
  const search = (
    <SeoSearchResult
      title={title}
      description={description}
      url={url}
      siteName={siteName}
      favicon={favicon}
      date={date}
      locale={locale}
      labels={labelsProp}
    />
  );
  const social = (
    <SeoSocialCard
      title={title}
      description={description}
      url={url}
      siteName={siteName}
      image={image}
      labels={labelsProp}
    />
  );
  return (
    <div
      data-slot="seo-preview"
      className={cn("grid min-w-0 gap-4", className)}
      {...props}
    >
      {show === "both" ? (
        <Tabs defaultValue="search">
          <TabsList aria-label={t.tabs}>
            <TabsTrigger
              value="search"
              startIcon={<Search strokeWidth={1.75} />}
            >
              {t.searchTab}
            </TabsTrigger>
            <TabsTrigger
              value="social"
              startIcon={<Share2 strokeWidth={1.75} />}
            >
              {t.socialTab}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="search">{search}</TabsContent>
          <TabsContent value="social">{social}</TabsContent>
        </Tabs>
      ) : show === "search" ? (
        search
      ) : (
        social
      )}
      {meters ? (
        <div
          data-slot="seo-preview-meters"
          className="grid max-w-[37.5rem] gap-3"
        >
          <SeoLengthMeter
            label={t.title}
            length={graphemes(title.trim()).length}
            min={tMin}
            max={tMax}
            locale={locale}
            labels={t.meter}
          />
          <SeoLengthMeter
            label={t.description}
            length={graphemes(description.trim()).length}
            min={dMin}
            max={dMax}
            locale={locale}
            labels={t.meter}

          />
        </div>
      ) : null}
    </div>
  );
}
