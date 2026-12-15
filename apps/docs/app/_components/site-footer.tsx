import Link from "next/link";
import { REPO } from "../../lib/docs";
import { AUTHOR, NPM } from "../../lib/seo";
import { formatDate, lastUpdated } from "../../lib/history";
import { pages } from "../../lib/pages";
import { PageUpdated } from "./page-updated";
import { KMark } from "./parts";

/** Pages that print their own "Last updated" line. */
const selfDated = new Set(["/docs/brand", "/docs/contributing", "/about", "/about/miquel-gomis", "/changelog"]);
const dates = Object.fromEntries(
  Object.entries(pages)
    .filter(([path]) => !selfDated.has(path))
    .map(([path, p]) => {
      const iso = lastUpdated(...p.sources);
      return [path, { iso, label: formatDate(iso) }];
    }),
);

const links = [
  { href: "/about", label: "About" },
  { href: "/changelog", label: "Changelog" },
  { href: "/docs/contributing", label: "Contributing" },
  { href: "/docs/brand", label: "Brand" },
  { href: REPO, label: "GitHub" },
  { href: NPM.org, label: "npm" },
  { href: `${REPO}/blob/main/LICENSE`, label: "MIT licence" },
];

/**
 * The strip at the bottom of every page: who makes Kairos and where the project lives.
 * The page's one <footer> (contentinfo landmark): it sits outside <main>, so its text belongs to a landmark.
 */
export function SiteFooter() {
  return (
    <footer data-slot="site-footer" className="mx-auto mt-24 max-w-[90rem] px-5 sm:px-8">
      <div className="flex flex-col gap-4 border-t border-border py-8 text-body-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
        <div className="grid gap-1">
          <p className="flex items-center gap-2">
            <KMark className="size-5" />
            <span>
              Made by{" "}
              <a href={AUTHOR.url} rel="author" className="link-fill font-semibold text-foreground">
                {AUTHOR.name}
              </a>
              . Open source, MIT.
            </span>
          </p>
          <PageUpdated dates={dates} />
        </div>
        <nav aria-label="Project">
          <ul className="flex flex-wrap gap-x-1 gap-y-1">
            {links.map((l) => (
              <li key={l.href}>
                {l.href.startsWith("/") ? (
                  <Link href={l.href} className="inline-flex rounded-full px-2.5 py-1.5 transition-colors motion-hover focus-ring hover:bg-accent hover:text-accent-foreground">
                    {l.label}
                  </Link>
                ) : (
                  <a href={l.href} className="inline-flex rounded-full px-2.5 py-1.5 transition-colors motion-hover focus-ring hover:bg-accent hover:text-accent-foreground">
                    {l.label}
                  </a>
                )}
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
