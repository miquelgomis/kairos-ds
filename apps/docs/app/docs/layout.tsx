import type { ReactNode } from "react";
import { SiteHeader } from "../_components/site-header";
import { nav } from "../../lib/docs";
import { Sidebar, type SidebarNav } from "./_components/sidebar";

// Titles and links only: summaries stay on the server, out of every page's payload.
const sidebarNav: SidebarNav = nav.map((s) => ({ ...s, items: s.items.map(({ title, href }) => ({ title, href })) }));

export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-[90rem] px-5 sm:px-8">
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-max focus:rounded-full focus:bg-highlight focus:px-4 focus:py-2 focus:text-highlight-foreground">
        Skip to content
      </a>
      <SiteHeader />
      <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10 xl:gap-14">
        {/* The sidebar scrolls on its own: a reserved, thin scrollbar gutter keeps it off the counts, and overscroll-contain
            stops a scroll that reaches its end from carrying on into the page. */}
        <aside className="pt-6 lg:sticky lg:top-16 lg:h-[calc(100dvh-4rem)] lg:overflow-y-auto lg:overscroll-contain lg:pt-8 lg:pb-8 lg:pe-3 lg:[scrollbar-gutter:stable] lg:[scrollbar-width:thin]">
          <details className="group rounded-2xl border border-border px-4 py-3 lg:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between rounded-lg text-body-sm font-semibold focus-ring [&::-webkit-details-marker]:hidden">
              Browse the docs
              <span aria-hidden="true" className="text-[1.25rem] leading-none text-primary transition-transform motion-release group-open:rotate-45">+</span>
            </summary>
            <div className="pt-6 pb-4">
              <Sidebar nav={sidebarNav} />
            </div>
          </details>
          <div className="max-lg:hidden">
            <Sidebar nav={sidebarNav} />
          </div>
        </aside>
        <main id="content" className="min-w-0 py-8 lg:py-10">
          {children}
        </main>
      </div>
    </div>
  );
}
