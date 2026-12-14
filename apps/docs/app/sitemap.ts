import type { MetadataRoute } from "next";
import { blockHref, blocks } from "../lib/blocks";
import { allPages, components, SITE } from "../lib/docs";
import { lastUpdated } from "../lib/history";
import { pages } from "../lib/pages";

/**
 * Every human page: home, docs, foundations, integrations, brand, about, changelog and
 * every component and block. Machine twins (.md, /r/*, /tokens/*, llms.txt) are crawlable but not listed.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const entries = new Map<string, MetadataRoute.Sitemap[number]>();
  const add = (path: string, priority: number, lastModified: string, changeFrequency: "weekly" | "monthly" = "weekly") => {
    if (!entries.has(path)) entries.set(path, { url: `${SITE}${path === "/" ? "" : path}`, lastModified, changeFrequency, priority });
  };

  add("/", 1, lastUpdated("apps/docs/app/page.tsx"));
  for (const [path, p] of Object.entries(pages)) {
    const priority = path === "/docs" ? 0.9 : path.startsWith("/docs/") ? 0.7 : 0.5;
    add(path, priority, lastUpdated(...p.sources), path.startsWith("/docs") ? "weekly" : "monthly");
  }
  for (const c of components) {
    add(`/docs/components/${c.slug}`, 0.8, lastUpdated(`packages/ui/src/components/${c.slug}.tsx`, `packages/ui/src/components/${c.slug}.meta.ts`));
  }
  for (const b of blocks) add(blockHref(b.slug), 0.7, lastUpdated(b.source.file, "apps/docs/lib/blocks.ts"));
  // Anything new in the nav that has no entry above yet.
  for (const item of allPages) add(item.href, 0.6, lastUpdated());
  return [...entries.values()];
}
