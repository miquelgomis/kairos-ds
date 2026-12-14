import {
  createPalettes, intensity, motion, paletteNames, resolveMotion, semanticDescriptions, semanticGroups,
  STEPS, typeScale, type MotionName,
} from "@kairos-ds/tokens";
import type { ReactNode } from "react";
import { Controls } from "./controls";

const palettes = createPalettes();

export default function Home() {
  return (
    <main className="relative mx-auto max-w-6xl px-6 pb-24">
      <div className="bg-grid pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" aria-hidden />

      <header className="flex flex-wrap items-center justify-between gap-4 py-6">
        <span className="text-overline uppercase text-muted-foreground">Kairos / v0.1-alpha</span>
        <Controls />
      </header>

      <section className="animate-enter-content py-16" data-intensity="expressive">
        <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-ai-border bg-ai-muted px-3 py-1 text-caption text-foreground">
          <span className="relative flex size-2" aria-hidden>
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-ai" />
            <span className="relative inline-flex size-2 rounded-full bg-ai" />
          </span>
          Foundations preview: components are next
        </p>
        <h1 className="max-w-3xl text-display text-balance">
          The design system for{" "}
          <span className="animate-aurora bg-[linear-gradient(110deg,var(--primary),var(--ai),var(--primary))] bg-[length:200%_100%] bg-clip-text text-transparent">
            agent-native
          </span>{" "}
          products.
        </h1>
        <p className="mt-4 max-w-2xl text-body-lg text-muted-foreground">
          Readable by humans and agents. Motion that carries meaning. Accessible by construction. Built for Next.js.
        </p>
      </section>

      <Section title="Runtime switches" caption="Set on <html> or on any subtree. Try them in the header.">
        <div className="grid gap-3 md:grid-cols-3">
          {(Object.keys(intensity) as Array<keyof typeof intensity>).map((k) => (
            <div key={k} data-intensity={k} className="glass rounded-xl border border-border p-5 shadow-glow">
              <div className="text-overline uppercase text-muted-foreground">data-intensity="{k}"</div>
              <p className="mt-2 text-body-sm">{intensity[k].description}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Semantic colours" caption="A superset of shadcn/ui's names, so existing code and agents work unchanged. Components only use these.">
        <div className="space-y-8">
          {(Object.keys(semanticGroups) as Array<keyof typeof semanticGroups>).map((group) => (
            <div key={group}>
              <h3 className="mb-3 text-overline uppercase text-muted-foreground">{group}</h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {semanticGroups[group].map((name) => (
                  <div key={name} className="overflow-hidden rounded-lg border border-border bg-card">
                    <div className="h-12 border-b border-border" style={{ background: `var(--${name})` }} />
                    <div className="p-3">
                      <div className="font-mono text-caption">--{name}</div>
                      <div className="mt-1 text-caption font-normal text-muted-foreground">{semanticDescriptions[name]}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Primitive palettes" caption="OKLCH, gamut-fitted to sRGB, generated from one hue + chroma seed each. Exposed as --kairos-* only.">
        <div className="space-y-2">
          {paletteNames.map((name) => (
            <div key={name} className="grid grid-cols-[5rem_1fr] items-center gap-3">
              <span className="font-mono text-caption text-muted-foreground">{name}</span>
              <div className="grid grid-cols-14 overflow-hidden rounded-md">
                {STEPS.map((step) => (
                  <div key={step} title={`--kairos-${name}-${step}`} className="h-9" style={{ background: `var(--kairos-${name}-${step})` }} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Typography" caption="Semantic type scale: text-display, text-heading-1 … text-code.">
        <div className="divide-y divide-border rounded-xl border border-border">
          {Object.entries(typeScale).map(([name, t]) => (
            <div key={name} className="grid gap-2 p-4 md:grid-cols-[10rem_1fr] md:items-baseline">
              <span className="font-mono text-caption text-muted-foreground">text-{name}</span>
              <span className={`text-${name} ${t.family === "mono" ? "font-mono" : ""} ${name === "overline" ? "uppercase" : ""} truncate`}>
                Agents that feel trustworthy and alive
              </span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Motion" caption="Semantic motion tokens. Switch Motion to reduced or off: everything degrades gracefully.">
        <div className="grid gap-4 md:grid-cols-3">
          <Demo name="Thinking (loading)">
            <div className="flex items-center gap-3" role="status">
              <span className="flex gap-1" aria-hidden>
                {[0, 150, 300].map((d) => (
                  <span key={d} className="size-1.5 animate-dot rounded-full bg-ai" style={{ animationDelay: `${d}ms` }} />
                ))}
              </span>
              <span className="text-shimmer animate-shimmer text-body-sm font-medium">Reasoning about your request…</span>
            </div>
          </Demo>
          <Demo name="Streaming caret">
            <p className="font-mono text-code">
              Deploying to production
              <span className="ml-0.5 inline-block h-4 w-2 translate-y-0.5 animate-caret bg-ai" aria-hidden />
            </p>
          </Demo>
          <Demo name="Beam border (ambient)">
            <div data-intensity="expressive" className="relative overflow-hidden rounded-lg p-px">
              <div className="absolute inset-[-100%] animate-beam bg-[conic-gradient(from_0deg,transparent_70%,var(--primary),var(--ai),transparent)]" aria-hidden />
              <div className="relative rounded-[calc(var(--radius-lg)-1px)] bg-card px-4 py-3 text-body-sm">Awaiting your approval</div>
            </div>
          </Demo>
          <Demo name="Glow (intensity-aware)">
            <button type="button" className="rounded-lg bg-primary px-4 py-2 text-label text-primary-foreground shadow-glow transition-transform motion-press active:scale-[0.98]">
              Run agent
            </button>
          </Demo>
          <Demo name="Indeterminate progress">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Indexing repository">
              <div className="h-full w-1/3 animate-progress rounded-full bg-[linear-gradient(90deg,var(--primary),var(--ai))]" />
            </div>
          </Demo>
          <Demo name="Enter toast (bouncy spring)">
            <div className="animate-enter-toast rounded-lg border border-border bg-popover px-4 py-3 text-body-sm shadow-md">
              <span className="text-success">●</span> Tool call succeeded
            </div>
          </Demo>
        </div>

        <div className="mt-8 overflow-hidden rounded-xl border border-border">
          <table className="w-full text-left text-body-sm">
            <thead className="bg-card text-caption text-muted-foreground">
              <tr>
                <th className="px-4 py-2 font-medium">Token</th>
                <th className="px-4 py-2 font-medium">Duration</th>
                <th className="px-4 py-2 font-medium">Easing</th>
                <th className="px-4 py-2 font-medium">Use for</th>
              </tr>
            </thead>
            <tbody>
              {(Object.keys(motion) as MotionName[]).map((k) => {
                const r = resolveMotion(motion[k]);
                return (
                  <tr key={k} className="border-t border-border">
                    <td className="px-4 py-2 font-mono text-caption">motion-{k}</td>
                    <td className="px-4 py-2 font-mono text-caption">{r.duration}ms</td>
                    <td className="px-4 py-2 font-mono text-caption">{r.isSpring ? `spring-${r.easingSource}` : r.easingSource}</td>
                    <td className="px-4 py-2 text-muted-foreground">{motion[k].description}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>
    </main>
  );
}

function Section({ title, caption, children }: { title: string; caption: string; children: ReactNode }) {
  return (
    <section className="border-t border-border py-12">
      <h2 className="text-heading-2">{title}</h2>
      <p className="mt-1 mb-6 text-body text-muted-foreground">{caption}</p>
      {children}
    </section>
  );
}

function Demo({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="flex min-h-36 flex-col justify-between gap-4 rounded-xl border border-border bg-card p-5">
      <span className="text-overline uppercase text-muted-foreground">{name}</span>
      {children}
    </div>
  );
}
