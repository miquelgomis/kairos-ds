import * as React from "react";
import { isExternalUrl, sanitizeUrl } from "../lib/url.ts";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";
import { ExternalLinkIcon } from "../lib/icons.tsx";

export const linkVariants = cva(
  [
    "rounded-xs underline-offset-4 transition-[color,text-decoration-color] motion-hover focus-ring",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[0.9em] [&_[data-icon]]:shrink-0",
  ],
  {
    variants: {
      variant: {
        /** In running text: foreground over a pink underline that thickens on hover. */
        inline: "text-foreground decoration-primary decoration-2 hover:decoration-[3px]",
        /** On its own line (a "Read more", a footer link): medium weight. */
        standalone: "inline-flex items-center gap-1 font-medium text-foreground decoration-foreground/40",
        /** Metadata and secondary navigation: muted until hovered. */
        muted: "text-muted-foreground decoration-muted-foreground/40 hover:text-foreground hover:decoration-foreground/60",
      },
      underline: {
        always: "underline",
        hover: "no-underline hover:underline",
        none: "no-underline",
      },
    },
    defaultVariants: { variant: "inline", underline: "always" },
  },
);

const isAbsolute = (href: unknown) => typeof href === "string" && isExternalUrl(href);

export interface LinkProps extends React.ComponentProps<"a">, VariantProps<typeof linkVariants> {
  /**
   * Leaves the site: opens in a new tab with rel="noopener noreferrer", shows
   * an arrow and tells screen readers. Defaults to true for absolute http(s) URLs.
   */
  external?: boolean;
  /** Show the external arrow. Default true when external. */
  showExternalIcon?: boolean;
  /**
   * Render your router's link (e.g. next/link) with Kairos styles. With
   * asChild, pass `external` explicitly and the arrow is not added.
   */
  asChild?: boolean;
  /** Every string, for translation. Defaults in defaultLinkLabels. */
  labels?: Partial<LinkLabels>;
}

export interface LinkLabels {
  /** Spoken after the text when the link opens a new tab. */
  opensInNewTab: string;
}

export const defaultLinkLabels: LinkLabels = { opensInNewTab: ", opens in a new tab" };

/** A link styled for running text, standalone use or metadata. Works with next/link through asChild. */
export function Link({ variant, underline, external, showExternalIcon = true, asChild = false, href: hrefProp, target, rel, labels, className, children, ...props }: LinkProps) {
  // javascript:, data:, vbscript: and other schemes are dropped: the anchor renders without a destination.
  const href = sanitizeUrl(hrefProp) ?? undefined;
  const isExternal = external ?? isAbsolute(href);
  const linkProps = {
    "data-slot": "link",
    "data-variant": variant ?? "inline",
    "data-external": isExternal || undefined,
    href,
    target: target ?? (isExternal ? "_blank" : undefined),
    // Any new tab gets noopener, internal ones too; an explicit rel wins.
    rel: rel ?? (isExternal || target === "_blank" ? "noopener noreferrer" : undefined),
    className: cn(linkVariants({ variant, underline: underline ?? (variant === "standalone" ? "hover" : undefined) }), className),
    ...props,
  };
  if (asChild) return <Slot {...linkProps}>{children}</Slot>;
  const opensNewTab = (target ?? linkProps.target) === "_blank";
  return (
    <a {...linkProps}>
      {children}
      {isExternal && showExternalIcon ? (
        <ExternalLinkIcon data-slot="link-external-icon" className="ml-0.5 inline-block size-[0.85em] -translate-y-px align-baseline opacity-70" />
      ) : null}
      {opensNewTab ? <span className="sr-only">{labels?.opensInNewTab ?? defaultLinkLabels.opensInNewTab}</span> : null}
    </a>
  );
}
