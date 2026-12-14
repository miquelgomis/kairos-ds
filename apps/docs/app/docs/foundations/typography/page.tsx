import { typeScale } from "@kairos-ds/tokens";
import type { Metadata } from "next";
import { Code, Pager, PageHeader, Section } from "../../_components/prose";

export const metadata: Metadata = { title: "Typography", alternates: { canonical: "/docs/foundations/typography" } };

const sample: Record<string, string> = {
  display: "The moment that matters.",
  statement: "Apply 3 changes to session.ts?",
  "heading-1": "Runs",
  "heading-2": "Refactor auth",
  "heading-3": "Changed files",
  "heading-4": "Tests",
  "body-lg": "The agent moved cookie parsing into one helper and pointed both routes at it.",
  body: "One test still mocks the old parser. It was left failing so you can decide.",
  "body-sm": "3 files changed · 42 additions · 17 deletions",
  label: "Repository",
  caption: "Updated 4 minutes ago",
  overline: "T+00:03.9 · read_file",
  code: "readSessionCookie(req)",
};

const voices = [
  { name: "Interface", family: "Schibsted Grotesk", className: "font-sans", use: "Controls, headings, everything the product says.", sample: "Deploy to production" },
  { name: "Machine", family: "Martian Mono, condensed", className: "font-mono", use: "Agent output, tool calls, timecodes, code.", sample: "edit_file src/session.ts" },
  { name: "Human", family: "Newsreader", className: "font-serif", use: "What a person wrote, and the question they must answer.", sample: "Make the login page accessible." },
];

export default function TypographyPage() {
  return (
    <article>
      <PageHeader
        overline="Foundations"
        title="Typography"
        lead="Three typefaces, one per speaker. You can tell who is talking before you read a word."
      />

      <Section id="voices" title="Three voices">
        <div className="grid gap-px overflow-hidden rounded-lg border border-border bg-border">
          {voices.map((v) => (
            <div key={v.name} className="grid gap-3 bg-background p-5 sm:grid-cols-[10rem_1fr] sm:gap-6">
              <div>
                <p className="font-mono text-overline uppercase text-foreground">{v.name}</p>
                <p className="mt-1 text-body-sm">{v.family}</p>
              </div>
              <div>
                <p className={`${v.className} text-heading-3 font-normal text-foreground`}>{v.sample}</p>
                <p className="mt-1 text-body-sm">{v.use}</p>
              </div>
            </div>
          ))}
        </div>
        <p>
          The mono is set at <Code>font-stretch: 87.5%</Code>: logs fit more per line and read calmer. The serif uses
          optical sizes, so it stays delicate in a headline and sturdy in a message.
        </p>
      </Section>

      <Section id="scale" title="Scale">
        <p>
          Semantic sizes, each with its own line height, tracking and weight. Use <Code>text-body</Code>,{" "}
          <Code>text-heading-2</Code> and so on; Tailwind&apos;s <Code>text-sm</Code> to <Code>text-9xl</Code> still work for
          one-offs.
        </p>
        <ol className="grid">
          {Object.entries(typeScale).map(([name, style]) => (
            <li key={name} className="grid gap-2 border-b border-border py-5 sm:grid-cols-[9rem_1fr] sm:gap-6">
              <div className="font-mono text-overline">
                <p className="text-foreground">text-{name}</p>
                <p className="mt-1 tabular-nums">
                  {style.size * 16}px / {style.lineHeight} · {style.weight}
                </p>
              </div>
              <p className={`text-${name} min-w-0 truncate text-foreground ${style.family === "serif" ? "font-serif" : style.family === "mono" ? "font-mono" : ""} ${name === "overline" ? "uppercase" : ""}`}>
                {sample[name]}
              </p>
            </li>
          ))}
        </ol>
      </Section>

      <Pager href="/docs/foundations/typography" />
    </article>
  );
}
