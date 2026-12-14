import type { Metadata } from "next";
import Link from "next/link";
import { REPO } from "../../../lib/docs";
import { formatDate, lastUpdated } from "../../../lib/history";
import { pages } from "../../../lib/pages";
import { AUTHOR, breadcrumbs, jsonLd, metadataFor } from "../../../lib/seo";
import { Code, PageHeader, Pager, Section } from "../_components/prose";

export const metadata: Metadata = metadataFor("/docs/contributing");

const link = "link-fill text-foreground";

export default function ContributingPage() {
  const modified = lastUpdated(...pages["/docs/contributing"].sources);
  return (
    <article>
      <PageHeader
        overline="Project"
        title="Contributing and editorial policy"
        lead="What a component has to pass before it ships, how these docs are written and kept accurate, and how to tell us when something is wrong."
      />

      <Section id="review" title="How components are reviewed">
        <p>
          Every component is checked against <a href={`${REPO}/blob/main/docs/DESIGN-LANGUAGE.md`} className={link}>the design language</a>{" "}
          and its review checklist before it is merged. In practice that means:
        </p>
        <ul className="grid list-disc gap-2 pl-5">
          <li>Semantic tokens only: no hex values, no palette steps, no one-off colours. Pink only for a person&apos;s action or a selection.</li>
          <li>It looks right in the dark and the light theme, on a desktop and on a 390 px phone, with no horizontal overflow.</li>
          <li>Every part has a <Code>data-slot</Code>, state is exposed as <Code>data-state</Code>, and all props are forwarded.</li>
          <li>Motion comes from the motion utilities, so it respects reduced motion and the off setting.</li>
          <li>A metadata file describes it honestly: parts, variants, keyboard map, tokens, motion and dependencies.</li>
        </ul>
        <p>
          Kairos is maintained by{" "}
          <Link href={AUTHOR.page} className={link}>{AUTHOR.name}</Link>, who reviews every change.
        </p>
      </Section>

      <Section id="accessibility" title="Accessibility and testing">
        <ul className="grid list-disc gap-2 pl-5">
          <li>Interactive components follow the WAI-ARIA authoring patterns and work with the keyboard alone.</li>
          <li>Focus is always visible: a 2 px ring in the focus colour, never removed.</li>
          <li>Live updates are announced to screen readers; agent components never move focus on their own.</li>
          <li>Components are tested with Vitest and jsdom, and the tests run axe on rendered output.</li>
          <li>The token package tests contrast for every text and background pair in both themes.</li>
        </ul>
      </Section>

      <Section id="docs" title="How the docs are written">
        <p>
          Component pages are generated from each component&apos;s metadata, the same file that feeds the{" "}
          <Link href="/docs/agents" className={link}>manifest, the registry and the Markdown twins</Link>. If a prop is not in
          the code, it is not in the docs. Demos on each page render the real component.
        </p>
        <p>
          Hand-written pages (foundations, guides, this one) are plain English, in sentence case, with concrete examples and no
          marketing claims. They show the date they last changed. When a component changes, its page changes in the same
          commit.
        </p>
      </Section>

      <Section id="report" title="Report a problem">
        <p>
          Open an issue on <a href={`${REPO}/issues`} className={link}>GitHub</a>. Helpful details: the component and its
          version, what you expected, what happened, and the browser, screen reader or device if it matters. For a wrong or
          outdated page, include the page address.
        </p>
        <p>
          Pull requests are welcome. For anything larger than a fix, open an issue first so we can agree on the shape before
          you write code. Changes are listed in the <Link href="/changelog" className={link}>changelog</Link>.
        </p>
      </Section>

      <p className="mt-16 text-caption text-muted-foreground">
        Last updated <time dateTime={modified}>{formatDate(modified)}</time>
      </p>
      <Pager href="/docs/contributing" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(breadcrumbs([{ name: "Docs", path: "/docs" }, { name: "Contributing", path: "/docs/contributing" }]))}
      />
    </article>
  );
}
