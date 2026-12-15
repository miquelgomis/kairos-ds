"use client";

import { useEffect, useState } from "react";
import type { SearchEntry } from "../../lib/search-core";

let cache: SearchEntry[] | null = null;
let pending: Promise<SearchEntry[]> | null = null;

/** Fetch the search index once per visit; later calls share the same request. */
export function loadSearchIndex(): Promise<SearchEntry[]> {
  if (cache) return Promise.resolve(cache);
  pending ??= fetch("/search-index.json")
    .then((res) => {
      if (!res.ok) throw new Error(`search index: HTTP ${res.status}`);
      return res.json() as Promise<SearchEntry[]>;
    })
    .then((index) => (cache = index));
  pending.catch(() => (pending = null));
  return pending;
}

/** The search index once `enabled` turns true (it then stays loaded); null while it loads. */
export function useSearchIndex(enabled: boolean): SearchEntry[] | null {
  const [index, setIndex] = useState<SearchEntry[] | null>(cache);
  useEffect(() => {
    if (!enabled || index) return;
    let live = true;
    loadSearchIndex().then(
      (loaded) => live && setIndex(loaded),
      () => {},
    );
    return () => {
      live = false;
    };
  }, [enabled, index]);
  return index;
}
