import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { blockEmbedHref, blockHref, blocks, getBlock } from "../../../../lib/blocks";
import { getComponent, REPO, SITE } from "../../../../lib/docs";
import { formatDate, lastUpdated } from "../../../../lib/history";
import { authorJsonLd, breadcrumbs, jsonLd, pageMetadata } from "../../../../lib/seo";
import { PageHeader, Pager, Section } from "../../_components/prose";
import { BlockPreview } from "../_components/block-preview";
import { blockSource } from "../source";

/** Unknown slugs go straight to the site 404 (rendered statically, inside the root layout). */
export const dynamicParams = false;

export function generateStaticParams() {
  return blocks.map((b) => ({ slug: b.slug }));
}

const pageTitle = (b: NonNullable<ReturnType<typeof getBlock>>) => (b.kind === "email" ? `${b.title} email template` : `${b.title} block`);

function describe(b: NonNullable<ReturnType<typeof getBlock>>): string {
  const text = `${b.summary} A ${b.kind === "email" ? "Kairos email template" : "Kairos block"} for React, Next.js and Tailwind.`;
  return text.length <= 160 ? text : b.summary;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const b = getBlock(slug);
  if (!b) return {};
  return pageMetadata({ title: pageTitle(b), description: describe(b), path: blockHref(slug) });
}

const linkButton =
  "inline-flex h-8 items-center rounded-full border border-input px-3 text-body-sm font-semibold transition-colors motion-hover focus-ring hover:border-foreground";

export default async function BlockPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const b = getBlock(slug);
  if (!b) notFound();
  const href = blockHref(slug);
  const source = blockSource(b);
  const fileUrl = `${REPO}/blob/main/${b.source.file}${source ? `#L${source.from}-L${source.to}` : ""}`;
  const fileName = b.source.file.split("/").at(-1);
  const uses = b.uses.map((s) => getComponent(s)).filter((c) => c !== undefined);
  const modified = lastUpdated(b.source.file, "apps/docs/lib/blocks.ts");

  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "TechArticle",
      headline: pageTitle(b),
      description: b.summary,
      url: `${SITE}${href}`,
      inLanguage: "en",
      dateModified: modified,
      author: authorJsonLd,
      publisher: { "@id": authorJsonLd["@id"] },
      isPartOf: { "@id": `${SITE}/#website` },
      about: { "@id": `${SITE}/#code` },
      articleSection: `Blocks · ${b.category}`,
      dependencies: "@kairos-ds/ui",
      image: `${SITE}${href}/opengraph-image/card`,
    },
    breadcrumbs([
      { name: "Docs", path: "/docs" },
      { name: "Blocks", path: "/docs/blocks" },
      { name: b.title, path: href },
    ]),
  ];

  return (
    <article className="min-w-0">
      <PageHeader
        overline={`Blocks · ${b.category}`}
        title={b.title}
        lead={b.summary}
      >
        <a href={fileUrl} className={linkButton}>
          Source on GitHub
        </a>
      </PageHeader>

      <div className="mt-10">
        <BlockPreview
          slug={slug}
          title={b.title}
          kind={b.kind}
          embed={blockEmbedHref(slug)}
          code={source?.code ?? null}
          extra={
            <p className="text-body-sm text-muted-foreground">
              The block function from{" "}
              <a href={fileUrl} className="font-mono text-code text-foreground underline decoration-foreground/30 underline-offset-4 focus-ring hover:decoration-foreground">
                {fileName}
              </a>
              . Its sample data and small helpers live in the same file. Install the parts it uses with{" "}
              <code className="font-mono text-code text-foreground">npx kairos-ds add {uses.slice(0, 3).map((c) => c.slug).join(" ")}</code>
              {uses.length > 3 ? " and the rest of the list below" : ""}.
            </p>
          }
        />
      </div>

      <Section id="uses" title="Uses">
        <p>
          {uses.length === 1 ? "One component" : `${uses.length} components`}, each with its own page, props and keyboard map.
        </p>
        <ul className="grid gap-2 sm:grid-cols-2">
          {uses.map((c) => (
            <li key={c.slug}>
              <Link
                href={`/docs/components/${c.slug}`}
                className="grid h-full gap-0.5 rounded-2xl border border-border px-4 py-3 transition-[translate,box-shadow,border-color] motion-hover focus-ring hover:-translate-y-0.5 hover:border-foreground hover:shadow-md"
              >
                <span className="font-semibold text-foreground">{c.name}</span>
                <span className="line-clamp-2 text-body-sm">{c.summary}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <p className="mt-16 text-caption text-muted-foreground">
        Last updated <time dateTime={modified}>{formatDate(modified)}</time>
      </p>
      <Pager href={href} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(ld)} />
    </article>
  );
}
