"use client";

import { cn } from "@kairos-ds/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useEffect, useId, useRef, useState } from "react";
import type { NavSection } from "../../../lib/docs";
import { searchIn } from "../../../lib/search-core";
import { familyOf, Shape } from "../../_components/parts";
import { useSearchIndex } from "../../_components/use-search-index";

/** The nav without summaries: what the sidebar draws, passed from the server layout. */
export type SidebarNav = (Omit<NavSection, "items"> & { items: { title: string; href: string }[] })[];

export function Sidebar({ nav }: { nav: SidebarNav }) {
  const pathname = usePathname();
  const ref = useRef<HTMLElement>(null);
  const [filter, setFilter] = useState("");
  const [wantIndex, setWantIndex] = useState(false);
  const filterId = useId();
  const index = useSearchIndex(wantIndex || filter.trim() !== "");
  const matches = filter.trim() ? (index ? searchIn(index, filter, 60) : []) : null;

  // Keep the current page in view when the list is long (80+ components).
  useEffect(() => {
    const current = ref.current?.querySelector<HTMLElement>('[aria-current="page"]');
    const scroller = ref.current?.closest("aside");
    if (!current || !scroller || scroller.scrollHeight <= scroller.clientHeight) return;
    const top = current.offsetTop - scroller.clientHeight / 3;
    if (current.offsetTop < scroller.scrollTop || current.offsetTop > scroller.scrollTop + scroller.clientHeight - 40) {
      scroller.scrollTo({ top });
    }
  }, [pathname]);

  const families = new Map<string, number>();
  for (const s of nav) if (s.family) families.set(s.family, (families.get(s.family) ?? 0) + s.items.length);

  return (
    <nav ref={ref} aria-label="Documentation" className="grid grid-cols-[minmax(0,1fr)] gap-6 p-1 text-body-sm [&_a]:[overflow-wrap:anywhere] [&_ul]:grid-cols-[minmax(0,1fr)]">
      {/* stays in view while the long list scrolls: under the site header on phones, at the top of the sidebar on desktop */}
      <div data-slot="docs-filter" className="sticky top-16 z-10 -mx-1 -mt-2 bg-background px-1 pt-2 pb-3 lg:top-0 lg:-mt-1 lg:pt-8">
      <div className="relative">
        <label htmlFor={filterId} className="sr-only">Filter pages</label>
        <svg viewBox="0 0 16 16" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true"><circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M10.5 10.5 14 14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
        <input
          id={filterId}
          type="search"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          onFocus={() => setWantIndex(true)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setFilter("");
          }}
          placeholder="Filter: modal, table, date…"
          autoComplete="off"
          className="h-9 w-full rounded-full border border-input bg-background pr-3 pl-9 text-body-sm shadow-xs outline-none placeholder:text-muted-foreground focus-ring"
        />
      </div>
      </div>
      {matches ? (
        <div>
          <p aria-live="polite" className="mb-1 px-3 text-caption font-semibold text-muted-foreground">
            {!index ? "Searching…" : matches.length === 0 ? `Nothing matches “${filter.trim()}”` : `${matches.length} ${matches.length === 1 ? "match" : "matches"}`}
          </p>
          <ul className="grid">
            {matches.map((m) => (
              <li key={m.href}>
                <Link
                  href={m.href}
                  aria-current={pathname === m.href ? "page" : undefined}
                  className={cn(
                    "grid rounded-2xl px-3 py-1.5 transition-colors motion-hover focus-ring",
                    pathname === m.href ? "bg-highlight text-highlight-foreground" : "hover:bg-accent",
                  )}
                >
                  <span className="font-medium">{m.title}</span>
                  <span className="text-caption text-muted-foreground">{m.section}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {!matches && nav.map((section, i) => {
        const firstOfFamily = section.family && nav[i - 1]?.family !== section.family;
        return (
          <Fragment key={`${section.family ?? ""}${section.title}`}>
            {firstOfFamily ? (
              <p className="-mb-2 flex items-center gap-2 pt-3 font-display text-[1.15rem] font-bold tracking-[-0.03em]">
                <Shape kind={familyOf[section.family!] ?? "core"} className="size-4" color="var(--highlight)" />
                {section.familyHref ? (
                  <Link
                    href={section.familyHref}
                    aria-current={pathname === section.familyHref ? "page" : undefined}
                    className={cn(
                      "-mx-1.5 rounded-full px-1.5 transition-colors motion-hover focus-ring",
                      pathname === section.familyHref ? "bg-highlight text-highlight-foreground" : "hover:bg-accent",
                    )}
                  >
                    {section.family}
                  </Link>
                ) : (
                  section.family!.replace(/ components$/, "")
                )}
                <span className="ml-auto font-sans text-caption font-medium tabular-nums text-muted-foreground">{families.get(section.family!) ?? 0}</span>
              </p>
            ) : null}
            <SidebarSection section={section} pathname={pathname} />
          </Fragment>
        );
      })}
    </nav>
  );
}

function SidebarSection({ section, pathname }: { section: SidebarNav[number]; pathname: string }) {
  // useId, not a slug: the sidebar renders twice (phone drawer and desktop rail), so ids must differ.
  const id = useId();
  return (
    <div>
      {/* A label, not a heading: these come before the page's h1 in the DOM and would break the outline. */}
      <p
        id={id}
        className={cn(
          "mb-1 flex items-baseline justify-between px-3 text-caption font-semibold text-muted-foreground",
        )}
      >
        {section.title}
        {section.family ? <span className="font-medium tabular-nums">{section.items.length}</span> : null}
      </p>
      <ul aria-labelledby={id} className="grid">
        {section.items.map((item) => {
          const current = pathname === item.href;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "block rounded-full px-3 py-1 transition-colors motion-hover focus-ring",
                  current ? "bg-highlight font-semibold text-highlight-foreground" : "text-foreground/85 hover:bg-accent hover:text-foreground",
                )}
              >
                {item.title}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
