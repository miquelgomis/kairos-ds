"use client";

import * as React from "react";
import { Globe, Search, Share2 } from "lucide-react";
import { cn } from "../lib/cn.ts";
import { formatDate, formatNumber } from "../lib/format.ts";
import { useLocale } from "./locale-provider.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs.tsx";

/** Cut text at a word boundary before `max` characters and add an ellipsis, the way result pages do. */
export function truncateForPreview(text: string, max: number): string {
  const t = text.trim().replace(/\s+/g, " ");
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(
    /[\s,.;:–-]+$/,
    ""
  )}…`;
}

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
}

/** Characters used against the range search engines show in full: too short, good, or cut off. */
export function SeoLengthMeter({
  label,
  length,
  min,
  max,
  locale: localeProp,
  className,
  ...props
}: SeoLengthMeterProps) {
  const { locale } = useLocale(localeProp);
  const status =
    length === 0
      ? "empty"
      : length < min
      ? "short"
      : length > max
      ? "long"
      : "good";
  const message = {
    empty: "Missing",
    short: "A little short",
    good: "Good length",
    long: "Will be cut off",
  }[status];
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
        aria-label={`${label} length`}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={Math.min(length, max)}
        aria-valuetext={`${length} characters, ${message.toLowerCase()}`}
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
}: Pick<
  SeoPreviewProps,
  "title" | "description" | "url" | "siteName" | "favicon" | "date"
> & { locale: string }) {
  const { host, path } = breadcrumb(url);
  const when = date ? new Date(date) : null;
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
        {truncateForPreview(title || "Untitled", 60)}
      </p>
      <p className="text-body-sm text-pretty text-muted-foreground">
        {when && !Number.isNaN(when.valueOf()) ? (
          <span suppressHydrationWarning>
            {formatDate(when, locale, { dateStyle: "medium" })} —{" "}
          </span>
        ) : null}
        {description ? (
          truncateForPreview(description, 160)
        ) : (
          <span>Search engines will pick a passage from the page.</span>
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
}: Pick<
  SeoPreviewProps,
  "title" | "description" | "url" | "siteName" | "image"
>) {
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
            No social image: the cover image is used, or nothing
          </span>
        )}
      </div>
      <div className="grid gap-0.5 border-t border-border p-3.5">
        <span className="truncate text-caption text-muted-foreground">
          {siteName ? `${host} · ${siteName}` : host}
        </span>
        <span className="line-clamp-2 font-semibold text-pretty">
          {truncateForPreview(title || "Untitled", 70)}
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
  className,
  ...props
}: SeoPreviewProps) {
  const { locale } = useLocale(localeProp);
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
    />
  );
  const social = (
    <SeoSocialCard
      title={title}
      description={description}
      url={url}
      siteName={siteName}
      image={image}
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
          <TabsList aria-label="Preview">
            <TabsTrigger
              value="search"
              startIcon={<Search strokeWidth={1.75} />}
            >
              Search result
            </TabsTrigger>
            <TabsTrigger
              value="social"
              startIcon={<Share2 strokeWidth={1.75} />}
            >
              Social card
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
            label="Title"
            length={title.trim().length}
            min={tMin}
            max={tMax}
            locale={locale}
          />
          <SeoLengthMeter
            label="Description"
            length={description.trim().length}
            min={dMin}
            max={dMax}
            locale={locale}
          />
        </div>
      ) : null}
    </div>
  );
}
