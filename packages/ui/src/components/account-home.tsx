import * as React from "react";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";
import { sanitizeUrl } from "../lib/url.ts";

export interface AccountHomeProps extends React.ComponentProps<"div"> {
  /** "Ines Rocha". Rendered as the page's h1. */
  name?: React.ReactNode;
  /** Under the name: "ines@example.com · Go to profile". */
  subtitle?: React.ReactNode;
  /** Avatar or any picture, before the name. */
  avatar?: React.ReactNode;
  /** The one thing that needs attention, usually an Alert. */
  attention?: React.ReactNode;
  /** Element for the name. Default "h1" (this is the page); "h2" when it sits under another h1. */
  headingAs?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
}

/**
 * The front page of a private area: who you are, the one thing that needs
 * you, a row of key cards and a grid of shortcuts, the way Airbnb's
 * Account page and Google Account open.
 */
export function AccountHome({ name, subtitle, avatar, attention, headingAs: Heading = "h1", className, children, ...props }: AccountHomeProps) {
  return (
    <div data-slot="account-home" className={cn("grid gap-8", className)} {...props}>
      {name ? (
        <header data-slot="account-home-header" className="flex items-center gap-4">
          {avatar}
          <div className="grid min-w-0 gap-1">
            <Heading className="font-display text-heading-1 text-balance max-sm:text-heading-2">{name}</Heading>
            {subtitle ? (
              <p className="text-body text-muted-foreground [&_a]:rounded-xs [&_a]:font-semibold [&_a]:text-foreground [&_a]:underline [&_a]:decoration-primary [&_a]:decoration-2 [&_a]:underline-offset-4 [&_a]:focus-ring">
                {subtitle}
              </p>
            ) : null}
          </div>
        </header>
      ) : null}
      {attention}
      {children}
    </div>
  );
}

export interface AccountHomeSectionProps extends Omit<React.ComponentProps<"section">, "title"> {
  title?: React.ReactNode;
  /** A "See all" link on the right. */
  action?: React.ReactNode;
}

export function AccountHomeSection({ title, action, className, children, ...props }: AccountHomeSectionProps) {
  const id = React.useId();
  return (
    <section data-slot="account-home-section" aria-labelledby={title ? id : undefined} className={cn("grid gap-4", className)} {...props}>
      {title || action ? (
        <div className="flex items-baseline justify-between gap-3">
          {title ? <h2 id={id} className="font-display text-heading-3">{title}</h2> : <span />}
          {action ? <div className="text-body-sm">{action}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export interface AccountHomeGridProps extends React.ComponentProps<"ul"> {
  /** Columns from `lg` up. Default 3. */
  columns?: 2 | 3 | 4;
}

/** The shortcut grid: one column on phones, two from `sm`, three or four on wide screens. */
export function AccountHomeGrid({ columns = 3, className, ...props }: AccountHomeGridProps) {
  return (
    <ul
      data-slot="account-home-grid"
      className={cn(
        "grid gap-3 sm:grid-cols-2 sm:gap-4",
        columns === 3 && "lg:grid-cols-3",
        columns === 4 && "lg:grid-cols-4",
        className,
      )}
      {...props}
    />
  );
}

export interface AccountHomeTileProps extends Omit<React.ComponentProps<"a">, "title"> {
  icon?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** A count or status on the corner: "2", "Action needed". */
  badge?: React.ReactNode;
  /** Render your router's link through the child. */
  asChild?: boolean;
}

/** One shortcut tile: icon, title, one line of description. A whole-card link; a compact row on phones. */
export function AccountHomeTile({ icon, title, description, badge, asChild = false, href, className, children, ...props }: AccountHomeTileProps) {
  const Comp = asChild ? Slot : "a";
  // A javascript:, data: or vbscript: href never becomes a link.
  const safeHref = sanitizeUrl(href) ?? undefined;
  const content = (
    <>
      {icon ? (
        <span aria-hidden="true" className="grid place-items-center self-start text-foreground max-sm:self-center [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-7 max-sm:[&_svg:not([class*='size-'])]:size-6 [&_[data-icon]]:shrink-0 [&_svg]:transition-transform group-hover/tile:[&_svg]:animate-wobble">
          {icon}
        </span>
      ) : null}
      <span className="mt-auto grid gap-1 pt-6 max-sm:mt-0 max-sm:min-w-0 max-sm:flex-1 max-sm:pt-0">
        <span className="font-display text-heading-4">{title}</span>
        {description ? <span className="text-body-sm text-pretty text-muted-foreground">{description}</span> : null}
      </span>
      {badge != null ? (
        <span className="absolute end-5 top-5 rounded-full bg-highlight px-2 py-0.5 text-caption font-semibold text-highlight-foreground max-sm:static max-sm:shrink-0">{badge}</span>
      ) : null}
    </>
  );
  return (
    <li data-slot="account-home-tile-item" className="grid">
      <Comp
        data-slot="account-home-tile"
        className={cn(
          "group/tile relative flex min-h-36 flex-col rounded-2xl border border-border bg-card p-5 text-card-foreground focus-ring max-sm:min-h-0 max-sm:flex-row max-sm:items-center max-sm:gap-4 max-sm:py-4",
          "transition-[translate,box-shadow,border-color] motion-hover hover:-translate-y-0.5 hover:border-foreground hover:shadow-md active:translate-y-0 active:shadow-xs",
          className,
        )}
        href={safeHref}
        {...props}
      >
        {asChild && React.isValidElement(children) ? React.cloneElement(children, undefined, content) : content}
      </Comp>
    </li>
  );
}

export interface AccountHomeCardProps extends Omit<React.ComponentProps<"div">, "title"> {
  /** "Next trip", "Balance". */
  label: React.ReactNode;
  /** The figure or headline: "Lisbon · 12–16 Feb", "€1,240.00". */
  value: React.ReactNode;
  detail?: React.ReactNode;
  action?: React.ReactNode;
  media?: React.ReactNode;
}

/** A key card above the shortcuts: the next trip, the balance, unread messages. */
export function AccountHomeCard({ label, value, detail, action, media, className, ...props }: AccountHomeCardProps) {
  return (
    <div data-slot="account-home-card" className={cn("flex gap-4 rounded-2xl border border-border bg-card p-5", className)} {...props}>
      {media ? <div className="size-16 shrink-0 overflow-hidden rounded-xl [&_img]:size-full [&_img]:object-cover">{media}</div> : null}
      <div className="grid min-w-0 flex-1 content-start gap-1">
        <p className="text-caption font-semibold text-muted-foreground">{label}</p>
        <p className="font-display text-heading-4 text-balance tabular-nums">{value}</p>
        {detail ? <p className="text-body-sm text-muted-foreground">{detail}</p> : null}
        {action ? <div className="mt-2">{action}</div> : null}
      </div>
    </div>
  );
}
