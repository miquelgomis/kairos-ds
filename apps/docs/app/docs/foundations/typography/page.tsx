import { typeScale } from "@kairos-ds/tokens";
import type { Metadata } from "next";
import { metadataFor } from "../../../../lib/seo";
import { Code, Pager, PageHeader, Section } from "../../_components/prose";

export const metadata: Metadata = metadataFor("/docs/foundations/typography");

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
  overline: "Decision needed",
  code: "readSessionCookie(req)",
  figure: "1,284",
};

const faces = [
  { name: "Display", family: "Funnel Display", className: "font-display font-bold tracking-[-0.03em]", use: "Headings, titles, big numbers. Bold and tightly set.", sample: "Ship the part, own the code" },
  { name: "Interface", family: "Funnel Sans", className: "font-sans", use: "Everything else the product says: body, labels, buttons, menus.", sample: "Save changes" },
  { name: "Mono", family: "DM Mono", className: "font-mono", use: "Code, tool calls, keyboard shortcuts, timestamps, IDs.", sample: "edit_file src/session.ts" },
];

export default function TypographyPage() {
  return (
    <article>
      <PageHeader
        overline="Foundations"
        title="Typography"
        lead="Three faces. A characterful display for headings, a calm sans for the interface, a mono for anything a machine would type. Always sentence case."
      />

      <Section id="faces" title="Three faces">
        <div className="grid gap-px overflow-hidden rounded-2xl border border-border bg-border">
          {faces.map((v) => (
            <div key={v.name} className="grid gap-3 bg-card p-5 sm:grid-cols-[10rem_1fr] sm:gap-6">
              <div>
                <p className="text-label text-foreground">{v.name}</p>
                <p className="mt-1 text-body-sm">{v.family}</p>
              </div>
              <div>
                <p className={`${v.className} text-heading-3 text-foreground`}>{v.sample}</p>
                <p className="mt-1 text-body-sm">{v.use}</p>
              </div>
            </div>
          ))}
        </div>
        <p>
          Text is never uppercase and never letter-spaced. Small labels are sentence case at <Code>text-overline</Code> or{" "}
          <Code>text-caption</Code>; headings get their character from the display face and tight negative tracking, not
          from capitals. <Code>font-serif</Code> survives only as an alias of the display face for older code.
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
              <div className="font-mono text-caption">
                <p className="text-foreground">text-{name}</p>
                <p className="mt-1 tabular-nums">
                  {style.size * 16}px / {style.lineHeight} · {style.weight}
                </p>
              </div>
              <p className={`text-${name} min-w-0 truncate text-foreground ${style.family === "display" ? "font-display" : style.family === "mono" ? "font-mono" : ""}`}>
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
