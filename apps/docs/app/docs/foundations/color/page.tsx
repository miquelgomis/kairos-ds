import {
  STEPS,
  checkContrast,
  createPalettes,
  darkTheme,
  lightTheme,
  paletteNames,
  resolveRef,
  semanticDescriptions,
  semanticGroups,
  toCss,
  toHex,
} from "@kairos-ds/tokens";
import type { Metadata } from "next";
import { Code, DataTable, Pager, PageHeader, Section } from "../../_components/prose";

export const metadata: Metadata = { title: "Colour", alternates: { canonical: "/docs/foundations/color" } };

const palettes = createPalettes();
const contrast = checkContrast(palettes);

const paletteRole: Record<(typeof paletteNames)[number], string> = {
  kairos: "The decision. Primary actions and the moment a person is needed.",
  chronos: "The agent. Activity, provenance, citations.",
  neutral: "Ink and bone. Text, surfaces, borders.",
  danger: "Destructive actions and errors.",
  success: "Completed and passing.",
  warning: "Attention without urgency.",
  info: "Neutral notices.",
};

export default function ColorPage() {
  const failing = contrast.filter((r) => !r.pass).length;
  return (
    <article>
      <PageHeader
        overline="Foundations"
        title="Colour"
        lead="Seven palettes generated in OKLCH from a hue and a chroma each, mapped to semantic roles for dark and light. Components only ever use the roles."
      />

      <Section id="budget" title="Colour as a budget">
        <p>
          Vermilion, the <strong>kairos</strong> palette, is reserved for the moment a person must act: the primary button,
          the focus ring, the edge of an Approval. Agent activity uses the desaturated steel of <strong>chronos</strong>.
          Everything else is warm neutral. If a screen has two vermilion things on it, one of them is wrong.
        </p>
      </Section>

      <Section id="palettes" title="Palettes">
        <p>
          Fourteen steps per palette, from 25 to 975. Lightness is fixed per step across palettes, so <Code>500</Code> has the
          same weight in every hue; chroma peaks in the middle and is fitted into sRGB, so what is tested is what is shown.
        </p>
        <div className="grid gap-6">
          {paletteNames.map((name) => (
            <figure key={name} className="grid gap-2">
              <figcaption className="flex items-baseline justify-between gap-4">
                <span className="font-mono text-overline uppercase text-foreground">{name}</span>
                <span className="text-body-sm">{paletteRole[name]}</span>
              </figcaption>
              <ol className="grid grid-cols-14 overflow-hidden rounded-md border border-border" aria-label={`${name} palette`}>
                {STEPS.map((step) => (
                  <li
                    key={step}
                    className="h-10"
                    style={{ background: toCss(palettes[name][step]) }}
                    title={`${name}-${step} ${toHex(palettes[name][step])}`}
                  >
                    <span className="sr-only">{`${name} ${step}: ${toHex(palettes[name][step])}`}</span>
                  </li>
                ))}
              </ol>
            </figure>
          ))}
          <ol aria-hidden="true" className="grid grid-cols-14 font-mono text-overline text-muted-foreground">
            {STEPS.map((s) => (
              <li key={s} className="text-center">{s}</li>
            ))}
          </ol>
        </div>
      </Section>

      <Section id="roles" title="Semantic roles">
        <p>
          The names are a superset of shadcn/ui&apos;s, so existing components keep working, plus roles for agents
          (<Code>ai</Code>) and for the decision moment (<Code>moment-*</Code>). Use them as Tailwind utilities:{" "}
          <Code>bg-primary</Code>, <Code>text-muted-foreground</Code>, <Code>border-ai-border</Code>.
        </p>
        {(["base", "action", "status", "moment", "ai", "control"] as const).map((group) => (
          <DataTable
            key={group}
            caption={`${group} roles`}
            widths={["13rem", "8.5rem", "8.5rem", "auto"]}
            head={["Role", "Dark", "Light", "Use"]}
            rows={semanticGroups[group].map((name) => [
              <span key="n" className="font-mono text-code">{name}</span>,
              <Swatch key="d" color={toCss(resolveRef(darkTheme[name], palettes))} label={darkTheme[name]} />,
              <Swatch key="l" color={toCss(resolveRef(lightTheme[name], palettes))} label={lightTheme[name]} />,
              semanticDescriptions[name],
            ])}
          />
        ))}
      </Section>

      <Section id="contrast" title="The contrast gate">
        <p>
          The build fails if any pairing drops below WCAG 2: 4.5:1 for text, 3:1 for controls, focus rings and borders that
          carry meaning. APCA is computed alongside as advisory. A property test sweeps every hue at three chroma levels, so a
          re-seeded brand colour cannot ship unreadable.
        </p>
        <p>
          Today: <strong>{contrast.length} pairs checked, {failing} failing.</strong> The full report is published as{" "}
          <a className="text-foreground underline underline-offset-4" href="/tokens/contrast-report.json">contrast-report.json</a>.
        </p>
        <DataTable
          caption="Contrast of key pairs"
          head={["Pair", "Theme", "WCAG", "Required", "APCA Lc"]}
          rows={contrast
            .filter((r) => ["foreground", "muted-foreground", "primary-foreground", "ai", "ring", "input"].includes(r.fg) && r.bg !== "card")
            .slice(0, 14)
            .map((r) => [
              <span key="p" className="font-mono text-code">{`${r.fg} / ${r.bg}`}</span>,
              r.theme,
              <span key="r" className="font-mono tabular-nums text-foreground">{r.ratio.toFixed(2)}</span>,
              <span key="q" className="font-mono tabular-nums">{r.required}</span>,
              <span key="a" className="font-mono tabular-nums">{Math.abs(r.apca).toFixed(0)}</span>,
            ])}
        />
      </Section>

      <Pager href="/docs/foundations/color" />
    </article>
  );
}

function Swatch({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-2">
      <span aria-hidden="true" className="size-4 shrink-0 rounded-xs border border-border" style={{ background: color }} />
      <span className="font-mono text-overline">{label}</span>
    </span>
  );
}
