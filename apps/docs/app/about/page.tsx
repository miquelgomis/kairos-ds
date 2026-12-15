import type { Metadata } from "next";
import Link from "next/link";
import { agentComponents, components, familyComponents, REPO } from "../../lib/docs";
import { formatDate, lastUpdated, versions } from "../../lib/history";
import { pages } from "../../lib/pages";
import { AUTHOR, breadcrumbs, jsonLd, metadataFor, NPM } from "../../lib/seo";
import { SimplePage, Updated } from "../_components/simple-page";
import { DataTable, PageHeader, Section } from "../docs/_components/prose";

export const metadata: Metadata = metadataFor("/about");

const link = "link-fill text-foreground";

export default function AboutPage() {
  const modified = lastUpdated(...pages["/about"].sources);
  return (
    <SimplePage>
      <article>
        <PageHeader
          overline="About"
          title="About Kairos"
          lead={`Kairos is an open-source design system for React, Next.js and Tailwind CSS: ${components.length} components, the tokens they are built on, and docs written for people and for coding agents.`}
        />

        <Section id="what" title="What it is">
          <p>
            Kairos is a set of parts for building products: {familyComponents("Core components").length} core components
            (buttons, forms, overlays, tables, layout), {familyComponents("Kits").length} kit components (commerce,
            accounts, booking, reviews, page sections, email) and {agentComponents.length} agent components (messages,
            tool calls, plans, approvals) for products where an AI does part of the work. They share one set of design
            tokens, so a shop, a dashboard and an agent console built from them look like one product.
          </p>
          <p>
            You can install it as an npm package or copy each component&apos;s source into your app with the CLI and own it.
            The registry is compatible with shadcn/ui.
          </p>
        </Section>

        <Section id="why" title="Why it exists">
          <p>
            Most component libraries are built for one kind of product, and most of them look alike. Kairos is meant to cover
            the whole range a small team ships, from the landing page to the back office to the chat with an agent, and to
            look like itself while doing it. The visual identity, Pine &amp; Pink, keeps pink for the things a person does
            and a quieter green for what an agent does, so it is always clear who acted.
          </p>
          <p>
            Coding agents now write a lot of interface code, so every page here has a machine-readable twin: a Markdown
            version, a JSON manifest and a registry entry, generated from the same source.
          </p>
        </Section>

        <Section id="who" title="Who makes it">
          <p>
            Kairos is designed, built and maintained by{" "}
            <Link href={AUTHOR.page} className={link}>
              {AUTHOR.name}
            </Link>
            . He writes the design language, the components, the tokens, the CLI and this site. You can find his other work on{" "}
            <a href={AUTHOR.url} rel="author me" className={link}>
              www.miquelgomis.es
            </a>
            , which is also the way to get in touch.
          </p>
        </Section>

        <Section id="how-built" title="How it is built">
          <ul className="grid list-disc gap-2 pl-5">
            <li>
              <strong>Code is the source of truth.</strong> Each component has a metadata file next to its source. The
              component pages, the Markdown twins, <Link href="/llms.txt" className={link}>llms.txt</Link> and the registry
              are generated from it, so the docs cannot describe props that do not exist.
            </li>
            <li>
              <strong>Tested.</strong> Components are tested with Vitest and jsdom, including automated accessibility checks
              with axe.
            </li>
            <li>
              <strong>Contrast is checked, not hoped for.</strong> The token package tests every text and background pair in
              both themes and writes a contrast report on every build.
            </li>
            <li>
              <strong>Decisions are written down.</strong> The reasons behind the identity and the architecture are logged in{" "}
              <a href={`${REPO}/blob/main/docs/VISION.md`} className={link}>docs/VISION.md</a>, and the visual rules in{" "}
              <a href={`${REPO}/blob/main/docs/DESIGN-LANGUAGE.md`} className={link}>docs/DESIGN-LANGUAGE.md</a>.
            </li>
            <li>
              <strong>Open source.</strong> MIT licence, public repository on{" "}
              <a href={REPO} className={link}>GitHub</a>.
            </li>
          </ul>
        </Section>

        <Section id="maintained" title="How it is maintained">
          <p>
            Releases are npm versions. Every change is listed in the <Link href="/changelog" className={link}>changelog</Link>,
            taken from the repository history. Bugs and requests go to{" "}
            <a href={`${REPO}/issues`} className={link}>GitHub issues</a>; the{" "}
            <Link href="/docs/contributing" className={link}>contributing page</Link> explains how components are reviewed.
          </p>
          <DataTable
            caption="Packages on npm"
            head={["Package", "Version", "What it is"]}
            rows={[
              [<a key="p" href={NPM.ui} className={link}>@kairos-ds/ui</a>, versions["@kairos-ds/ui"] ?? "", "The components."],
              [<a key="p" href={NPM.tokens} className={link}>@kairos-ds/tokens</a>, versions["@kairos-ds/tokens"] ?? "", "Design tokens: CSS variables, DTCG JSON, the theming API."],
              [<a key="p" href={NPM.cli} className={link}>kairos-ds</a>, versions["kairos-ds"] ?? "", "The CLI: init, add, theme, list, diff."],
            ]}
          />
        </Section>

        <Updated iso={modified} label={formatDate(modified)} />
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(breadcrumbs([{ name: "About", path: "/about" }]))} />
      </article>
    </SimplePage>
  );
}
