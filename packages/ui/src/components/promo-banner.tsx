"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { CheckIcon, CloseIcon, CopyIcon } from "../lib/icons.tsx";
import { Slot } from "../lib/slot.tsx";
import { sanitizeUrl } from "../lib/url.ts";

export interface PromoBannerProps extends React.ComponentProps<"aside"> {
  /**
   * "bar": a full-width strip above the header.
   * "inline": a framed note inside the page (cart, product page).
   * Default "bar".
   */
  variant?: "bar" | "inline";
  /** "neutral" sits one tone off the canvas; "inverted" is the ink slab, the same in both themes. Default "neutral". */
  tone?: "neutral" | "inverted";
  /** Accessible name of the landmark. Default "Promotion". */
  label?: string;
  /** A decorative icon before the message, from any source (lucide, inline SVG, a [data-icon] span, an <img>). */
  icon?: React.ReactNode;
}

/**
 * One offer, said once. No marquee, no pulsing, no countdown theatre: a line
 * of text, an optional code to copy, an optional link and a way to dismiss.
 */
export function PromoBanner({
  variant = "bar",
  tone = "neutral",
  label = "Promotion",
  icon,
  className,
  children,
  ...props
}: PromoBannerProps) {
  return (
    <aside
      data-slot="promo-banner"
      data-variant={variant}
      data-tone={tone}
      aria-label={label}
      className={cn(
        "group/promo relative flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-body-sm",
        variant === "bar" ? "min-h-10 border-b px-10 py-2 text-center" : "rounded-xl border px-4 py-3 pr-11",
        tone === "neutral" ? "border-border bg-raised text-foreground" : "border-transparent bg-ink text-ink-foreground",
        variant === "inline" && "justify-start text-start",
        className,
      )}
      {...props}
    >
      {icon ? (
        <span
          data-slot="promo-banner-icon"
          aria-hidden="true"
          className="inline-flex shrink-0 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4 [&_[data-icon]]:text-[1rem] [&_[data-icon]]:leading-none [&_img]:size-4"
        >
          {icon}
        </span>
      ) : null}
      {children}
    </aside>
  );
}

export function PromoBannerContent({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="promo-banner-content" className={cn("text-balance", className)} {...props} />;
}

/** Optional overline before the message: "Winter dispatch", "Members". */
export function PromoBannerEyebrow({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="promo-banner-eyebrow"
      className={cn("mr-2 text-overline opacity-80", className)}
      {...props}
    />
  );
}

export interface PromoBannerActionProps extends React.ComponentProps<"a"> {
  asChild?: boolean;
}

/** A link to the offer. Use asChild for your router's Link. A javascript:, data: or vbscript: href is dropped. */
export function PromoBannerAction({ asChild = false, href, className, ...props }: PromoBannerActionProps) {
  const Comp = asChild ? Slot : "a";
  return (
    <Comp
      data-slot="promo-banner-action"
      href={href === undefined ? undefined : (sanitizeUrl(href) ?? undefined)}
      className={cn(
        "focus-ring rounded-xs font-medium underline decoration-current/40 underline-offset-4 transition-colors motion-hover hover:decoration-current",
        className,
      )}
      {...props}
    />
  );
}

export interface PromoBannerCodeProps extends Omit<React.ComponentProps<"button">, "children"> {
  /** The code to copy. */
  code: string;
  /** Every string, for translation. Defaults in defaultPromoBannerCodeLabels. */
  labels?: Partial<PromoBannerCodeLabels>;
}

export interface PromoBannerCodeLabels {
  /** Name of the button. */
  copy: (code: string) => string;
  /** Announced after copying. */
  copied: (code: string) => string;
  /** Announced when the clipboard refuses or is missing: the shopper copies it by hand. */
  copyFailed: (code: string) => string;
}

export const defaultPromoBannerCodeLabels: PromoBannerCodeLabels = {
  copy: (code) => `Copy code ${code}`,
  copied: (code) => `Code ${code} copied.`,
  copyFailed: (code) => `Couldn't copy. Select ${code} and copy it by hand.`,
};

/** A discount code that copies itself. The confirmation is spoken and shown, then fades back. */
export function PromoBannerCode({ code, labels: labelsProp, className, onClick, ...props }: PromoBannerCodeProps) {
  const labels = { ...defaultPromoBannerCodeLabels, ...labelsProp };
  const [copied, setCopied] = React.useState(false);
  React.useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);
  return (
    <button
      type="button"
      data-slot="promo-banner-code"
      data-state={copied ? "copied" : "idle"}
      aria-label={labels.copy(code)}
      onClick={async (event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        try {
          if (!navigator.clipboard?.writeText) throw new Error("clipboard unavailable");
          await navigator.clipboard.writeText(code);
        } catch {
          // clipboard refused or missing: never claim it was copied; the code stays visible to copy by hand
          setCopied(false);
          announce(labels.copyFailed(code), "assertive");
          return;
        }
        setCopied(true);
        announce(labels.copied(code));
      }}
      className={cn(
        "pressable focus-ring inline-flex h-7 items-center gap-1.5 rounded-full border border-dashed border-current/50 px-3",
        "font-mono text-caption transition-colors motion-hover hover:border-current [&_svg]:size-3.5",
        // a "take this" affordance: copied, it becomes the pink pill
        "data-[state=copied]:border-solid data-[state=copied]:border-transparent data-[state=copied]:bg-highlight data-[state=copied]:text-highlight-foreground",
        className,
      )}
      {...props}
    >
      {code}
      {copied ? <CheckIcon className="animate-snap-in" /> : <CopyIcon className="opacity-70" />}
    </button>
  );
}

export function PromoBannerDismiss({ className, "aria-label": ariaLabel = "Dismiss promotion", ...props }: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      data-slot="promo-banner-dismiss"
      aria-label={ariaLabel}
      className={cn(
        "pressable focus-ring absolute top-1/2 right-2 grid size-7 -translate-y-1/2 place-content-center rounded-full opacity-70",
        "transition-[opacity,background-color] motion-hover hover:bg-current/10 hover:opacity-100 [&_svg]:size-4",
        className,
      )}
      {...props}
    >
      <CloseIcon />
    </button>
  );
}
