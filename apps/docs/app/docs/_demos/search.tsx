"use client";

import type { ComponentType } from "react";
import { useState } from "react";
import {
  Badge,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateHeader,
  EmptyStateMedia,
  EmptyStateTitle,
  HighlightText,
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  SearchAutocomplete,
  SortSelect,
  Tag,
  Button,
  filterSuggestions,
  formatDate,
  formatNumber,
  type SearchSuggestion,
} from "@kairos-ds/ui";
import { BookOpen, FileText, SearchX, ShoppingBag, User } from "lucide-react";

const icon = { strokeWidth: 1.75 } as const;

const index: SearchSuggestion[] = [
  { id: "d1", kind: "doc", label: "Notifications and email settings", description: "Docs › Account", href: "#doc-notifications" },
  { id: "d2", kind: "doc", label: "Import notes from another app", description: "Docs › Getting started", href: "#doc-import" },
  { id: "d3", kind: "doc", label: "Keyboard shortcuts", description: "Docs › Editor", href: "#doc-shortcuts", keywords: ["hotkeys"] },
  { id: "r1", kind: "product", label: "Notebook, linen cover", description: "A5, 160 dotted pages", href: "#notebook", meta: "€18" },
  { id: "r2", kind: "product", label: "Noise-cancelling headphones", description: "Over-ear, 30 h battery", href: "#headphones", meta: "€149" },
  { id: "r3", kind: "product", label: "Desk note holder", description: "Oak, holds 50 cards", href: "#holder", meta: "€24" },
  { id: "u1", kind: "person", label: "Nora Lind", description: "Design lead", href: "#nora" },
  { id: "u2", kind: "person", label: "Noah Petit", description: "Support", href: "#noah" },
  { id: "g1", kind: "page", label: "Pricing", description: "Plans and billing", href: "#pricing", keywords: ["plans", "cost"] },
  { id: "g2", kind: "page", label: "Newsroom", description: "Press releases and media kit", href: "#news" },
];

const groups = [
  { kind: "doc", label: "Docs", icon: <BookOpen {...icon} />, limit: 3 },
  { kind: "product", label: "Products", icon: <ShoppingBag {...icon} />, limit: 3 },
  { kind: "person", label: "People", icon: <User {...icon} />, limit: 2 },
  { kind: "page", label: "Pages", icon: <FileText {...icon} />, limit: 2 },
];

/** A stand-in for a network call: a little latency, cancelled with the signal. */
function fakeApi(query: string, signal: AbortSignal): Promise<SearchSuggestion[]> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      if (query.toLowerCase() === "error") reject(new Error("Service unavailable"));
      else resolve(filterSuggestions(index, query, { limitPerKind: 4 }));
    }, 350);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });
}

function SearchAutocompleteDemo() {
  const [last, setLast] = useState<string | null>(null);
  return (
    <div className="grid w-full max-w-xl gap-3">
      <SearchAutocomplete
        aria-label="Search the workspace"
        groups={groups}
        getSuggestions={fakeApi}
        placeholder="Search docs, products, people"
        recentKey="kairos-docs:recent-searches"
        onSelect={(s) => setLast(`Opened ${s.label}`)}
        onSearch={(q) => setLast(`Searched for “${q}”`)}
      />
      <p className="text-body-sm text-muted-foreground" aria-live="polite">
        {last ?? "Try “no”, “ne” or “error”. Press Enter to search; recent searches show when the field is empty."}
      </p>
    </div>
  );
}

type Result = { title: string; href: string; path: string[]; snippet: string; type: string; date?: string; meta?: string };

const results: { kind: string; label: string; icon: React.ReactNode; total: number; items: Result[] }[] = [
  {
    kind: "doc",
    label: "Docs",
    icon: <BookOpen {...icon} />,
    total: 23,
    items: [
      { title: "Import notes from another app", href: "#doc-import", path: ["Docs", "Getting started"], snippet: "Bring your notes over from a Markdown folder, an HTML export or a CSV file. Tags and links are kept.", type: "Guide", date: "2026-11-04" },
      { title: "Share notes with people outside your team", href: "#doc-share", path: ["Docs", "Sharing"], snippet: "Send a read-only link, or invite a guest who can comment on the notes you choose.", type: "Guide", date: "2026-09-18" },
    ],
  },
  {
    kind: "product",
    label: "Products",
    icon: <ShoppingBag {...icon} />,
    total: 6,
    items: [
      { title: "Notebook, linen cover", href: "#notebook", path: ["Shop", "Paper"], snippet: "A5 notebook with 160 dotted pages for notes, sketches and lists.", type: "Product", meta: "€18" },
    ],
  },
];

