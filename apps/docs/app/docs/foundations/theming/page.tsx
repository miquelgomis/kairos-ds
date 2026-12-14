import { createRadius, density, intensity, themePresets } from "@kairos-ds/tokens";
import type { Metadata } from "next";
import { metadataFor } from "../../../../lib/seo";
import { CodeBlock } from "../../_components/preview";
import { Code, DataTable, Pager, PageHeader, Section } from "../../_components/prose";
import { ThemeLab } from "./theme-lab";

export const metadata: Metadata = metadataFor("/docs/foundations/theming");

export default function ThemingPage() {
  const radius = createRadius();
  return (
    <article>
      <PageHeader
        overline="Foundations"
        title="Theming"
        lead="Kairos is built to wear your brand: a shop, a SaaS dashboard, a marketing site or an agent console. Four dials re-theme every component, and the contrast gate checks your choice before it ships."
      />

      <Section id="lab" title="Try it">
        <p>
          The preview below is a themed subtree of this page. Every control is a real Kairos component reading semantic
          tokens; nothing is restyled by hand.
        </p>
        <ThemeLab />
      </Section>

      <Section id="dials" title="The four dials">
        <DataTable
          caption="Theming dials"
          widths={["8rem", "13rem", "auto"]}
          head={["Dial", "Where", "What it changes"]}
          rows={[
            ["Accent", <Code key="a">seed.kairos</Code>, "The brand colour, pink by default: primary actions, selection, focus ring, the decision moment and the highlight mark. It is for what a person does, so it stays meaningful."],
            ["Neutrals", <Code key="n">seed.neutral</Code>, "Hue and chroma of canvas, surfaces, borders and text. Pine by default (a green-tinted neutral); swap for slate, paper or pure grey."],
            ["Radius", <Code key="r">radius</Code>, `One base in rem; the scale derives from it (today: ${Object.entries(radius).map(([k, v]) => `${k} ${v}`).join(", ")}).`],
            ["Density", <Code key="d">data-density</Code>, `Scales the spacing unit on any subtree: ${Object.entries(density).map(([k, v]) => `${k} ${v}rem`).join(", ")}.`],
          ]}
        />
        <p>
          A fifth setting, <Code>data-intensity</Code>, decides how much the interface moves, not what it looks like
          at rest: <strong>calm</strong> ({intensity.calm.description.toLowerCase()}), <strong>subtle</strong> (the default) and{" "}
          <strong>expressive</strong>.
        </p>
      </Section>

      <Section id="code" title="In code">
        <p>
          Generate the override block with <Code>createThemeOverrides</Code> and paste it after the theme import. Only the
          palettes you change are emitted; semantic tokens are aliases, so every component follows. Pass a{" "}
          <Code>selector</Code> to theme one part of an app (a white-label tenant, a marketing section).
        </p>
        <CodeBlock
          code={`import { createThemeOverrides, isAccessibleSeed } from "@kairos-ds/tokens";

const seed = { kairos: { hue: 258, chroma: 0.19 }, neutral: { hue: 255, chroma: 0.012 } };

isAccessibleSeed(seed); // true: every promised pair passes WCAG AA in dark and light
const css = createThemeOverrides({ seed, radius: 0.5 }); // throws ContrastError if not`}
        />
        <p>
          For a whole new theme file instead of overrides, <Code>createThemeCss({"{ seed, radius }"})</Code> regenerates{" "}
          <Code>theme.css</Code> end to end.
        </p>
      </Section>

      <Section id="presets" title="Presets">
        <DataTable
          caption="Theme presets"
          widths={["7rem", "auto"]}
          head={["Preset", "For"]}
          rows={Object.entries(themePresets).map(([name, p]) => [<span key={name} className="font-mono text-code">{name}</span>, p.description])}
        />
        <p>
          The default is <strong>kairos</strong>, Pine &amp; Pink: it is what <Code>theme.css</Code> ships, so choosing it
          emits nothing. The others re-seed the accent and the neutrals; the brand marks (<Code>highlight</Code>,{" "}
          <Code>sun</Code>, <Code>ink</Code>) follow automatically.{" "}
          <code className="font-mono text-code">npx kairos-ds theme --preset cobalt</code> writes the override for you.
        </p>
        <p>
          Presets are starting points, verified by the same test that checks 36 brand hues at three chromas each on every
          build. Your own seed gets the same guarantee.
        </p>
      </Section>

      <Pager href="/docs/foundations/theming" />
    </article>
  );
}
