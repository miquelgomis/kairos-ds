"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { ChevronLeftIcon, ChevronRightIcon, SearchIcon } from "../lib/icons.tsx";
import { sanitizeUrl } from "../lib/url.ts";
import { Button } from "./button.tsx";

export interface SettingsNavItem {
  id: string;
  label: string;
  href?: string;
  icon?: React.ReactNode;
  /** Short count or tag: "3", "New". */
  badge?: React.ReactNode;
  /** Extra words for search: "password 2fa sessions" for Security. */
  keywords?: string;
  /** Destructive pages (Danger zone) read in the destructive tone. */
  tone?: "default" | "destructive";
}

export interface SettingsNavGroup {
  label?: string;
  items: readonly SettingsNavItem[];
}

export interface SettingsNavProps extends Omit<React.ComponentProps<"nav">, "onChange"> {
  groups: readonly SettingsNavGroup[];
  /** The current page id. */
  value?: string;
  /** Called for items without href, and for every item when you route yourself. */
  onValueChange?: (id: string) => void;
  /** Show a filter box. Default true when there are more than 8 items. */
  searchable?: boolean;
  /** Render links through your router: ({ href, children, ...props }) => <Link …/>. */
  renderLink?: (props: React.ComponentProps<"a"> & { href: string }) => React.ReactNode;
  /** Every string, for translation. aria-label wins over labels.nav. Defaults in defaultSettingsNavLabels. */
  labels?: Partial<SettingsNavLabels>;
}

export interface SettingsNavLabels {
  /** Name of the nav. */
  nav: string;
  search: string;
  searchPlaceholder: string;
  noMatch: (query: string) => string;
}

export const defaultSettingsNavLabels: SettingsNavLabels = {
  nav: "Settings",
  search: "Search settings",
  searchPlaceholder: "Search settings",
  noMatch: (query) => `No settings match “${query}”.`,
};

/**
 * The settings menu: grouped links with icons, an optional filter, and the
 * current page marked. On phones it reads as a full-width list; pair it with
 * SettingsLayout for the list → detail flow.
 */
