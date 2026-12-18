"use client";

import * as React from "react";
import { HoverCard as HoverCardPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { anchoredMotion, popoverSurface } from "../lib/surface.ts";
import { sanitizeUrl } from "../lib/url.ts";
import { useLocale } from "./locale-provider.tsx";

export interface CitationLabels {
  /** The link's name. `index` comes formatted in the locale. */
  link: (index: string, title: string, host: string | undefined) => string;
}

export const defaultCitationLabels: CitationLabels = {
  link: (index, title, host) => `Source ${index}: ${title}, ${host} (opens in a new tab)`,
};

export interface CitationProps extends Omit<React.ComponentProps<"a">, "children"> {
  /** Footnote number shown inline. */
  index: number;
  href: string;
  title: string;
  /** Publisher or domain. Defaults to the URL's host. */
  source?: string;
  /** The passage that supports the claim. */
  quote?: string;
  /** Every string, for translation. Defaults in defaultCitationLabels. */
  labels?: Partial<CitationLabels>;
}

/**
 * An inline source marker. It is a real link (keyboard and touch work
 * without the preview); the preview opens on hover and focus.
 */
export function Citation({ index, href, title, source, quote, labels: labelsProp, className, ...props }: CitationProps) {
  const t = { ...defaultCitationLabels, ...labelsProp };
  const { locale } = useLocale();
  // The index comes from a model or a search: NaN, Infinity, 0, negatives and fractions are shown as "—", never as a footnote number.
  const valid = Number.isInteger(index) && index >= 1;
  const shown = valid ? index : "—";
  const number = valid ? formatNumber(index, locale) : "—";
  // Citations come from a model or a search: a javascript: or data: URL is never followed.
  const safeHref = sanitizeUrl(href);
  let host = source;
  if (!host) {
    try {
      host = new URL(href).host.replace(/^www\./, "");
    } catch {
      host = href;
    }
  }
  return (
    <HoverCardPrimitive.Root openDelay={250} closeDelay={100}>
      <HoverCardPrimitive.Trigger asChild>
        <a
          data-slot="citation"
          href={safeHref ?? undefined}
          target={safeHref ? "_blank" : undefined}
          rel={safeHref ? "noreferrer" : undefined}
          aria-label={safeHref ? t.link(number, title, host) : undefined}
          className={cn(
            "mx-0.5 inline-grid h-4 min-w-4 -translate-y-px place-content-center rounded-full border border-ai-border bg-ai-muted px-1.5 align-baseline font-mono text-[0.625rem] leading-none text-ai no-underline",
            "pressable hover:border-ai hover:bg-ai hover:text-ai-foreground",
            "focus-ring",
            className,
          )}
          {...props}
        >
          {shown}
        </a>
      </HoverCardPrimitive.Trigger>
      <HoverCardPrimitive.Portal>
        <HoverCardPrimitive.Content
          data-slot="citation-preview"
          sideOffset={6}
          className={cn(popoverSurface, anchoredMotion, "grid w-80 gap-2 p-4")}
        >
          <span className="flex items-center gap-2 text-caption text-muted-foreground">
            <span className="font-mono text-ai">[{shown}]</span>
            {host}
          </span>
          <span className="font-display text-heading-4">{title}</span>
          {quote ? <blockquote className="rounded-lg bg-ai-muted px-3 py-2 text-body-sm text-foreground">{quote}</blockquote> : null}
        </HoverCardPrimitive.Content>
      </HoverCardPrimitive.Portal>
    </HoverCardPrimitive.Root>
  );
}