function SearchResultsBlockDemo() {
  const [kind, setKind] = useState("all");
  const [empty, setEmpty] = useState(false);
  const query = empty ? "notws" : "notes";
  const total = results.reduce((n, g) => n + g.total, 0);
  const shown = results.filter((g) => kind === "all" || g.kind === kind);
  return (
    <section aria-label="Search results page" className="grid w-full max-w-3xl gap-6">
      <SearchAutocomplete aria-label="Search results" key={query} defaultValue={query} groups={groups} getSuggestions={fakeApi} recentKey={null} onSearch={() => setEmpty(false)} />
      {empty ? (
        <EmptyState>
          <EmptyStateMedia>
            <SearchX {...icon} />
          </EmptyStateMedia>
          <EmptyStateHeader>
            <EmptyStateTitle asChild>
              <h2>Nothing matches “{query}”</h2>
            </EmptyStateTitle>
            <EmptyStateDescription>
              Did you mean{" "}
              <button type="button" className="rounded-xs font-semibold text-foreground underline decoration-primary decoration-2 underline-offset-4 focus-ring" onClick={() => setEmpty(false)}>
                notes
              </button>
              ? Fewer or broader words also help.
            </EmptyStateDescription>
          </EmptyStateHeader>
          <EmptyStateActions>
            <Button variant="outline" asChild>
              <a href="#docs">Browse the docs</a>
            </Button>
            <Button variant="outline" asChild>
              <a href="#contact">Contact support</a>
            </Button>
          </EmptyStateActions>
        </EmptyState>
      ) : (
        <>
          <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="grid gap-1">
              <h2 className="font-display text-heading-2 text-balance">Results for “{query}”</h2>
              <p className="text-body-sm text-muted-foreground tabular-nums">{formatNumber(total)} results</p>
            </div>
            <SortSelect options={[{ value: "relevance", label: "Relevance" }, { value: "newest", label: "Newest" }, { value: "name", label: "Name" }]} />
          </header>
          <div role="group" aria-label="Result types" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 py-1">
            <Tag selected={kind === "all"} onSelectedChange={() => setKind("all")}>
              All {formatNumber(total)}
            </Tag>
            {results.map((g) => (
              <Tag key={g.kind} startIcon={g.icon} selected={kind === g.kind} onSelectedChange={() => setKind(g.kind)}>
                {g.label} {g.total}
              </Tag>
            ))}
          </div>
          {shown.map((group) => (
            <section key={group.kind} aria-labelledby={`grp-${group.kind}`} className="grid gap-2">
              <h3 id={`grp-${group.kind}`} className="flex items-center gap-2 font-display text-heading-4">
                <span aria-hidden className="text-muted-foreground [&_svg]:size-4">{group.icon}</span>
                {group.label}
                <span className="font-sans text-body-sm font-normal text-muted-foreground tabular-nums">{group.total}</span>
              </h3>
              <ul className="grid gap-1">
                {group.items.map((r) => (
                  <li key={r.href} className="group/result relative flex gap-4 rounded-xl px-3 py-3 hover:bg-accent/60 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-ring">
                    <div className="grid min-w-0 flex-1 gap-1">
                      <p className="truncate text-caption text-muted-foreground">{r.path.join(" › ")}</p>
                      <h4 className="text-body font-semibold">
                        <a href={r.href} className="outline-none group-hover/result:underline underline-offset-4 after:absolute after:inset-0 after:content-['']">
                          <HighlightText text={r.title} query={query} tone="muted" />
                        </a>
                      </h4>
                      <p className="line-clamp-2 text-body-sm text-muted-foreground">
                        <HighlightText text={r.snippet} query={query} tone="muted" />
                      </p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-muted-foreground">
                        <Badge variant="outline">{r.type}</Badge>
                        {r.date ? <time dateTime={r.date}>{formatDate(new Date(r.date), "en-GB", { timeZone: "UTC" })}</time> : null}
                        {r.meta ? <span>{r.meta}</span> : null}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              <a href={`#all-${group.kind}`} className="self-start rounded-full px-3 py-1.5 text-label hover:bg-accent focus-ring">
                See all {group.total} {group.label.toLowerCase()} →
              </a>
            </section>
          ))}
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious href="#p1" aria-disabled="true" />
              </PaginationItem>
              <PaginationItem>
                <PaginationLink href="#p1" isActive>1</PaginationLink>
              </PaginationItem>
              <PaginationItem>
                <PaginationLink href="#p2">2</PaginationLink>
              </PaginationItem>
              <PaginationItem>
                <PaginationNext href="#p2" />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
          <p className="text-center text-body-sm text-muted-foreground">
            <button type="button" className="rounded-xs underline decoration-primary decoration-2 underline-offset-4 focus-ring" onClick={() => setEmpty(true)}>
              Show the no-results state
            </button>
          </p>
        </>
      )}
    </section>
  );
}

function SearchAutocompleteWithBlock() {
  return (
    <div className="grid w-full gap-12">
      <SearchAutocompleteDemo />
      <div className="grid gap-3">
        <p className="text-overline text-muted-foreground">Block: a results page from existing parts</p>
        <SearchResultsBlockDemo />
      </div>
    </div>
  );
}

/** Full-page blocks, listed on /docs/blocks. */
export const blocks: Record<string, { Demo: ComponentType; title: string }> = {
  "search-results": { Demo: SearchResultsBlockDemo, title: "Search results page" },
};

export const demos: Record<string, { Demo: ComponentType; timed?: boolean }> = {
  "search-autocomplete": { Demo: SearchAutocompleteWithBlock },
};
