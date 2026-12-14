import type { Metadata } from "next";
import Link from "next/link";
import { blockCategories, blockEmbedHref, blockHref, blocks, blocksIn, type BlockInfo } from "../../../lib/blocks";
import { SITE } from "../../../lib/docs";
import { breadcrumbs, jsonLd, metadataFor } from "../../../lib/seo";
import { PageHeader } from "../_components/prose";

export const metadata: Metadata = metadataFor("/docs/blocks");

const anchor = (category: string) => category.toLowerCase().replace(/\s+/g, "-");

const intro: Record<(typeof blockCategories)[number], string> = {
  Account: "Getting in and managing an account.",
  Booking: "Stays and orders, from search to the day it arrives.",
  Directory: "Listings people browse, compare and vote on.",
  Search: "Results for a query, and the page when there are none.",
  Forms: "Long forms that tell people exactly what to fix.",
  "Back office": "Screens for the people who run the product.",
  Editor: "Writing and publishing a post.",
  Status: "Telling users what is down, and the screen where you say so.",
  Email: "Transactional and marketing emails from email-kit, rendered to table HTML built for Gmail, Outlook and Apple Mail.",
};

/**
 * A live thumbnail: the block's own page in an iframe four times the card's
 * width (two for emails), scaled down. Inert, so it is neither focusable nor
 * read out; the title link is the way in.
 */
function Thumb({ b }: { b: BlockInfo }) {
  const email = b.kind === "email";
  return (
    <div
      inert
      aria-hidden="true"
      className={`relative overflow-hidden rounded-xl border border-border bg-background ${email ? "aspect-[4/3]" : "aspect-[16/10]"}`}
    >
      <iframe
        src={blockEmbedHref(b.slug)}
        title={`${b.title} thumbnail`}
        loading="lazy"
        tabIndex={-1}
        className={`pointer-events-none absolute top-0 left-0 origin-top-left border-0 ${email ? "h-[200%] w-[200%] scale-50" : "h-[400%] w-[400%] scale-25"}`}
      />
    </div>
  );
}

function BlockCard({ b }: { b: BlockInfo }) {
  return (
    <li className="group relative grid content-start gap-3 rounded-2xl border border-border bg-card p-2 transition-[translate,box-shadow,border-color] motion-hover hover:-translate-y-0.5 hover:border-foreground hover:shadow-md has-[a:active]:translate-y-0 has-[a:active]:shadow-xs">
      <Thumb b={b} />
      <div className="grid gap-1 px-2 pb-2">
        <h3 className="font-display text-heading-4">
          <Link href={blockHref(b.slug)} className="rounded-md focus-ring after:absolute after:inset-0 after:rounded-2xl">
            {b.title}
          </Link>
        </h3>
        <p className="line-clamp-3 text-body-sm text-pretty text-muted-foreground">{b.summary}</p>
        <p className="mt-1 text-caption text-muted-foreground tabular-nums">
          {b.uses.length === 1 ? "1 component" : `${b.uses.length} components`}
        </p>
      </div>
    </li>
  );
}

export default function BlocksPage() {
  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "Kairos blocks",
      url: `${SITE}/docs/blocks`,
      isPartOf: { "@id": `${SITE}/#website` },
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: blocks.length,
        itemListElement: blocks.map((b, i) => ({ "@type": "ListItem", position: i + 1, name: b.title, url: `${SITE}${blockHref(b.slug)}` })),
      },
    },
    breadcrumbs([
      { name: "Docs", path: "/docs" },
      { name: "Blocks", path: "/docs/blocks" },
    ]),
  ];

  return (
    <article className="min-w-0">
      <PageHeader
        overline={`${blocks.length} blocks`}
        title="Blocks"
        lead="Whole pages and emails built from Kairos components and nothing else. Open one to try it at desktop, tablet and phone widths, then copy its code and swap in your data."
      />

      <nav aria-label="Block categories" className="mt-8">
        <ul className="flex flex-wrap gap-2">
          {blockCategories.map((c) => (
            <li key={c}>
              <a
                href={`#${anchor(c)}`}
                className="inline-flex h-8 items-center gap-2 rounded-full border border-input px-3 text-body-sm font-semibold transition-colors motion-hover focus-ring hover:border-foreground"
              >
                {c}
                <span className="font-medium text-muted-foreground tabular-nums">{blocksIn(c).length}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {blockCategories.map((c) => (
        <section key={c} aria-labelledby={anchor(c)} className="mt-16 scroll-mt-8">
          <div className="max-w-[48rem]">
            <h2 id={anchor(c)} className="font-display text-heading-2">
              <a href={`#${anchor(c)}`} className="rounded-md focus-ring hover:text-primary">
                {c}
              </a>
            </h2>
            <p className="mt-2 text-body text-pretty text-muted-foreground">{intro[c]}</p>
          </div>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
            {blocksIn(c).map((b) => (
              <BlockCard key={b.slug} b={b} />
            ))}
          </ul>
        </section>
      ))}

      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(ld)} />
    </article>
  );
}
