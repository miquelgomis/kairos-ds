"use client";

import { cn } from "@kairos-ds/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useEffect, useId, useRef } from "react";
import type { NavSection } from "../../../lib/docs";
import { familyOf, Shape } from "../../_components/parts";

/** The nav without summaries: what the sidebar draws, passed from the server layout. */
export type SidebarNav = (Omit<NavSection, "items"> & { items: { title: string; href: string }[] })[];

/** The docs navigation. Searching is the header's job (⌘K): one search box, not two. */
export function Sidebar({ nav }: { nav: SidebarNav }) {
  const pathname = usePathname();
  const ref = useRef<HTMLElement>(null);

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
      {nav.map((section, i) => {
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
