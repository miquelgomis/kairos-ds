import { checkContrast, createPalettes, createThemeOverrides, defaultColorSeed, semanticNames, themePresets, toHex, type ThemePresetName } from "@kairos-ds/tokens";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { CopyButton } from "./_components/copy-button";
import { DisplaySettings } from "./_components/display-settings";
import { InvertStyles } from "./_components/invert-styles";
import { componentFamilies, components, componentsIn, REPO, SITE } from "../lib/docs";
import { SiteHeader } from "./_components/site-header";
import { familyOf, familyTile, KMark, Shape, type Family } from "./_components/parts";
import { Repaint, type Paint } from "./_components/repaint";
import { Workbench } from "./_components/workbench";

const contrast = checkContrast(createPalettes());

/** Every theme preset, run through the real override generator, for the live repaint demo. */
const paints: Paint[] = (Object.keys(themePresets) as ThemePresetName[]).map((name) => {
  const preset = themePresets[name];
  const radius = "radius" in preset ? preset.radius : undefined;
  const seed = { ...defaultColorSeed, ...preset.seed };
  const p = createPalettes(seed);
  return {
    name,
    description: preset.description,
    swatch: { accent: toHex(p.kairos[400]), ink: toHex(p.neutral[900]) },
    scoped: createThemeOverrides({ seed: preset.seed, radius, selector: `.paint-${name}` }),
    root: createThemeOverrides({ seed: preset.seed, radius }),
  };
});
const INSTALL = "npx kairos-ds init";
const PROMPT = `Set up the Kairos design system in this project (${SITE}).

1. Run \`${INSTALL}\` and accept its defaults.
2. Read ${SITE}/llms.txt to learn what exists. Before using a component, read its Markdown page, e.g. ${SITE}/docs/components/button.md.
3. Add components as source with \`npx kairos-ds add <name>\` (for example: npx kairos-ds add button card dialog).
4. Style only with Kairos semantic tokens (bg-background, text-muted-foreground, border-border, bg-primary). No raw colours.
5. Keep one primary action per view, and keep every component keyboard accessible.`;


const familyCopy: Record<Family, { title: string; blurb: string }> = {
  core: { title: "Core", blurb: "Buttons, inputs, overlays, tables, layout: the parts every interface needs." },
  agent: { title: "Agent", blurb: "Messages, tool calls, approvals and plans, for products where an AI does part of the work." },
  kits: { title: "Kits", blurb: "Product cards, carts, checkout, pricing tables and page sections for shops and landing pages." },
};

