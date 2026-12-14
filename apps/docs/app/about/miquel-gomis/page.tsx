import type { Metadata } from "next";
import Link from "next/link";
import { components, REPO, SITE } from "../../../lib/docs";
import { formatDate, lastUpdated } from "../../../lib/history";
import { pages } from "../../../lib/pages";
import { AUTHOR, authorJsonLd, breadcrumbs, jsonLd, metadataFor } from "../../../lib/seo";
import { SimplePage, Updated } from "../../_components/simple-page";
import { PageHeader, Section } from "../../docs/_components/prose";

export const metadata: Metadata = metadataFor("/about/miquel-gomis");

const link = "link-fill text-foreground";

const work = [
  { href: "/docs", title: "The docs", summary: "Introduction, installation and the guide for coding agents." },
  { href: "/docs/foundations/color", title: "Foundations", summary: "Colour, type, motion, layout, elevation, theming and tokens." },
  { href: "/docs/components/button", title: "Components", summary: `${components.length} components, each with a live demo, props, keyboard map and tokens.` },
  { href: "/docs/brand", title: "Brand", summary: "The K mark, its rules and every logo file." },
  { href: "/changelog", title: "Changelog", summary: "What changed, from the repository history." },
];

export default function AuthorPage() {
  const modified = lastUpdated(...pages["/about/miquel-gomis"].sources);
  const profile = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: `${SITE}${AUTHOR.page}`,
    dateModified: modified,
    mainEntity: { ...authorJsonLd, knowsAbout: ["Design systems", "React", "Next.js", "Tailwind CSS", "Accessibility"] },
  };
  return (
    <SimplePage>
      <article>
        <PageHeader
          overline="Author"
          title={AUTHOR.name}
          lead="Miquel Gomis designs, builds and maintains Kairos: the design language, the components, the tokens, the CLI and this site."
        />

        <Section id="here" title="What he works on here">
          <p>
            He wrote the Pine &amp; Pink design language and holds every component to it, builds the components and their
            tests, and keeps the docs generated from the code so they stay accurate. He also makes CallHuman, a service that
            lets an AI agent phone a person; its{" "}
            <Link href="/docs/integrations/callhuman" className={link}>
              reference integration
            </Link>{" "}
            is in these docs.
          </p>
        </Section>

        <Section id="work" title="His work on Kairos">
          <ul className="grid gap-2">
            {work.map((w) => (
              <li key={w.href}>
                <Link
                  href={w.href}
                  className="grid gap-0.5 rounded-2xl border border-border bg-card px-4 py-3 transition-[translate,box-shadow,border-color] motion-hover focus-ring hover:-translate-y-0.5 hover:border-foreground hover:shadow-md"
                >
                  <span className="font-display text-heading-4 text-foreground">{w.title}</span>
                  <span className="text-body-sm">{w.summary}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="elsewhere" title="Elsewhere">
          <ul className="grid gap-2">
            <li>
              Website:{" "}
              <a href={AUTHOR.url} rel="author me" className={link}>
                www.miquelgomis.es
              </a>{" "}
              (the place to get in touch)
            </li>
            <li>
              GitHub:{" "}
              <a href={AUTHOR.github} rel="me" className={link}>
                github.com/miquelgomis
              </a>
              , where the <a href={REPO} className={link}>Kairos repository</a> lives
            </li>
          </ul>
        </Section>

        <Updated iso={modified} label={formatDate(modified)} />
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(profile)} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={jsonLd(breadcrumbs([{ name: "About", path: "/about" }, { name: AUTHOR.name, path: AUTHOR.page }]))}
        />
      </article>
    </SimplePage>
  );
}
