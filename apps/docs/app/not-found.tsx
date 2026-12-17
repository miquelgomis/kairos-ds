import type { Metadata } from "next";
import { NotFoundHelp } from "./_components/not-found-help";
import { SiteHeader } from "./_components/site-header";

export const metadata: Metadata = {
  title: "Page not found",
  description: "This address has no page on the Kairos docs. Closest matches, search and links to the docs.",
  // A missing page has no canonical address; drop the one the root layout sets.
  alternates: { canonical: null },
  // No robots here: Next already marks a 404 noindex, and a second tag contradicted it.
  // Open Graph without the home's url: a missing page shared somewhere isn't the home.
  openGraph: { type: "website", siteName: "Kairos", title: "Page not found", description: "This address has no page on the Kairos docs." },
};

/**
 * Every 404, /docs ones included: rendered statically inside the root layout, so the display
 * boot script runs and the saved theme holds. Unknown component and block slugs land here too
 * (their routes set `dynamicParams = false`).
 */
export default function NotFound() {
  return (
    <div className="mx-auto max-w-[90rem] px-5 sm:px-8">
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-max focus:rounded-full focus:bg-highlight focus:px-4 focus:py-2 focus:text-highlight-foreground">
        Skip to content
      </a>
      <SiteHeader />
      <main id="content" className="grid justify-items-start">
        <NotFoundHelp />
      </main>
    </div>
  );
}
