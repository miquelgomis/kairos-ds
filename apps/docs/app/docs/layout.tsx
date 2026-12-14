import type { ReactNode } from "react";
import { DisplaySettings } from "../_components/display-settings";
import { SiteHeader } from "../_components/site-header";
import { Sidebar } from "./_components/sidebar";

export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-[90rem] px-5 sm:px-8">
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-highlight focus:px-4 focus:py-2 focus:text-highlight-foreground">
        Skip to content
      </a>
      <SiteHeader />
      <div className="lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-10 xl:gap-14">
        <aside className="lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto lg:py-8 lg:pr-2">
          <details className="group rounded-2xl border border-border px-4 py-3 lg:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between rounded-lg text-body-sm font-semibold focus-ring [&::-webkit-details-marker]:hidden">
              Browse the docs
              <span aria-hidden="true" className="text-[1.25rem] leading-none text-primary transition-transform motion-release group-open:rotate-45">+</span>
            </summary>
            <div className="pt-6 pb-4">
              <Sidebar />
            </div>
          </details>
          <div className="max-lg:hidden">
            <Sidebar />
            <div className="mt-10 rounded-2xl border border-border p-4">
              <DisplaySettings compact />
            </div>
          </div>
        </aside>
        <main id="content" className="min-w-0 py-8 lg:py-10">
          {children}
        </main>
      </div>
    </div>
  );
}
