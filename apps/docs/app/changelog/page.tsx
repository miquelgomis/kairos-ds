import type { Metadata } from "next";
import Link from "next/link";
import { REPO } from "../../lib/docs";
import { commits, formatDate, versions } from "../../lib/history";
import { breadcrumbs, jsonLd, metadataFor, NPM } from "../../lib/seo";
import { SimplePage } from "../_components/simple-page";
import { PageHeader, Section } from "../docs/_components/prose";

export const metadata: Metadata = metadataFor("/changelog");

const kinds: Record<string, string> = { feat: "Added", fix: "Fixed", docs: "Docs", build: "Build", chore: "Maintenance", refactor: "Changed", perf: "Faster", test: "Tests" };
const areas: Record<string, string> = { ui: "Components", docs: "Docs site", tokens: "Tokens", cli: "CLI", release: "Release", vision: "Vision" };

/** "feat(ui)!: text" → { kind: "Added", area: "Components", text, breaking }. Unknown shapes pass through. */
function parse(subject: string) {
  const m = subject.match(/^(\w+)(?:\(([^)]+)\))?(!)?:\s*(.+)$/);
  if (!m) return { kind: "Changed", area: "", text: subject, breaking: false };
  const [, type = "", scope = "", bang, text = ""] = m;
  return { kind: kinds[type] ?? "Changed", area: areas[scope] ?? scope, text: /^(kairos-ds|npm|[a-z]+[-.][a-z])/.test(text) ? text : text.charAt(0).toUpperCase() + text.slice(1), breaking: Boolean(bang) };
}

export default function ChangelogPage() {
  const byDay = new Map<string, typeof commits>();
  for (const c of commits) {
    const day = c.date.slice(0, 10);
    byDay.set(day, [...(byDay.get(day) ?? []), c]);
  }
  return (
    <SimplePage>
      <article>
        <PageHeader
          overline="Project"
          title="Changelog"
          lead="Every change to Kairos, newest first, from the repository history. Each line links to its commit."
        />

        <Section id="versions" title="Current versions">
          <ul className="grid gap-2 sm:grid-cols-3">
            {[
              ["@kairos-ds/ui", NPM.ui],
              ["@kairos-ds/tokens", NPM.tokens],
              ["kairos-ds", NPM.cli],
            ].map(([name, href]) => (
              <li key={name} className="grid gap-1 rounded-2xl border border-border bg-card p-4">
                <a href={href} className="link-fill justify-self-start font-mono text-code text-foreground">{name}</a>
                <span className="font-display text-heading-3 text-foreground tabular-nums">{versions[name!] ?? "unreleased"}</span>
              </li>
            ))}
          </ul>
          <p>
            Kairos is pre-1.0: minor versions may change APIs. Breaking changes are marked below.
          </p>
        </Section>

        {[...byDay.entries()].map(([day, list]) => (
          <Section key={day} id={`d-${day}`} title={formatDate(`${day}T12:00:00Z`)}>
            <ol className="grid gap-2">
              {list.map((c) => {
                const p = parse(c.subject);
                return (
                  <li key={c.hash} className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-3 gap-y-1 border-b border-border pb-2 last:border-0">
                    <span className="inline-flex h-6 items-center rounded-full bg-foreground/10 px-2.5 text-caption text-foreground">{p.kind}</span>
                    <span className="text-body-sm text-foreground">
                      {p.area ? <span className="text-muted-foreground">{p.area}: </span> : null}
                      {p.text}
                      {p.breaking ? <strong className="ml-1 font-semibold"> (breaking)</strong> : null}{" "}
                      <a href={`${REPO}/commit/${c.hash}`} className="font-mono text-caption text-muted-foreground underline-offset-2 hover:underline focus-ring rounded-xs">
                        {c.hash}
                      </a>
                    </span>
                  </li>
                );
              })}
            </ol>
          </Section>
        ))}

        <p className="mt-16 text-body-sm text-muted-foreground">
          The full history is on <a href={`${REPO}/commits/main`} className="link-fill text-foreground">GitHub</a>. Found a
          problem? See <Link href="/docs/contributing" className="link-fill text-foreground">how to report it</Link>.
        </p>
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(breadcrumbs([{ name: "Changelog", path: "/changelog" }]))} />
      </article>
    </SimplePage>
  );
}
