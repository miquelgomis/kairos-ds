import { checkContrast, createPalettes, type SemanticName } from "@kairos-ds/tokens";
import type { ReactNode } from "react";
import { DisplaySettings } from "./_components/display-settings";
import { Logo } from "./_components/logo";
import { Session } from "./_components/session";

const REPO = "https://github.com/miquelgomis/kairos-ds";

const contrast = checkContrast(createPalettes());
const shownPairs: Array<[SemanticName, SemanticName, string]> = [
  ["foreground", "background", "Body text"],
  ["muted-foreground", "background", "Secondary text"],
  ["primary-foreground", "primary", "Label on a decision"],
  ["ai", "background", "Agent activity"],
  ["input", "background", "Form control outline"],
  ["ring", "background", "Focus ring"],
];
const ratioOf = (fg: SemanticName, bg: SemanticName, theme: "dark" | "light") =>
  contrast.find((r) => r.fg === fg && r.bg === bg && r.theme === theme)!;

export default function Home() {
  return (
    <div className="mx-auto max-w-[76rem] px-5 sm:px-8">
      <SiteHeader />

      <main>
        <section className="grid gap-x-8 pt-16 pb-14 sm:pt-24 lg:grid-cols-12">
          <div className="lg:col-span-11">
            <p className="font-mono text-overline uppercase text-muted-foreground">
              A design system for products built with AI
            </p>
            <h1 className="mt-6 font-serif text-[clamp(2.75rem,7.2vw,5.75rem)] leading-[0.98] tracking-[-0.03em] text-balance">
              Interfaces for the moment that <em className="text-primary">matters</em>.
            </h1>
          </div>
          <p className="mt-8 max-w-[52ch] text-body-lg text-muted-foreground lg:col-span-7 lg:col-start-1">
            Your agent works in <Term>chronos</Term>: continuous, quiet, mostly not your business. You work in{" "}
            <Term accent>kairos</Term>: the moment something needs deciding. Kairos keeps the first calm and makes the
            second unmistakable, for people and for the agents that read your interface.
          </p>
        </section>

        <div className="max-w-[54rem]">
          <Session />
        </div>

        <Chapter number="01" label="Time" title="Two kinds of time, two kinds of interface.">
          <Timeline />
          <div className="mt-12 grid gap-10 md:grid-cols-2 md:gap-16">
            <div>
              <h3 className="font-mono text-overline uppercase text-ai">Chronos · the agent&apos;s time</h3>
              <p className="mt-3 text-body text-muted-foreground">
                Reading, planning, calling tools, streaming. Continuous and mostly uneventful. Kairos renders it in
                monospace and steel: visible when you look, silent when you don&apos;t.
              </p>
              <ComponentList items={["Tool call", "Step timeline", "Streaming text", "Reasoning", "Usage meter"]} />
            </div>
            <div>
              <h3 className="font-mono text-overline uppercase text-primary">Kairos · your moment</h3>
              <p className="mt-3 text-body text-muted-foreground">
                Approve an action, choose a plan, correct an assumption, confirm before something irreversible. Rare by
                design, so the interface spends its only colour here.
              </p>
              <ComponentList items={["Approval", "Choice", "Confirmation", "Interrupt", "Undo"]} />
            </div>
          </div>
        </Chapter>

        <Chapter number="02" label="Readers" title="Every component is read twice.">
          <p className="max-w-[60ch] text-body text-muted-foreground">
            Once by a person, and once by an agent: a coding agent writing your UI, or a browser agent operating it.
            The accessibility tree is the agent&apos;s interface, so Kairos designs it as carefully as the pixels.
          </p>
          <div className="mt-10 grid border border-border md:grid-cols-2">
            <figure className="flex flex-col border-b border-border p-6 md:border-r md:border-b-0">
              <figcaption className="font-mono text-overline uppercase text-muted-foreground">What a person sees</figcaption>
              <div className="my-auto border border-border bg-card max-md:mt-6">
                <div className="flex items-center justify-between gap-3 px-4 py-3">
                  <span className="flex min-w-0 items-center gap-3">
                    <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-success" />
                    <span className="font-mono text-code">registry.search</span>
                    <span className="truncate text-body-sm text-muted-foreground">&ldquo;approval&rdquo;</span>
                  </span>
                  <span className="font-mono text-caption text-muted-foreground">0.6s</span>
                </div>
                <div className="border-t border-border px-4 py-3 text-body-sm text-muted-foreground">
                  4 results · <span className="text-foreground underline decoration-border underline-offset-4">Show input</span>
                </div>
              </div>
            </figure>
            <figure className="p-6">
              <figcaption className="font-mono text-overline uppercase text-muted-foreground">What an agent reads</figcaption>
              <pre className="mt-6 overflow-x-auto font-mono text-code text-ai">
{`group "Tool call: registry.search"
  status "Succeeded in 0.6 seconds"
  button "Show input"  expanded=false
  region "Result"
    list  4 items

data-slot="tool-call"
data-state="succeeded"`}
              </pre>
            </figure>
          </div>
        </Chapter>

        <Chapter number="03" label="Guarantees" title="Accessible by construction, not by review.">
          <p className="max-w-[60ch] text-body text-muted-foreground">
            The build fails if a colour pair falls below WCAG 2.2 AA in either theme. {contrast.length} pairs are
            checked on every build, and the palette generator is tested against every brand hue, so your colours stay
            accessible too.
          </p>
          <div className="mt-10 overflow-x-auto">
            <table className="w-full min-w-[34rem] text-left">
              <caption className="sr-only">Contrast ratios of key colour pairs, computed at build time</caption>
              <thead>
                <tr className="border-b border-muted-foreground font-mono text-overline uppercase text-muted-foreground">
                  <th scope="col" className="py-2 pr-4 font-normal">Pair</th>
                  <th scope="col" className="py-2 pr-4 font-normal">Tokens</th>
                  <th scope="col" className="py-2 pr-4 text-right font-normal">Dark</th>
                  <th scope="col" className="py-2 pr-4 text-right font-normal">Light</th>
                  <th scope="col" className="py-2 text-right font-normal">Needs</th>
                </tr>
              </thead>
              <tbody className="text-body-sm">
                {shownPairs.map(([fg, bg, label]) => {
                  const d = ratioOf(fg, bg, "dark");
                  const l = ratioOf(fg, bg, "light");
                  return (
                    <tr key={`${fg}-${bg}`} className="border-b border-border">
                      <th scope="row" className="py-3 pr-4 font-normal">{label}</th>
                      <td className="py-3 pr-4 font-mono text-caption text-muted-foreground">
                        {fg} / {bg}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono text-code tabular-nums">{d.ratio.toFixed(2)}</td>
                      <td className="py-3 pr-4 text-right font-mono text-code tabular-nums">{l.ratio.toFixed(2)}</td>
                      <td className="py-3 text-right font-mono text-code tabular-nums text-muted-foreground">{d.required}:1</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <dl className="mt-12 grid gap-8 sm:grid-cols-3">
            <Guarantee term="Motion has three tiers">
              Full, reduced (follows your OS) and off, for agents, tests and screenshots. Try them at the bottom of the page.
            </Guarantee>
            <Guarantee term="Focus is always drawn">
              A 2px outline with an offset gap. Never a glow that disappears in high-contrast mode.
            </Guarantee>
            <Guarantee term="Nothing loops forever">
              Ambient motion is opt-in and pausable. Loading motion stops when the work does.
            </Guarantee>
          </dl>
        </Chapter>

        <Chapter number="04" label="Contents" title="What is in the box, honestly.">
          <ol className="max-w-[54rem] font-mono text-code">
            <IndexRow name="Foundations" detail="colour · type · motion · space · layers" status="ready" />
            <IndexRow name="Tokens as data" detail="DTCG 2025.10 JSON with Figma metadata" status="ready" />
            <IndexRow name="Agent patterns" detail="approval · tool call · plan · diff · citation" status="in design" />
            <IndexRow name="Components" detail="the shadcn-compatible core, rebuilt in Kairos" status="in progress" />
            <IndexRow name="For agents" detail="manifest · llms.txt · MCP server · lint rules" status="planned" />
          </ol>
        </Chapter>
      </main>

      <SiteFooter />
    </div>
  );
}

function SiteHeader() {
  return (
    <header className="flex items-center justify-between border-b border-border py-4">
      <a href="/" className="rounded-xs" aria-label="Kairos, home">
        <Logo />
      </a>
      <nav aria-label="Primary">
        <ul className="flex items-center gap-6 text-body-sm text-muted-foreground">
          <li>
            <a className="rounded-xs transition-colors motion-hover hover:text-foreground" href={`${REPO}/blob/main/docs/VISION.md`}>
              Vision
            </a>
          </li>
          <li>
            <a className="rounded-xs transition-colors motion-hover hover:text-foreground" href={REPO}>
              GitHub
            </a>
          </li>
        </ul>
      </nav>
    </header>
  );
}

function SiteFooter() {
  return (
    <footer className="mt-32 border-t border-border py-10">
      <div className="grid gap-12 md:grid-cols-[1fr_auto] md:items-start">
        <div>
          <p className="font-serif text-statement">
            <span className="italic">kairós</span> <span className="text-muted-foreground">(καιρός)</span>
          </p>
          <p className="mt-2 max-w-[44ch] text-body-sm text-muted-foreground">
            Ancient Greek for the right, critical moment, as opposed to chronos, the time that merely passes.
          </p>
          <p className="mt-6 font-mono text-overline uppercase text-muted-foreground">
            Pre-release · v0.1 in progress ·{" "}
            <a className="underline underline-offset-4 hover:text-foreground" href={REPO}>
              Source on GitHub
            </a>
          </p>
        </div>
        <DisplaySettings />
      </div>
    </footer>
  );
}

function Chapter({ number, label, title, children }: { number: string; label: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`ch-${number}`} className="mt-32 grid gap-x-8 lg:grid-cols-12">
      <p className="font-mono text-overline uppercase text-muted-foreground lg:col-span-2 lg:pt-3">
        {number} / {label}
      </p>
      <div className="mt-3 lg:col-span-10 lg:mt-0">
        <h2 id={`ch-${number}`} className="max-w-[24ch] text-heading-1 text-balance">
          {title}
        </h2>
        <div className="mt-6">{children}</div>
      </div>
    </section>
  );
}

function Term({ children, accent }: { children: ReactNode; accent?: boolean }) {
  return <em className={`font-serif text-[1.08em] ${accent ? "text-primary" : "text-ai"}`}>{children}</em>;
}

function ComponentList({ items }: { items: string[] }) {
  return (
    <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-1 font-mono text-caption text-muted-foreground">
      {items.map((i) => (
        <li key={i}>{i}</li>
      ))}
    </ul>
  );
}

function Guarantee({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="border-t border-muted-foreground pt-3">
      <dt className="text-label">{term}</dt>
      <dd className="mt-1.5 text-body-sm text-muted-foreground">{children}</dd>
    </div>
  );
}

function IndexRow({ name, detail, status }: { name: string; detail: string; status: "ready" | "in progress" | "in design" | "planned" }) {
  return (
    <li className="grid grid-cols-[1fr_auto] items-baseline gap-4 border-b border-border py-3 sm:grid-cols-[12rem_1fr_auto]">
      <span className="font-sans text-body text-foreground">{name}</span>
      <span className="hidden truncate text-muted-foreground sm:block">{detail}</span>
      <span className={status === "ready" ? "text-success" : "text-muted-foreground"}>{status}</span>
    </li>
  );
}

/** Chronos as a ruler of ticks; kairos as three moments that interrupt it. */
function Timeline() {
  const moments = [
    { at: 21, label: "approve a deploy" },
    { at: 57, label: "choose between two plans" },
    { at: 86, label: "confirm a deletion" },
  ];
  return (
    <figure className="mt-14 sm:mt-10">
      <div className="timeline-ruler relative h-10" aria-hidden>
        {moments.map((m, i) => (
          <span key={m.at} className="absolute bottom-0 h-10 w-0.5 bg-primary" style={{ left: `${m.at}%` }}>
            <span className="absolute -top-5 left-1.5 font-mono text-caption text-primary sm:hidden">{i + 1}</span>
          </span>
        ))}
        <span className="timeline-playhead absolute bottom-0 h-6 w-px bg-foreground" />
      </div>
      <figcaption className="relative mt-3 font-mono text-caption text-muted-foreground sm:h-6">
        <span className="sr-only">Continuous agent work, interrupted by three human decisions: </span>
        <ul className="flex flex-col gap-1 sm:block">
          {moments.map((m, i) => (
            <li key={m.at} className="text-foreground sm:absolute sm:-translate-x-1/2 sm:whitespace-nowrap" style={{ left: `${m.at}%` }}>
              <span className="mr-2 text-primary sm:hidden">{i + 1}</span>
              {m.label}
            </li>
          ))}
        </ul>
      </figcaption>
    </figure>
  );
}
