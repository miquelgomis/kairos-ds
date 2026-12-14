import type { Metadata } from "next";
import { NotFoundHelp } from "./_components/not-found-help";
import { SiteHeader } from "./_components/site-header";

export const metadata: Metadata = {
  title: "Page not found",
  description: "This address has no page on the Kairos docs. Closest matches, search and links to the docs.",
};

export default function NotFound() {
  return (
    <div className="mx-auto max-w-[90rem] px-5 sm:px-8">
      <SiteHeader />
      <main id="content" className="grid justify-items-start">
        <NotFoundHelp />
      </main>
    </div>
  );
}
