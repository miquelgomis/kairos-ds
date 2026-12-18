"use client";

import * as React from "react";
import { Collapsible as CollapsiblePrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { ChevronRightIcon } from "../lib/icons.tsx";
import { sanitizeUrl } from "../lib/url.ts";
import { useLocale } from "./locale-provider.tsx";

export interface SourcesLabels {
  /** Trigger text: "Used 3 sources". The label prop still wins. `fmt` formats a number in the locale. */
  trigger: (count: number, fmt: (n: number) => string) => string;
  /** A source link's name; `index` comes formatted, `title` is empty when it is not a string. */
  link: (index: string, title: string, host: string) => string;
}

export const defaultSourcesLabels: SourcesLabels = {
  trigger: (n, f) => `Used ${f(n)} ${n === 1 ? "source" : "sources"}`,
  link: (index, title, host) => `${index}. ${title}, ${host} (opens in a new tab)`,
};

export interface SourceItem {
  href: string;
  title: string;
  /** Publisher name. Defaults to the URL's host. */
  source?: string;
  /** The passage the answer relied on. */
  snippet?: string;
  /**
   * A favicon or logo: an `<img>` you host, an SVG, or an icon font span
   * marked `data-icon`. Without it the mark shows the site's initial.
   */
  icon?: React.ReactNode;
}

/** "developer.mozilla.org" from a URL; the URL itself if it does not parse. */
export function sourceHost(href: string): string {
  try {
    return new URL(href).host.replace(/^www\./, "");
  } catch {
    return href;
  }
}

/** "M" for developer.mozilla.org, "G" for github.com: the registrable name's initial. */
function initialOf(host: string) {
  const labels = host.split(".").filter(Boolean);
  const name = labels.length > 1 ? labels[labels.length - 2]! : labels[0] ?? "?";
  return (name.length <= 3 && labels.length > 2 ? labels[labels.length - 3]! : name).charAt(0).toUpperCase();
}

export interface SourceMarkProps extends React.ComponentProps<"span"> {
  host: string;
  /** A favicon, logo or icon from any source. Without it the mark shows the site's initial. */
  icon?: React.ReactNode;
}

/** A favicon stand-in: the site's initial in a small circle. No remote fetch, no tracking pixel. */
export function SourceMark({ host, icon, className, ...props }: SourceMarkProps) {
  return (
    <span
      data-slot="source-mark"
      aria-hidden="true"
      className={cn(
        "grid size-5 shrink-0 place-content-center overflow-hidden rounded-full border border-ai-border bg-ai-muted text-[0.625rem] leading-none font-semibold text-ai",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-3 [&_img]:size-full [&_img]:object-cover",
        className,
      )}
      {...props}
    >
      {icon ?? initialOf(host)}
    </span>
  );
}

export interface SourcesProps extends Omit<React.ComponentProps<typeof CollapsiblePrimitive.Root>, "children"> {
  sources: readonly SourceItem[];
  /** Trigger text. Default "Used N sources". */
  label?: string;
  /** Prefix for each item's id, so citations can link to `#${idPrefix}-${n}`. Default "source". */
  idPrefix?: string;
  /** Every string, for translation; passed to each Source. Defaults in defaultSourcesLabels. */
  labels?: Partial<SourcesLabels>;
}

/**
 * The sources an answer used, collapsed under one line that shows how
 * many and from where. Numbering matches inline Citation markers, so
 * [2] in the text is item 2 here.
 */
export function Sources({ sources, label, idPrefix = "source", labels: labelsProp, className, ...props }: SourcesProps) {
  const t = { ...defaultSourcesLabels, ...labelsProp };
  const { locale } = useLocale();
  const hosts = sources.map((s) => s.source ?? sourceHost(s.href));
  const unique = [...new Set(hosts)];
  const iconOf = (host: string) => sources.find((s, i) => hosts[i] === host && s.icon)?.icon;
  const text = label ?? t.trigger(sources.length, (n) => formatNumber(n, locale));
  return (
    <CollapsiblePrimitive.Root data-slot="sources" className={cn("group/sources grid gap-2", className)} {...props}>
      <CollapsiblePrimitive.Trigger
        data-slot="sources-trigger"
        className={cn(
          "inline-flex w-fit items-center gap-2 rounded-full py-0.5 pr-1 text-body-sm text-muted-foreground",
          "transition-colors motion-hover hover:text-foreground focus-ring",
        )}
      >
        <span aria-hidden="true" className="flex -space-x-1.5 rtl:space-x-reverse">
          {unique.slice(0, 3).map((h) => (
            <SourceMark key={h} host={h} icon={iconOf(h)} className="ring-2 ring-background" />
          ))}
        </span>
        <span>{text}</span>
        <ChevronRightIcon aria-hidden="true" className="size-3.5 transition-transform motion-release group-data-[state=open]/sources:rotate-90 rtl:rotate-180" />
      </CollapsiblePrimitive.Trigger>
      <CollapsiblePrimitive.Content data-slot="sources-content" className="data-[state=open]:animate-enter-content">
        <ol className="grid divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          {sources.map((s, i) => (
            <Source key={`${s.href}-${i}`} id={`${idPrefix}-${i + 1}`} index={i + 1} labels={labelsProp} {...s} />
          ))}
        </ol>
      </CollapsiblePrimitive.Content>
    </CollapsiblePrimitive.Root>
  );
}

export interface SourceProps extends Omit<React.ComponentProps<"li">, "title">, SourceItem {
  index: number;
  /** Every string, for translation. Defaults in defaultSourcesLabels. */
  labels?: Partial<SourcesLabels>;
}

/** One numbered source. Use inside an <ol>, or through <Sources>. */
export function Source({ index, href, title, source, snippet, icon, labels: labelsProp, className, ...props }: SourceProps) {
  const t = { ...defaultSourcesLabels, ...labelsProp };
  const { locale } = useLocale();
  const number = formatNumber(index, locale);
  const host = source ?? sourceHost(href);
  // Sources come from a model or a search: a javascript: or data: URL is shown, never linked.
  const safeHref = sanitizeUrl(href);
  return (
    <li
      data-slot="source"
      className={cn("grid grid-cols-[1.25rem_1fr] gap-x-3 bg-card px-3.5 py-3 scroll-mt-4 transition-colors motion-hover target:bg-ai-muted", className)}
      {...props}
    >
      <span aria-hidden="true" className="pt-0.5 text-right font-mono text-caption text-muted-foreground tabular-nums">
        {number}
      </span>
      <div className="grid min-w-0 gap-0.5">
        <a
          href={safeHref ?? undefined}
          target={safeHref ? "_blank" : undefined}
          rel={safeHref ? "noopener noreferrer" : undefined}
          aria-label={safeHref ? t.link(number, typeof title === "string" ? title : "", host) : undefined}
          className={cn(
            "flex min-w-0 items-center gap-2 rounded-xs text-body-sm font-medium text-foreground underline decoration-transparent decoration-2 underline-offset-4",
            "transition-[text-decoration-color] motion-hover hover:decoration-primary focus-ring",
          )}
        >
          <span className="truncate">{title}</span>
        </a>
        <span className="flex min-w-0 items-center gap-1.5" aria-hidden="true">
          <SourceMark host={host} icon={icon} className="size-4 text-[0.5625rem]" />
          <span className="truncate font-mono text-caption text-muted-foreground">{host}</span>
        </span>
        {snippet ? <p className="mt-0.5 line-clamp-2 text-body-sm text-pretty text-muted-foreground">{snippet}</p> : null}
      </div>
    </li>
  );
}
