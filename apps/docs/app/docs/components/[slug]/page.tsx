import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyButton } from "../../../_components/copy-button";
import { familyOf, Shape, type Family } from "../../../_components/parts";
import { blockHref, blocksUsing } from "../../../../lib/blocks";
import { componentFamilies, components, getComponent, groupOf, importOf, SITE } from "../../../../lib/docs";
import { ComponentDemo } from "../../_demos";
import { PlaygroundButton } from "../../_playground/playground";
import { CodeBlock } from "../../_components/preview";
import { Chip, Code, DataTable, PageHeader, Pager, Section } from "../../_components/prose";
import { formatDate, lastUpdated } from "../../../../lib/history";
import { authorJsonLd, breadcrumbs, componentDescription, componentTitle, jsonLd, pageMetadata } from "../../../../lib/seo";

/** Unknown slugs go straight to the site 404 (rendered statically, inside the root layout). */
export const dynamicParams = false;

export function generateStaticParams() {
  return components.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = getComponent(slug);
  if (!c) return {};
  const group = groupOf(c);
  const family = componentFamilies.find((f) => (f.groups as string[]).includes(group))?.title ?? (c.kind === "agent" ? "Agent components" : "Core components");
  const description = componentDescription(c.summary, c.name, family.replace(/ components$/, ""));
  return pageMetadata({ title: componentTitle(c.name), description, path: `/docs/components/${slug}`, markdown: `/docs/components/${slug}.md` });
}

/** TechArticle + breadcrumbs for a component page. */
function componentJsonLd(c: NonNullable<ReturnType<typeof getComponent>>, familyTitle: string, group: string, modified: string) {
  const url = `${SITE}/docs/components/${c.slug}`;
  return [
    {
      "@context": "https://schema.org",
      "@type": "TechArticle",
      headline: `${c.name} component`,
      description: c.summary,
      url,
      inLanguage: "en",
      dateModified: modified,
      author: authorJsonLd,
      publisher: { "@id": authorJsonLd["@id"] },
      isPartOf: { "@id": `${SITE}/#website` },
      about: { "@id": `${SITE}/#code` },
      articleSection: `${familyTitle} · ${group}`,
      dependencies: "@kairos-ds/ui",
      image: `${url}/opengraph-image/card`,
    },
    breadcrumbs([
      { name: "Docs", path: "/docs" },
      { name: c.name, path: `/docs/components/${c.slug}` },
    ]),
  ];
}

const pill =
  "inline-flex h-8 items-center rounded-full border border-input px-3 text-body-sm font-semibold text-foreground transition-colors motion-hover focus-ring hover:border-foreground";

/** Links to the full pages this component appears in. Long lists from one category collapse to that category. */
function UsedInBlocks({ slug }: { slug: string }) {
  const used = blocksUsing(slug);
  if (!used.length) return null;
  const categories = [...new Set(used.map((b) => b.category))];
  const collapse = used.length > 6 && categories.length === 1;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <p className="mr-1 text-body-sm text-muted-foreground">Used in blocks</p>
      {collapse ? (
        <Link href={`/docs/blocks#${categories[0]!.toLowerCase()}`} className={pill}>
          {used.length} {categories[0]!.toLowerCase()} {categories[0] === "Email" ? "templates" : "blocks"}
        </Link>
      ) : (
        <>
          {(used.length > 6 ? used.slice(0, 5) : used).map((b) => (
            <Link key={b.slug} href={blockHref(b.slug)} className={pill}>
              {b.title}
            </Link>
          ))}
          {used.length > 6 ? (
            <Link href="/docs/blocks" className={pill}>
              {used.length - 5} more
            </Link>
          ) : null}
        </>
      )}
    </div>
  );
}

