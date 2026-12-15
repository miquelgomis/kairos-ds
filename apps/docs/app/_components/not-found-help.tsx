"use client";

import { Button } from "@kairos-ds/ui";
import Link from "next/link";
import { useEffect, useId, useMemo, useState } from "react";
import { searchIn, type SearchEntry } from "../../lib/search-core";
import { useSearchIndex } from "./use-search-index";

/** "/docs/components/date-pickr" → "date pickr": the words worth searching for. */
function queryFrom(pathname: string): string {
  const segments = decodeURIComponent(pathname)
    .split("/")
    .filter(Boolean)
    .filter((s) => !["docs", "components", "foundations", "integrations"].includes(s));
  return (segments.at(-1) ?? "").replace(/\.(md|html?|json)$/, "").replace(/[-_.+]+/g, " ").trim();
}

/** Edit distance, for ranking near-misses ("buton" is closer to Button than to AddToCartButton). */
function distance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0]!;
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const next = row[j]!;
      row[j] = Math.min(row[j]! + 1, row[j - 1]! + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = next;
    }
  }
  return row[b.length]!;
}

const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Closest pages to the missing path: whole query first, then each word on its own. */
function closest(index: readonly SearchEntry[], query: string) {
  const q = squash(query);
  const direct = searchIn(index, query, 12)
    .map((r) => ({ r, d: distance(q, squash(r.title)) }))
    .sort((a, b) => a.d - b.d || b.r.score - a.r.score)
    .slice(0, 5)
    .map((x) => x.r);
  if (direct.length) return direct;
  const seen = new Set<string>();
  return query
    .split(" ")
    .filter((w) => w.length >= 3)
    .flatMap((w) => searchIn(index, w, 3))
    .filter((r) => (seen.has(r.href) ? false : (seen.add(r.href), true)))
    .slice(0, 5);
}

const fallback = [
  { title: "Introduction", href: "/docs", summary: "What Kairos is and the idea behind it.", section: "Start" },
  { title: "Installation", href: "/docs/installation", summary: "Add Kairos to a Next.js app with the CLI or npm.", section: "Start" },
  { title: "Button", href: "/docs/components/button", summary: "The first component most people look up.", section: "Core · Actions" },
];

/** The three parts of the K, fallen apart. They snap back together on hover. */
function Tumbled() {
  return (
    <svg viewBox="0 0 120 64" className="h-auto w-44 sm:w-56" aria-hidden="true" focusable="false">
      <g className="origin-center transition-transform motion-release group-hover:translate-x-1">
        <rect x="6" y="42" width="44" height="16" rx="3" fill="var(--foreground)" transform="rotate(-6 28 50)" />
      </g>
      <path d="M62 58 L70 22 L104 30 Z" fill="var(--highlight)" className="group-hover:animate-wobble" />
      <path d="M86 6 A24 22 0 0 1 110 28 L86 28 Z" fill="var(--sun)" transform="rotate(18 98 17)" />
    </svg>
  );
}

export function NotFoundHelp({ headingLevel = 1 }: { headingLevel?: 1 | 2 }) {
  // The 404 is prerendered once for every missing address, so the real path only exists in the
  // browser. Read it after hydration: server and first client render agree, then the matches fill in.
  const [pathname, setPathname] = useState("");
  useEffect(() => setPathname(window.location.pathname), []);
  const initial = useMemo(() => queryFrom(pathname), [pathname]);
  const index = useSearchIndex(true);
  const suggestions = useMemo(() => (index && initial ? closest(index, initial) : []), [index, initial]);
  const [query, setQuery] = useState("");
  const live = useMemo(() => (index && query.trim() ? searchIn(index, query, 6) : []), [index, query]);
  const inputId = useId();
  const Heading = headingLevel === 1 ? "h1" : "h2";
  const list = suggestions.length ? suggestions : fallback;

  return (
    <div data-slot="not-found" className="group grid w-full max-w-[44rem] gap-8 py-10 sm:py-16">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
        <p className="font-display text-[clamp(5rem,18vw,8.5rem)] leading-[0.8] font-bold tracking-[-0.06em] tabular-nums">404</p>
        <Tumbled />
      </div>
      <div className="grid gap-3">
        <Heading className="font-display text-heading-2 tracking-[-0.04em] text-balance">This page did not snap together</Heading>
        <p className="max-w-[60ch] text-body-lg text-pretty text-muted-foreground">
          Nothing lives at <code className="rounded-xs bg-foreground/10 px-1.5 py-0.5 font-mono text-[0.85em] text-foreground [overflow-wrap:anywhere]">{pathname || "this address"}</code>.
          The link may have a typo, or the page moved.
        </p>
      </div>

      <section aria-labelledby={`${inputId}-closest`} className="grid gap-3">
        <h2 id={`${inputId}-closest`} className="font-display text-heading-4">
          {suggestions.length ? "Closest matches" : "Good places to start"}
        </h2>
        <ul className="grid gap-2">
          {list.map((r) => (
            <li key={r.href}>
              <Link
                href={r.href}
                className="grid gap-0.5 rounded-2xl border border-border bg-card px-4 py-3 transition-[translate,box-shadow,border-color] motion-hover focus-ring hover:-translate-y-0.5 hover:border-foreground hover:shadow-md"
              >
                <span className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-display text-heading-4">{r.title}</span>
                  <span className="text-caption text-muted-foreground">{r.section}</span>
                </span>
                <span className="text-body-sm text-muted-foreground">{r.summary}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <form role="search" className="grid gap-2" onSubmit={(e) => e.preventDefault()}>
        <label htmlFor={inputId} className="text-label">
          Search the docs
        </label>
        <input
          id={inputId}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={initial ? `e.g. ${initial}` : "e.g. date picker"}
          autoComplete="off"
          className="h-11 w-full rounded-lg border border-input bg-background px-4 text-body shadow-xs focus-ring placeholder:text-muted-foreground"
        />
        <div aria-live="polite" className="sr-only">
          {query.trim() ? `${live.length} ${live.length === 1 ? "result" : "results"}` : ""}
        </div>
        {query.trim() ? (
          live.length ? (
            <ul className="grid gap-1 rounded-xl border border-border bg-popover p-1.5">
              {live.map((r) => (
                <li key={r.href}>
                  <Link href={r.href} className="flex items-baseline justify-between gap-3 rounded-md px-3 py-2 transition-colors motion-hover focus-ring hover:bg-accent hover:text-accent-foreground">
                    <span className="font-semibold">{r.title}</span>
                    <span className="truncate text-caption text-muted-foreground">{r.section}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-body-sm text-muted-foreground">No page matches “{query.trim()}”. Try a shorter word, or browse the docs.</p>
          )
        ) : null}
      </form>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Button asChild>
          <Link href="/docs">Browse the docs</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/">Go to the home page</Link>
        </Button>
      </div>
      <p className="text-body-sm text-muted-foreground">
        Need a 404 for your own app?{" "}
        <Link href="/docs/components/error-page" className="link-fill text-foreground">
          Use ErrorPage
        </Link>
        .
      </p>
    </div>
  );
}
