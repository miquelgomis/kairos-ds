"use client";

import * as React from "react";
import { HoverCard as HoverCardPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { anchoredMotion, popoverSurface } from "../lib/surface.ts";

export interface CitationProps extends Omit<React.ComponentProps<"a">, "children"> {
  /** Footnote number shown inline. */
  index: number;
  href: string;
  title: string;
  /** Publisher or domain. Defaults to the URL's host. */
  source?: string;
  /** The passage that supports the claim. */
  quote?: string;
}

/**
 * An inline source marker. It is a real link (keyboard and touch work
 * without the preview); the preview opens on hover and focus.
 */
export function Citation({ index, href, title, source, quote, className, ...props }: CitationProps) {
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
          href={href}
          target="_blank"
          rel="noreferrer"
          aria-label={`Source ${index}: ${title}, ${host} (opens in a new tab)`}
          className={cn(
            "mx-0.5 inline-grid h-4 min-w-4 -translate-y-px place-content-center rounded-xs border border-ai-border bg-ai-muted px-1 align-baseline font-mono text-[0.625rem] leading-none text-ai no-underline",
            "transition-colors motion-hover hover:border-ai hover:bg-ai hover:text-ai-foreground",
            "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
            className,
          )}
          {...props}
        >
          {index}
        </a>
      </HoverCardPrimitive.Trigger>
      <HoverCardPrimitive.Portal>
        <HoverCardPrimitive.Content
          data-slot="citation-preview"
          sideOffset={6}
          className={cn(popoverSurface, anchoredMotion, "grid w-80 gap-2 p-4")}
        >
          <span className="font-mono text-overline text-muted-foreground">{host}</span>
          <span className="text-label">{title}</span>
          {quote ? <blockquote className="border-l-2 border-ai-border pl-3 font-serif text-body-sm text-muted-foreground">{quote}</blockquote> : null}
        </HoverCardPrimitive.Content>
      </HoverCardPrimitive.Portal>
    </HoverCardPrimitive.Root>
  );
}