export default async function ComponentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = getComponent(slug);
  if (!c) notFound();
  const href = `/docs/components/${slug}`;
  const exports = c.exports ?? [];
  const group = groupOf(c);
  const familyTitle = componentFamilies.find((f) => (f.groups as string[]).includes(group))?.title ?? (c.kind === "agent" ? "Agent components" : "Core components");
  const family: Family = familyOf[familyTitle] ?? "core";
  const modified = lastUpdated(`packages/ui/src/components/${slug}.tsx`, `packages/ui/src/components/${slug}.meta.ts`);
  const toc = [
    { id: "when", label: "When to use it" },
    { id: "install", label: "Install" },
    ...(c.variants.length || c.props.length ? [{ id: "api", label: "Props" }] : []),
    { id: "anatomy", label: "Anatomy" },
    { id: "accessibility", label: "Keyboard and screen readers" },
    { id: "tokens", label: "Tokens and motion" },
  ];

  return (
    <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_11rem] xl:gap-12">
      <article className="min-w-0">
        <PageHeader overline={`${familyTitle.replace(/ components$/, "")} · ${group}`} title={c.name} lead={c.summary} family={family}>
          <CopyButton fetchFrom={`${href}.md`}>
            Copy as Markdown
          </CopyButton>
          <a
            href={`${href}.md`}
            className="inline-flex h-8 items-center rounded-full border border-input px-3 text-body-sm font-semibold transition-colors motion-hover focus-ring hover:border-foreground"
          >
            View .md
          </a>
          <PlaygroundButton slug={slug} name={c.name} manifest={{ variants: c.variants, props: c.props }} />
          <a
            href={`/r/${slug}.json`}
            className="inline-flex h-8 items-center rounded-full border border-input px-3 text-body-sm font-semibold transition-colors motion-hover focus-ring hover:border-foreground"
          >
            Registry JSON
          </a>
        </PageHeader>

        <div className="max-w-[60rem]">
          {/* Demo titles are h3s: give them an h2 to sit under. */}
          <h2 className="sr-only">Example</h2>
          <ComponentDemo slug={slug} code={c.example} label={c.name} />
          <UsedInBlocks slug={slug} />
        </div>

        <Section id="when" title="When to use it">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-3xl bg-tile p-5 text-highlight-foreground">
              <h3 className="flex items-center gap-2 font-display text-heading-4">
                <Shape kind="agent" className="size-4" color="var(--highlight-foreground)" /> Use it for
              </h3>
              <ul className="mt-3 grid list-disc gap-2 pl-5 text-body-sm">
                {c.use.map((u) => (
                  <li key={u}>{u}</li>
                ))}
              </ul>
            </div>
            {c.avoid.length ? (
              <div className="rounded-3xl border-2 border-dashed border-border p-5">
                <h3 className="flex items-center gap-2 font-display text-heading-4 text-foreground">
                  <Shape kind="wedge" className="size-4" color="var(--highlight)" /> Not for
                </h3>
                <ul className="mt-3 grid list-disc gap-2 pl-5 text-body-sm">
                  {c.avoid.map((u) => (
                    <li key={u}>{u}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </Section>

        <Section id="install" title="Install">
          <p>Copy the source into your app, where you own it:</p>
          <CodeBlock code={`npx kairos-ds add ${slug}`} label="Copy the install command" />
          <p>
            The shadcn CLI reads the same registry: <Code>{`npx shadcn add ${SITE}/r/shadcn/${slug}.json`}</Code>. Or use the
            package as a dependency:
          </p>
          <CodeBlock code={`import { ${exports.join(", ")} } from "${importOf(c).from}";`} label="Copy the import" />
          {importOf(c).peers.length ? (
            <>
              <p>
                <Code>{importOf(c).from}</Code> is an optional entry: install its peers first. The root{" "}
                <Code>@kairos-ds/ui</Code> entry never needs them.
              </p>
              <CodeBlock code={`npm i ${importOf(c).peers.join(" ")}`} label="Copy the peer install command" />
            </>
          ) : null}
        </Section>

        {c.variants.length || c.props.length ? (
          <Section id="api" title="Props">
            <DataTable
              caption={`${c.name} props`}
              head={["Prop", "Type", "Default", "Description"]}
              rows={[
                ...c.variants.map((v) => [
                  <code key="n" className="font-mono text-code font-medium">{v.name}</code>,
                  <span key="t" className="flex flex-wrap gap-1">{v.values.map((x) => <Chip key={x}>{`"${x}"`}</Chip>)}</span>,
                  <Chip key="d" strong>{`"${v.default}"`}</Chip>,
                  v.description ?? "Variant.",
                ]),
                ...c.props.filter((p) => !c.variants.some((v) => v.name === p.name)).map((p) => [
                  <code key="n" className="font-mono text-code font-medium">{p.name}</code>,
                  <span key="t" className="font-mono text-code break-words">{p.type}</span>,
                  p.default ? <Chip key="d" strong>{p.default}</Chip> : <span key="d">none</span>,
                  p.description,
                ]),
              ]}
            />
            {c.states.length ? (
              <p className="text-body-sm">
                States you can style and test:{" "}
                {c.states.map((s, i) => (
                  <span key={s}>
                    {i ? " " : ""}
                    <Chip>{s}</Chip>
                  </span>
                ))}
              </p>
            ) : null}
          </Section>
        ) : null}

        <Section id="anatomy" title="Anatomy">
          <DataTable
            caption={`${c.name} parts`}
            head={["Part", "data-slot", "Role"]}
            rows={c.parts.map((p) => [<code key="n" className="font-mono text-code font-medium">{p.name}</code>, <span key="s" className="font-mono text-code break-words">{p.slot}</span>, p.description])}
          />
        </Section>

        <Section id="accessibility" title="Keyboard and screen readers">
          {c.accessibility.role ? (
            <p>
              Role: <Code>{c.accessibility.role}</Code>
            </p>
          ) : null}
          {c.accessibility.keyboard.length ? (
            <ul className="grid gap-2">
              {c.accessibility.keyboard.map((k, i) => (
                <li key={`${k.keys}-${i}`} className="flex flex-wrap items-center gap-3 rounded-2xl border border-border px-4 py-3">
                  <kbd className="rounded-lg border-2 border-foreground bg-card px-2 py-0.5 font-mono text-code font-medium text-foreground shadow-[0_2px_0_0_var(--foreground)]">{k.keys}</kbd>
                  <span className="text-body-sm text-foreground">{k.action}</span>
                </li>
              ))}
            </ul>
          ) : null}
          {c.accessibility.notes.length ? (
            <ul className="grid list-disc gap-2 pl-5 text-body-sm marker:text-primary">
              {c.accessibility.notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          ) : null}
        </Section>

        <Section id="tokens" title="Tokens and motion">
          <p>The semantic tokens it reads. Repaint these and every instance follows; Figma variables bind to the same names.</p>
          <ul className="flex flex-wrap gap-1.5">
            {c.tokens.map((t) => (
              <li key={t}>
                <Chip>{t}</Chip>
              </li>
            ))}
          </ul>
          {c.motion.length ? (
            <p>
              Motion:{" "}
              {c.motion.map((m, i) => (
                <span key={m}>
                  {i ? ", " : ""}
                  <Code>{m}</Code>
                </span>
              ))}
              . Every animation respects the motion setting and <Code>prefers-reduced-motion</Code>.
            </p>
          ) : null}
        </Section>

        <p className="mt-16 text-caption text-muted-foreground">
          Last updated <time dateTime={modified}>{formatDate(modified)}</time>
        </p>
        <Pager href={href} />
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(componentJsonLd(c, familyTitle, group, modified))} />
      </article>

      <nav aria-label="On this page" className="max-xl:hidden">
        <div className="sticky top-20 py-2">
          <p className="text-body-sm font-semibold">On this page</p>
          <ul className="mt-3 grid gap-0.5 border-l-2 border-border text-body-sm">
            {toc.map((t) => (
              <li key={t.id}>
                <a href={`#${t.id}`} className="-ml-0.5 block rounded-r-md border-l-2 border-transparent py-1 pl-3 text-muted-foreground transition-colors motion-hover focus-ring hover:border-highlight hover:text-foreground">
                  {t.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </nav>
    </div>
  );
}

