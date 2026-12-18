"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";
import { sanitizeUrl } from "../lib/url.ts";

/** javascript:, data:, vbscript: and other schemes are dropped; a child link (asChild) keeps its own. */
function safeHrefProps(asChild: boolean, href: string | undefined) {
  const safe = asChild ? href : (sanitizeUrl(href) ?? undefined);
  return safe !== undefined ? { href: safe } : {};
}

export interface FooterProps extends React.ComponentProps<"footer"> {
  /** Constrain the content to a readable maximum width. Default true. */
  contained?: boolean;
  /**
   * plain: on the page colour, under a 1px rule.
   * ink: a deep pine slab with generous rounded corners, the same in both themes.
   */
  tone?: "plain" | "ink";
}

/**
 * The end of every page: brand, link columns, newsletter, selectors, legal
 * row and social links. Lays itself out on its own width (a container), so
 * it is correct in a narrow preview as well as full-bleed.
 */
export function Footer({ contained = true, tone = "plain", className, children, ...props }: FooterProps) {
  if (tone === "ink") {
    return (
      <footer data-slot="footer" data-tone="ink" className={cn("@container/footer w-full px-3 pb-3 text-foreground @3xl/footer:px-5 @3xl/footer:pb-5", className)} {...props}>
        {/* the slab always reads as the dark theme, so every token inside keeps its contrast */}
        <div
          data-theme="dark"
          className={cn(
            "grid gap-10 rounded-3xl bg-ink px-5 py-10 text-ink-foreground @3xl/footer:rounded-[2rem] @3xl/footer:px-10 @3xl/footer:py-14",
            contained && "mx-auto max-w-7xl",
          )}
        >
          {children}
        </div>
      </footer>
    );
  }
  return (
    <footer
      data-slot="footer"
      data-tone="plain"
      className={cn("@container/footer w-full border-t border-border bg-background text-foreground", className)}
      {...props}
    >
      <div className={cn("grid gap-10 px-4 py-12 @3xl/footer:px-6 @3xl/footer:py-16", contained && "mx-auto max-w-7xl")}>
        {children}
      </div>
    </footer>
  );
}

/** The upper band: brand and newsletter beside the link columns. */
export function FooterMain({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="footer-main"
      className={cn("grid gap-10 @4xl/footer:grid-cols-[minmax(0,20rem)_1fr] @4xl/footer:gap-16", className)}
      {...props}
    />
  );
}

/** Logo, one sentence about the product, and optionally the newsletter. */
export function FooterBrand({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="footer-brand"
      className={cn(
        "grid content-start gap-4 text-body-sm text-muted-foreground [&_p]:max-w-[36ch] [&_p]:text-pretty",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_[data-icon]]:shrink-0",
        className,
      )}
      {...props}
    />
  );
}

/** Link columns: two across on phones, up to five across on wide screens. */
export function FooterColumns({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="footer-columns"
      className={cn("grid grid-cols-2 gap-x-6 gap-y-10 @xl/footer:grid-cols-3 @5xl/footer:grid-cols-4", className)}
      {...props}
    />
  );
}

export interface FooterColumnProps extends Omit<React.ComponentProps<"nav">, "title"> {
  /** Column heading. Also names the navigation landmark. */
  title: React.ReactNode;
}

/** One titled list of links. Each column is its own navigation landmark, named by its title. */
export function FooterColumn({ title, className, children, ...props }: FooterColumnProps) {
  const id = React.useId();
  return (
    <nav data-slot="footer-column" aria-labelledby={id} className={cn("grid content-start gap-3", className)} {...props}>
      <h2 id={id} className="text-label text-foreground">
        {title}
      </h2>
      <ul className="grid gap-2">{children}</ul>
    </nav>
  );
}

export interface FooterLinkProps extends React.ComponentProps<"a"> {
  asChild?: boolean;
  active?: boolean;
}

export function FooterLink({ asChild = false, active = false, href, className, ...props }: FooterLinkProps) {
  const Comp = asChild ? Slot : "a";
  return (
    <li>
      <Comp
        data-slot="footer-link"
        aria-current={active ? "page" : undefined}
        className={cn(
          "focus-ring inline-flex items-center gap-1.5 rounded-xs text-body-sm text-muted-foreground",
          "underline decoration-transparent decoration-2 underline-offset-4 transition-[color,text-decoration-color] motion-hover",
          "hover:text-foreground hover:decoration-primary aria-[current=page]:font-semibold aria-[current=page]:text-foreground",
          "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5 [&_[data-icon]]:shrink-0",
          className,
        )}
        {...props}
        {...safeHrefProps(asChild, href)}
      />
    </li>
  );
}

/** A slot for NewsletterForm, with a heading. */
export function FooterNewsletter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="footer-newsletter" className={cn("grid gap-3", className)} {...props} />;
}

/** The lower band: copyright and legal links, social links, language and currency selectors. */
export function FooterBottom({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="footer-bottom"
      className={cn(
        "flex flex-col gap-6 border-t border-border pt-6 @3xl/footer:flex-row @3xl/footer:items-center @3xl/footer:justify-between",
        className,
      )}
      {...props}
    />
  );
}

/** Copyright and legal links. Reads as one quiet line. */
export function FooterLegal({ className, children, "aria-label": ariaLabel = "Legal", ...props }: React.ComponentProps<"nav">) {
  return (
    <nav
      data-slot="footer-legal"
      aria-label={ariaLabel}
      className={cn(
        "flex flex-wrap items-center gap-x-4 gap-y-2 text-caption text-muted-foreground",
        "[&_a]:focus-ring [&_a]:rounded-xs [&_a]:underline-offset-4 [&_a]:transition-colors [&_a]:motion-hover [&_a:hover]:text-foreground [&_a:hover]:underline",
        className,
      )}
      {...props}
    >
      {children}
    </nav>
  );
}

/** "© 2026 Company". One quiet line. */
export function FooterCopyright({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="footer-copyright" className={cn("text-caption tabular-nums text-muted-foreground", className)} {...props} />;
}

/** Social profiles as icon links. Each link needs aria-label. */
export function FooterSocial({ className, children, "aria-label": ariaLabel = "Social", ...props }: React.ComponentProps<"ul">) {
  return (
    <ul data-slot="footer-social" aria-label={ariaLabel} className={cn("flex items-center gap-2", className)} {...props}>
      {React.Children.map(children, (child) => (child ? <li>{child}</li> : null))}
    </ul>
  );
}

export interface FooterSocialLinkProps extends React.ComponentProps<"a"> {
  asChild?: boolean;
  /** Accessible name, e.g. "Kairos on GitHub". Required: the link is only an icon. */
  "aria-label": string;
}

export function FooterSocialLink({ asChild = false, href, className, ...props }: FooterSocialLinkProps) {
  const Comp = asChild ? Slot : "a";
  return (
    <Comp
      data-slot="footer-social-link"
      className={cn(
        "pressable focus-ring grid size-10 place-content-center rounded-full border border-border text-muted-foreground",
        "hover:border-foreground hover:text-foreground",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0",
        className,
      )}
      {...props}
      {...safeHrefProps(asChild, href)}
    />
  );
}

/** Language and currency selectors. */
export function FooterSelectors({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="footer-selectors" className={cn("flex flex-wrap items-center gap-2", className)} {...props} />;
}