export function SettingsNav({ groups, value, onValueChange, searchable, renderLink, labels: labelsProp, className, "aria-label": ariaLabelProp, ...props }: SettingsNavProps) {
  const l = { ...defaultSettingsNavLabels, ...labelsProp };
  const ariaLabel = ariaLabelProp ?? l.nav;
  const [query, setQuery] = React.useState("");
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  const showSearch = searchable ?? total > 8;
  const q = query.trim().toLowerCase();
  const filtered = groups
    .map((g) => ({ ...g, items: g.items.filter((i) => !q || `${i.label} ${i.keywords ?? ""} ${g.label ?? ""}`.toLowerCase().includes(q)) }))
    .filter((g) => g.items.length);

  return (
    <nav data-slot="settings-nav" aria-label={ariaLabel} className={cn("grid content-start gap-4", className)} {...props}>
      {showSearch ? (
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            aria-label={l.search}
            placeholder={l.searchPlaceholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-9 w-full rounded-lg border border-input bg-card ps-9 pe-3 text-body-sm shadow-xs outline-none placeholder:text-muted-foreground hover:border-foreground focus-visible:border-ring focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
        </div>
      ) : null}
      {filtered.length === 0 ? <p className="px-3 text-body-sm text-muted-foreground">{l.noMatch(query)}</p> : null}
      {filtered.map((group, gi) => (
        <div key={group.label ?? gi} data-slot="settings-nav-group" className="grid gap-1">
          {group.label ? <p className="px-3 pb-1 text-caption font-semibold text-muted-foreground">{group.label}</p> : null}
          <ul className="grid gap-0.5">
            {group.items.map((item) => {
              const current = item.id === value;
              const classes = cn(
                "group/settings-item flex min-h-10 w-full items-center gap-3 rounded-full px-3 text-start text-body-sm font-medium",
                "transition-colors motion-hover focus-ring pressable",
                "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0",
                current ? "bg-highlight text-highlight-foreground" : "hover:bg-accent hover:text-accent-foreground",
                !current && item.tone === "destructive" && "text-destructive",
              );
              const inner = (
                <>
                  {item.icon ? <span aria-hidden="true" className={cn("grid place-items-center", !current && "text-muted-foreground group-hover/settings-item:text-current")}>{item.icon}</span> : null}
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  {item.badge != null ? <span className="rounded-full bg-foreground/10 px-2 text-caption tabular-nums">{item.badge}</span> : null}
                  <ChevronRightIcon aria-hidden="true" className="rtl:-scale-x-100 hidden size-4 text-muted-foreground in-data-[slot=settings-layout]:@max-3xl/settings:block" />
                </>
              );
              const common = {
                "data-slot": "settings-nav-item",
                "data-state": current ? "active" : "inactive",
                "aria-current": current ? ("page" as const) : undefined,
                className: classes,
              };
              // A javascript:, data: or vbscript: href never becomes a link: the item is a button instead.
              const href = sanitizeUrl(item.href);
              return (
                <li key={item.id}>
                  {href ? (
                    renderLink ? (
                      renderLink({ ...common, href, onClick: () => onValueChange?.(item.id), children: inner })
                    ) : (
                      <a {...common} href={href} onClick={() => onValueChange?.(item.id)}>
                        {inner}
                      </a>
                    )
                  ) : (
                    <button {...common} type="button" onClick={() => onValueChange?.(item.id)}>
                      {inner}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export interface SettingsLayoutProps extends Omit<React.ComponentProps<"div">, "title"> {
  /** The SettingsNav. */
  nav: React.ReactNode;
  /** Page title above everything: "Account settings". */
  title?: React.ReactNode;
  /**
   * Phones only: show the page instead of the menu. Desktop always shows
   * both. Set it when a page is chosen; clear it with onBack.
   */
  showContent?: boolean;
  /** "Back to settings" on phones. */
  onBack?: () => void;
  /** Default labels.back, "Settings". */
  backLabel?: string;
  /** Every string, for translation. Defaults in defaultSettingsLayoutLabels. */
  labels?: Partial<SettingsLayoutLabels>;
  /** Element for the title. Default "h1"; "h2" when the layout sits under another h1. */
  headingAs?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
}

export interface SettingsLayoutLabels {
  /** The back button on phones. */
  back: string;
}

export const defaultSettingsLayoutLabels: SettingsLayoutLabels = { back: "Settings" };

/**
 * Menu beside content when there's room (a container query, 48rem); narrower,
 * a list that opens a page with a back button, the way iOS Settings and Airbnb's account area work.
 */
export function SettingsLayout({ nav, title, showContent = false, onBack, backLabel: backLabelProp, labels: labelsProp, headingAs: Heading = "h1", className, children, ...props }: SettingsLayoutProps) {
  const backLabel = backLabelProp ?? labelsProp?.back ?? defaultSettingsLayoutLabels.back;
  return (
    <div data-slot="settings-layout" data-view={showContent ? "content" : "nav"} className={cn("@container/settings grid gap-6", className)} {...props}>
      {title ? <Heading className={cn("font-display text-heading-2", showContent && "@max-3xl/settings:hidden")}>{title}</Heading> : null}
      <div className="grid gap-8 @3xl/settings:grid-cols-[14rem_minmax(0,1fr)] @5xl/settings:grid-cols-[16rem_minmax(0,1fr)] @5xl/settings:gap-12">
        <div data-slot="settings-layout-nav" className={cn("@3xl/settings:sticky @3xl/settings:top-6 @3xl/settings:self-start", showContent && "@max-3xl/settings:hidden")}>{nav}</div>
        <div data-slot="settings-layout-content" className={cn("grid min-w-0 content-start gap-10", !showContent && "@max-3xl/settings:hidden")}>
          {onBack ? (
            <Button type="button" variant="ghost" size="sm" onClick={onBack} className="-ms-2 justify-self-start @3xl/settings:hidden">
              <ChevronLeftIcon className="rtl:-scale-x-100" />
              {backLabel}
            </Button>
          ) : null}
          {children}
        </div>
      </div>
    </div>
  );
}
