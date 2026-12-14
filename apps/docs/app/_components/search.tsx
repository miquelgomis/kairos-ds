"use client";

import { Dialog, DialogContent, DialogTitle, Kbd, KbdGroup, cn } from "@kairos-ds/ui";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useState } from "react";
import { allPages, nav } from "../../lib/docs";

const sectionOf = new Map(nav.flatMap((s) => s.items.map((i) => [i.href, s.title] as const)));

function score(query: string, title: string, summary: string): number {
  const q = query.toLowerCase().trim();
  if (!q) return 1;
  const t = title.toLowerCase();
  if (t === q) return 100;
  if (t.startsWith(q)) return 50;
  if (t.includes(q)) return 30;
  if (summary.toLowerCase().includes(q)) return 10;
  // loose subsequence match on the title: "drm" finds DropdownMenu
  let i = 0;
  for (const ch of t) if (ch === q[i]) i++;
  return i === q.length ? 5 : 0;
}

/** ⌘K / Ctrl+K page search. A combobox inside a dialog. */
export function Search() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const router = useRouter();
  const listId = useId();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((o) => !o);
      } else if (event.key === "/" && !open) {
        const el = event.target as HTMLElement;
        if (el.closest("input, textarea, [contenteditable=true]")) return;
        event.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const results = useMemo(
    () =>
      allPages
        .map((p) => ({ ...p, score: score(query, p.title, p.summary) }))
        .filter((p) => p.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 12),
    [query],
  );

  const go = (href: string) => {
    setOpen(false);
    setQuery("");
    router.push(href);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-8 items-center gap-3 rounded-md border border-border pr-1.5 pl-3 text-body-sm text-muted-foreground transition-colors motion-hover hover:border-input hover:text-foreground"
      >
        <span>Search</span>
        <KbdGroup className="max-sm:hidden" aria-hidden="true">
          <Kbd>⌘</Kbd>
          <Kbd>K</Kbd>
        </KbdGroup>
      </button>
      <Dialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) setQuery("");
        }}
      >
        <DialogContent showClose={false} className="top-[12vh] mt-0 max-w-xl gap-0 overflow-hidden p-0">
          <DialogTitle className="sr-only">Search the documentation</DialogTitle>
          <input
            autoFocus
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={results[active] ? `${listId}-${active}` : undefined}
            aria-label="Search pages"
            placeholder="Search components, foundations, guides…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, results.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
              } else if (e.key === "Enter" && results[active]) {
                e.preventDefault();
                go(results[active].href);
              }
            }}
            className="h-14 w-full border-b border-border bg-transparent px-5 text-body outline-none placeholder:text-muted-foreground"
          />
          <ul id={listId} role="listbox" aria-label="Pages" className="max-h-[50vh] overflow-y-auto p-2">
            {results.length === 0 ? (
              <li className="px-3 py-6 text-center text-body-sm text-muted-foreground">Nothing matches “{query}”.</li>
            ) : (
              results.map((r, i) => (
                <li
                  key={r.href}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onPointerMove={() => setActive(i)}
                  onClick={() => go(r.href)}
                  className={cn(
                    "grid cursor-pointer grid-cols-[1fr_auto] gap-x-4 rounded-md px-3 py-2",
                    i === active && "bg-accent text-accent-foreground",
                  )}
                >
                  <span className="text-label">{r.title}</span>
                  <span className="font-mono text-overline uppercase text-muted-foreground">{sectionOf.get(r.href)}</span>
                  <span className="col-span-2 truncate text-body-sm text-muted-foreground">{r.summary}</span>
                </li>
              ))
            )}
          </ul>
          <p className="flex gap-4 border-t border-border px-5 py-2.5 font-mono text-overline text-muted-foreground" aria-hidden="true">
            <span><Kbd>↑</Kbd> <Kbd>↓</Kbd> move</span>
            <span><Kbd>↵</Kbd> open</span>
            <span><Kbd>esc</Kbd> close</span>
          </p>
        </DialogContent>
      </Dialog>
    </>
  );
}
