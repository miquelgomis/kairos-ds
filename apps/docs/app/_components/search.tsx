"use client";

import { Dialog, DialogContent, DialogTitle, Kbd, KbdGroup, cn } from "@kairos-ds/ui";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useState } from "react";
import { searchIn } from "../../lib/search-core";
import { loadSearchIndex, useSearchIndex } from "./use-search-index";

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

  const index = useSearchIndex(open);
  const results = useMemo(
    () => (!index ? [] : query.trim() ? searchIn(index, query, 40) : index.slice(0, 12).map((p) => ({ ...p, section: "Start here" }))),
    [index, query],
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
        // start fetching the index as the pointer or focus arrives, so it is usually there on open
        onPointerEnter={() => void loadSearchIndex().catch(() => {})}
        onFocus={() => void loadSearchIndex().catch(() => {})}
        // No aria-label: the name comes from the visible "Search" (plus a hidden " the docs"), so it
        // matches what people see and say (WCAG 2.5.3). The shortcut is announced, not read as text.
        aria-keyshortcuts="Meta+K Control+K"
        className="flex h-9 items-center gap-3 rounded-full border border-border pr-2 pl-3.5 text-body-sm text-muted-foreground transition-colors motion-hover focus-ring hover:border-foreground hover:text-foreground max-sm:w-9 max-sm:justify-center max-sm:gap-0 max-sm:p-0"
      >
        <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true"><circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M10.5 10.5 14 14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
        <span className="max-sm:sr-only">
          Search<span className="sr-only"> the docs</span>
        </span>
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
            placeholder="Search 250+ components and guides…"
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
            className="h-16 w-full border-b border-border bg-transparent px-6 font-display text-heading-4 outline-none placeholder:font-sans placeholder:text-body placeholder:text-muted-foreground"
          />
          <p className="sr-only" aria-live="polite">{query.trim() ? `${results.length} results` : ""}</p>
          <ul id={listId} role="listbox" aria-label="Pages" className="max-h-[50vh] overflow-y-auto p-2">
            {!index ? (
              <li className="px-3 py-6 text-center text-body-sm text-muted-foreground">Loading the index…</li>
            ) : results.length === 0 ? (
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
                    "grid cursor-pointer grid-cols-[1fr_auto] gap-x-4 rounded-xl px-3 py-2.5",
                    i === active && "bg-highlight text-highlight-foreground [&_.text-muted-foreground]:text-highlight-foreground/75",
                  )}
                >
                  <span className="text-label">{r.title}</span>
                  <span className="text-caption text-muted-foreground">{r.section}</span>
                  <span className="col-span-2 truncate text-body-sm text-muted-foreground">{r.summary}</span>
                </li>
              ))
            )}
          </ul>
          <p className="flex gap-4 border-t border-border px-6 py-3 text-caption text-muted-foreground" aria-hidden="true">
            <span><Kbd>↑</Kbd> <Kbd>↓</Kbd> move</span>
            <span><Kbd>↵</Kbd> open</span>
            <span><Kbd>esc</Kbd> close</span>
          </p>
        </DialogContent>
      </Dialog>
    </>
  );
}
