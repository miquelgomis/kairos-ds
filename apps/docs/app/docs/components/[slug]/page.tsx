import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CopyButton } from "../../../_components/copy-button";
import { components, getComponent, SITE } from "../../../../lib/docs";
import { demos } from "../../_demos";
import { CodeBlock, Preview } from "../../_components/preview";
import { Code, DataTable, PageHeader, Pager, Section } from "../../_components/prose";

export function generateStaticParams() {
  return components.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = getComponent(slug);
  if (!c) return {};
  return {
    title: c.name,
    description: c.summary,
    alternates: {
      canonical: `/docs/components/${slug}`,
      types: { "text/markdown": `/docs/components/${slug}.md` },
    },
  };
}

export default async function ComponentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = getComponent(slug);
  if (!c) notFound();
  const demo = demos[slug];
  const href = `/docs/components/${slug}`;
  const exports = c.parts.map((p) => p.name).filter((n) => /^[A-Z]\w*$/.test(n));

  return (
    <article>
      <PageHeader overline={c.kind === "agent" ? "Agent component" : "Core component"} title={c.name} lead={c.summary}>
        <CopyButton fetchFrom={`${href}.md`} label="Copy this page as Markdown">
          Copy as Markdown
        </CopyButton>
        <a
          href={`${href}.md`}
          className="rounded-sm border border-border px-2 py-1 font-mono text-overline uppercase text-muted-foreground transition-colors motion-hover hover:border-input hover:text-foreground"
        >
          View .md
        </a>
      </PageHeader>

      {demo ? (
        <div className="mt-10">
          <Preview code={c.example} timed={demo.timed} label={c.name}>
            <demo.Demo />
          </Preview>
        </div>
      ) : null}

      <Section id="when" title="When to use it">
        <div className="grid gap-8 sm:grid-cols-2">
          <div>
            <h3 className="font-mono text-overline uppercase text-foreground">Use it for</h3>
            <ul className="mt-3 grid list-none gap-2 text-body-sm">
              {c.use.map((u) => (
                <li key={u} className="border-l border-border pl-3">{u}</li>
              ))}
            </ul>
          </div>
          {c.avoid.length ? (
            <div>
              <h3 className="font-mono text-overline uppercase text-foreground">Not for</h3>
              <ul className="mt-3 grid list-none gap-2 text-body-sm">
                {c.avoid.map((u) => (
                  <li key={u} className="border-l border-border pl-3">{u}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </Section>

      <Section id="install" title="Install">
        <p>Copy the source into your app, where you own it:</p>
        <CodeBlock code={`npx kairos-ds add ${slug}`} label="Copy install command" />
        <p>
          The shadcn CLI reads the same registry: <Code>{`npx shadcn add ${SITE}/r/${slug}.json`}</Code>. Or use the
          package as a dependency:
        </p>
        <CodeBlock code={`import { ${exports.join(", ")} } from "@kairos-ds/ui";`} label="Copy import" />
      </Section>

      <Section id="anatomy" title="Anatomy">
        <DataTable
          caption={`${c.name} parts`}
          head={["Part", "data-slot", "Role"]}
          rows={c.parts.map((p) => [<Code key="n">{p.name}</Code>, <span key="s" className="font-mono text-code">{p.slot}</span>, p.description])}
        />
      </Section>

      {c.variants.length || c.props.length ? (
        <Section id="api" title="API">
          <DataTable
            caption={`${c.name} props`}
            head={["Prop", "Type", "Default", "Description"]}
            rows={[
              ...c.variants.map((v) => [
                <Code key="n">{v.name}</Code>,
                <span key="t" className="font-mono text-code">{v.values.map((x) => `"${x}"`).join(" | ")}</span>,
                <span key="d" className="font-mono text-code">{`"${v.default}"`}</span>,
                v.description ?? "Variant.",
              ]),
              ...c.props.filter((p) => !c.variants.some((v) => v.name === p.name)).map((p) => [
                <Code key="n">{p.name}</Code>,
                <span key="t" className="font-mono text-code">{p.type}</span>,
                <span key="d" className="font-mono text-code">{p.default ?? "–"}</span>,
                p.description,
              ]),
            ]}
          />
          {c.states.length ? (
            <p>
              Style and test against its states:{" "}
              {c.states.map((s, i) => (
                <span key={s}>
                  {i ? " " : ""}
                  <Code>{s}</Code>
                </span>
              ))}
              .
            </p>
          ) : null}
        </Section>
      ) : null}

      <Section id="accessibility" title="Accessibility">
        {c.accessibility.role ? (
          <p>
            Role: <Code>{c.accessibility.role}</Code>
          </p>
        ) : null}
        {c.accessibility.keyboard.length ? (
          <DataTable
            caption="Keyboard interactions"
            head={["Keys", "Action"]}
            rows={c.accessibility.keyboard.map((k) => [<span key="k" className="font-mono text-code">{k.keys}</span>, k.action])}
          />
        ) : null}
        {c.accessibility.notes.length ? (
          <ul className="grid list-none gap-2">
            {c.accessibility.notes.map((n) => (
              <li key={n} className="border-l border-border pl-3">{n}</li>
            ))}
          </ul>
        ) : null}
      </Section>

      <Section id="tokens" title="Tokens and motion">
        <p>The semantic tokens it reads. Re-theme these and every instance follows; Figma variables bind to the same names.</p>
        <ul className="flex flex-wrap gap-1.5">
          {c.tokens.map((t) => (
            <li key={t} className="rounded-xs border border-border px-1.5 py-0.5 font-mono text-overline text-foreground">{t}</li>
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

      <Pager href={href} />
    </article>
  );
}
