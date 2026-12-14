import type { ReactNode } from "react";
import { DisplaySettings } from "../_components/display-settings";
import { SiteHeader } from "../_components/site-header";
import { Sidebar } from "./_components/sidebar";

export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-[84rem] px-5 sm:px-8">
      <SiteHeader />
      <div className="lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-12 xl:gap-16">
        <aside className="lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto lg:py-10 lg:pr-2">
          <details className="group border-b border-border py-3 lg:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between text-body-sm text-muted-foreground [&::-webkit-details-marker]:hidden">
              Browse the docs
              <span aria-hidden="true" className="font-mono transition-transform motion-press group-open:rotate-45">+</span>
            </summary>
            <div className="pt-6 pb-4">
              <Sidebar />
            </div>
          </details>
          <div className="max-lg:hidden">
            <Sidebar />
            <div className="mt-12 border-t border-border pt-6">
              <DisplaySettings compact />
            </div>
          </div>
        </aside>
        <main id="content" className="min-w-0 py-10 lg:py-14">
          {children}
        </main>
      </div>
    </div>
  );
}
