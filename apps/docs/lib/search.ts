import { blockHref, blocks } from "./blocks";
import { components, nav } from "./docs";
import { compact, normalise, searchIn, type SearchEntry, type SearchResult } from "./search-core";

/** The search index, built on the server from the nav, the manifest and the blocks. Served at /search-index.json. */

export type { SearchEntry, SearchResult };

const sectionOf = new Map(
  nav.flatMap((s) => s.items.map((i) => [i.href, s.family ? `${s.family.replace(/ components$/, "")} · ${s.title}` : s.title] as const)),
);
const metaOf = new Map(components.map((c) => [`/docs/components/${c.slug}`, c]));
const blockOf = new Map(blocks.map((b) => [blockHref(b.slug), b]));

const blocksIndex = {
  title: "Blocks",
  href: "/docs/blocks",
  summary: "Full pages and emails built from Kairos components: sign-in, settings, search, listings, status pages and transactional email.",
};

export const searchIndex: SearchEntry[] = [
  ...nav.flatMap((s) => s.items.map((item) => ({ item, section: sectionOf.get(item.href) ?? s.title }))),
  { item: blocksIndex, section: "Blocks" },
].map(({ item, section }) => {
  const meta = metaOf.get(item.href);
  const block = blockOf.get(item.href);
  return {
    title: item.title,
    href: item.href,
    summary: item.summary,
    section,
    fields: {
      title: normalise(item.title),
      compactTitle: compact(item.title),
      ids: normalise([meta?.slug ?? block?.slug ?? "", ...(meta?.parts.map((p) => p.name) ?? [])].join(" ")),
      section: normalise(block ? `${section} block template page` : section),
      // Twice: split ("you tube") and as written ("youtube"), so brand words match either way.
      summary: both(item.summary),
      extra: both([...(meta?.use ?? []), ...(block?.uses ?? [])].join(" ")),
    },
  };
});


export const searchDocs = (query: string, limit = 50): SearchResult[] => searchIn(searchIndex, query, limit);

/** A field normalised with camelCase split, plus the words as written when that differs ("YouTube" → "you tube youtube"). */
function both(text: string): string {
  const split = normalise(text);
  const plain = text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  return plain === split ? split : `${split} ${plain}`;
}
