import type { ReactNode } from "react";
import { SiteHeader } from "./site-header";

/** Shell for pages outside the docs (about, author, changelog): the header, a skip link and one main column. */
export function SimplePage({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-[90rem] px-5 sm:px-8">
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-max focus:rounded-full focus:bg-highlight focus:px-4 focus:py-2 focus:text-highlight-foreground">
        Skip to content
      </a>
      <SiteHeader />
      <main id="content" className="py-10 lg:py-14">
        {children}
      </main>
    </div>
  );
}

/** "Last updated" line, subtle, with a machine-readable date. */
export function Updated({ iso, label }: { iso: string; label: string }) {
  return (
    <p className="mt-16 text-caption text-muted-foreground">
      Last updated <time dateTime={iso}>{label}</time>
    </p>
  );
}