export default function Home() {
  const families = componentFamilies.map((f) => {
    const groups = f.groups.map((g) => ({ group: g, items: componentsIn(g) })).filter((g) => g.items.length > 0);
    return { ...f, kind: familyOf[f.title] ?? "core", groups, total: groups.reduce((n, g) => n + g.items.length, 0) };
  });

  return (
    <div className="overflow-x-clip">
      <InvertStyles />
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-max focus:rounded-full focus:bg-highlight focus:px-4 focus:py-2 focus:text-highlight-foreground">
        Skip to content
      </a>
      <div className="sticky top-0 z-header mx-auto max-w-[84rem] px-5 sm:px-8">
        <SiteHeader />
      </div>

      <main id="main">
        {/* ── 1 · What it is and how to get it ── */}
        <section aria-labelledby="hero-title" className="mx-auto grid max-w-[84rem] grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-12 px-5 pt-6 pb-20 sm:px-8 sm:pt-16 lg:grid-cols-12 lg:pt-20">
          <div className="lg:col-span-7">
            <div className="k-wiggle mb-5 inline-block sm:mb-8" aria-hidden="true">
              <KMark animate className="size-14 sm:size-24" />
            </div>
            <h1 id="hero-title" className="font-display font-bold leading-[0.92] tracking-[-0.045em] text-[clamp(2.9rem,5.6vw,5rem)] text-balance">
              Design system parts for React, Next.js and Tailwind.
            </h1>
            <p className="k-rise mt-7 max-w-[50ch] text-[1.2rem] leading-relaxed text-pretty text-muted-foreground sm:text-[1.3rem]" style={{ "--k-delay": "200ms" } as CSSProperties}>
              <strong className="font-semibold text-foreground">{components.length} accessible components</strong>, design
              tokens and docs. Snap them into a shop, a SaaS dashboard, a landing page or a support bot, then paint them in
              your own colours.
            </p>
            <ul className="mt-8 flex flex-wrap gap-2 text-body-sm" aria-label="Built with">
              {["Open source, MIT", "React 19", "Next.js", "Tailwind CSS v4", "Radix primitives"].map((t) => (
                <li key={t} className="rounded-full border border-border px-3 py-1">{t}</li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5 lg:pt-6">
            <InstallSlab />
          </div>
        </section>

        {/* ── Legend: the three families, as shapes ── */}
        <nav aria-label="Component families" className="mx-auto max-w-[84rem] px-5 sm:px-8">
          <ul className="grid gap-3 sm:grid-cols-3">
            {families.map((f, i) => (
              <li key={f.title}>
                <a
                  href={`#family-${f.kind}`}
                  className={`pressable group relative flex h-full items-end justify-between gap-4 overflow-hidden rounded-3xl p-5 text-highlight-foreground focus-ring sm:min-h-40 ${familyTile[f.kind]}`}
                >
                  <span className="relative grid">
                    <span className="font-display text-[3.25rem] leading-[0.9] font-bold tracking-[-0.05em] tabular-nums">{f.total}</span>
                    <span className="mt-1 text-body font-semibold">{familyCopy[f.kind].title.toLowerCase()} components</span>
                  </span>
                  <Shape
                    kind={f.kind}
                    className="size-16 shrink-0 transition-transform duration-500 ease-[var(--ease-spring-bouncy)] group-hover:rotate-[-18deg] group-hover:scale-110 sm:size-20"
                    color={i === 0 ? "var(--highlight)" : "var(--highlight-foreground)"}
                  />
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {/* ── 2 · Live: real components, inverted panel ── */}
        <section id="live" aria-labelledby="live-title" className="mx-auto mt-24 max-w-[90rem] scroll-mt-6 px-3 sm:px-5">
          <div className="theme-invert rounded-[2rem] px-5 py-12 sm:rounded-[2.5rem] sm:px-10 sm:py-16">
            <SectionHead id="live-title" shape="agent" title="Not screenshots. Click them.">
              Four screens assembled only from Kairos parts. This panel always shows the other theme, so you see light and
              dark at once.
            </SectionHead>
            <div className="mt-10">
              <Workbench />
            </div>
            <p className="mt-10 flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-border pt-8 text-body text-pretty">
              <span className="max-w-[60ch]">
                Want whole products instead of panels? Four demos built the same way: a support agent, a back office, a shop
                and a magazine.
              </span>
              <Link href="/demo" className="pressable inline-flex h-11 items-center rounded-full bg-foreground px-5 text-label text-background focus-ring">
                Open the demos
              </Link>
            </p>
          </div>
        </section>

        {/* ── 3 · Repaint ── */}
        <section id="theming" aria-labelledby="theming-title" className="mx-auto mt-28 max-w-[84rem] scroll-mt-6 px-5 sm:px-8">
          <SectionHead id="theming-title" shape="quarter" title="Same parts, your paint.">
            Every component reads {semanticNames.length} semantic colour tokens and one radius scale. Pick a preset: the
            panel on the right is real Kairos components, repainted by the same CSS the CLI writes into your app.
          </SectionHead>
          <div className="mt-10">
            <Repaint paints={paints} />
          </div>
          <p className="mt-6 max-w-[62ch] text-body-sm text-muted-foreground">
            Kairos checks {contrast.length} colour pairs against WCAG 2.2 AA on every build, in both themes, and{" "}
            <Link className="link-fill" href="/docs/foundations/theming">the theming guide</Link> shows how to generate a full
            palette from one seed colour.
          </p>
        </section>

        {/* ── 4 · The whole box ── */}
        <section id="box" aria-labelledby="box-title" className="mx-auto mt-28 max-w-[84rem] scroll-mt-6 px-5 sm:px-8">
          <SectionHead id="box-title" shape="core" title={`Everything in the box: ${components.length} parts.`}>
            Each one has a docs page, a Markdown twin your coding agent can read, and a registry entry for the CLI.
          </SectionHead>
          <div className="mt-12 grid gap-16">
            {families.map((f, i) => (
              <section key={f.title} id={`family-${f.kind}`} aria-labelledby={`family-${f.kind}-title`} className="scroll-mt-6">
                <div className="flex flex-wrap items-end gap-x-5 gap-y-2 border-b-2 border-foreground pb-4">
                  <span className={`grid size-12 place-items-center rounded-2xl ${familyTile[f.kind]}`}>
                    <Shape kind={f.kind} className="size-6" color={i === 0 ? "var(--highlight)" : "var(--highlight-foreground)"} />
                  </span>
                  <h3 id={`family-${f.kind}-title`} className="font-display text-[2.25rem] leading-none font-bold tracking-[-0.04em]">
                    {familyCopy[f.kind].title} <span className="text-muted-foreground tabular-nums">{f.total}</span>
                  </h3>
                  <p className="max-w-[48ch] text-body-sm text-muted-foreground sm:ml-auto sm:text-right">{familyCopy[f.kind].blurb}</p>
                </div>
                <ul>
                  {f.groups.map((g) => (
                    <li key={g.group} className="grid gap-x-8 gap-y-2 border-b border-border py-4 md:grid-cols-[12rem_1fr]">
                      <span className="flex items-baseline gap-2 text-label">
                        {g.group}
                        <span className="font-mono text-caption text-muted-foreground tabular-nums">{g.items.length}</span>
                      </span>
                      <span className="flex flex-wrap gap-1.5">
                        {g.items.map((c) => (
                          <Link
                            key={c.slug}
                            href={`/docs/components/${c.slug}`}
                            title={c.summary}
                            className="rounded-full border border-border px-2.5 py-0.5 text-body-sm transition-colors hover:border-highlight hover:bg-highlight hover:text-highlight-foreground focus-ring"
                          >
                            {c.name}
                          </Link>
                        ))}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </section>

        {/* ── 5 · For agents ── */}
        <section id="agents" aria-labelledby="agents-title" className="mx-auto mt-28 max-w-[84rem] scroll-mt-6 px-5 sm:px-8">
          <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <SectionHead id="agents-title" shape="kits" title="Your coding agent reads the same docs you do.">
                Every page has a plain-text twin, generated from the same component metadata, so Claude Code or Cursor
                writes your UI with the real props instead of guessing them.
              </SectionHead>
            </div>
            <ul className="grid content-start gap-2 lg:col-span-7">
              <Endpoint path="/llms.txt" note="Index of every page" />
              <Endpoint path="/llms-full.txt" note="All the docs in one file" />
              <Endpoint path="/docs/components/approval.md" note="Any component page, as Markdown" />
              <Endpoint path="/kairos.manifest.json" note="Props, parts, states, tokens and keyboard map of every component" />
              <Endpoint path="/r/shadcn/button.json" note="shadcn-compatible registry item" />
            </ul>
          </div>
        </section>
      </main>

      {/* An aside, not a <footer>: the site footer below (root layout) is the page's one contentinfo landmark. */}
      <aside aria-label="Project and display settings" className="mx-auto mt-32 max-w-[84rem] px-5 pb-12 sm:px-8">
        <div className="grid gap-10 rounded-[2rem] bg-ink p-8 text-ink-foreground sm:p-12 md:grid-cols-[1fr_auto]">
          <div className="grid content-start gap-4">
            <span className="inline-flex items-center gap-2">
              <KMark className="size-9" bar="var(--ink-foreground)" />
              <span className="font-display text-[1.6rem] font-bold tracking-[-0.045em]">kairos</span>
            </span>
            <p className="max-w-[44ch] text-body-sm opacity-85">
              Pre-release, v0.4. MIT licensed. Built with Next.js, Tailwind CSS and Radix primitives.{" "}
              <a className="link-fill" href={REPO}>Source on GitHub</a>.
            </p>
          </div>
          <div data-theme="dark" className="bg-transparent">
            <DisplaySettings compact />
          </div>
        </div>
      </aside>
    </div>
  );
}

function InstallSlab() {
  return (
    <div className="relative overflow-hidden rounded-[1.75rem] bg-highlight p-5 text-highlight-foreground sm:p-7">
      {/* Decorative parts in the corner. */}
      <svg viewBox="0 0 100 100" className="pointer-events-none absolute top-0 right-0 size-24 sm:size-28" aria-hidden="true">
        <path d="M100 0 V100 A100 100 0 0 1 0 0 Z" fill="var(--sun)" />
        <circle cx="74" cy="26" r="9" fill="var(--highlight-foreground)" />
      </svg>
      <h2 className="relative max-w-[16ch] font-display text-[1.9rem] leading-[1.02] font-bold tracking-[-0.04em]">
        Start with one line.
      </h2>
      <p className="relative mt-2 max-w-[38ch] text-body-sm font-medium">In an existing Next.js app with Tailwind v4:</p>
      <div className="relative mt-4 flex items-center justify-between gap-3 rounded-2xl bg-highlight-foreground py-2 pr-2 pl-4 text-highlight">
        <code className="min-w-0 truncate font-mono text-[0.95rem]">
          <span className="select-none">$ </span>
          {INSTALL}
        </code>
        <CopyButton value={INSTALL} label="Copy the install command" />
      </div>

      <div className="relative mt-7 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <p className="text-body-sm font-semibold">Or hand this prompt to Claude Code, Cursor or Copilot:</p>
        <CopyButton value={PROMPT} label="Copy prompt for your coding agent" className="bg-highlight-foreground text-highlight hover:bg-highlight-foreground/85">
          Copy prompt
        </CopyButton>
      </div>
      <div className="relative mt-3 rounded-2xl bg-[color-mix(in_oklch,var(--highlight-foreground)_5%,white)] text-highlight-foreground">
        <pre tabIndex={0} aria-label="Prompt for your coding agent" className="max-h-60 overflow-auto rounded-2xl p-4 font-mono text-[0.74rem] leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">{PROMPT}</pre>
      </div>
    </div>
  );
}

function SectionHead({ id, shape, title, children }: { id: string; shape: Family | "quarter"; title: string; children: ReactNode }) {
  return (
    <div className="grid max-w-[44rem] gap-4">
      <Shape kind={shape} className="size-11" color="var(--highlight)" />
      <h2 id={id} className="font-display font-bold leading-[0.92] tracking-[-0.045em] text-[clamp(2.2rem,4.6vw,3.6rem)] text-balance">
        {title}
      </h2>
      <p className="max-w-[58ch] text-body-lg text-pretty text-muted-foreground">{children}</p>
    </div>
  );
}

function Endpoint({ path, note }: { path: string; note: string }) {
  return (
    <li>
      <a
        href={path}
        className="group grid gap-x-6 gap-y-1 rounded-2xl border border-border px-5 py-4 transition-colors hover:border-foreground sm:grid-cols-[17rem_1fr] sm:items-baseline"
      >
        <span className="font-mono text-code font-medium">
          <span className="bg-[linear-gradient(var(--highlight),var(--highlight))] bg-[length:0%_100%] bg-no-repeat transition-[background-size] motion-hover group-hover:bg-[length:100%_100%] group-hover:text-highlight-foreground">{path}</span>
        </span>
        <span className="text-body-sm text-muted-foreground">{note}</span>
      </a>
    </li>
  );
}
