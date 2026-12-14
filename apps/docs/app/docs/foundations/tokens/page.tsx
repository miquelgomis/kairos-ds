import type { Metadata } from "next";
import { CodeBlock } from "../../_components/preview";
import { Code, DataTable, Pager, PageHeader, Section } from "../../_components/prose";

export const metadata: Metadata = { title: "Tokens", alternates: { canonical: "/docs/foundations/tokens" } };

const files = [
  ["primitives.tokens.json", "Palettes, radii, durations, springs, type: the raw values."],
  ["theme-dark.tokens.json", "Semantic roles for dark, as aliases into the primitives."],
  ["theme-light.tokens.json", "Semantic roles for light."],
  ["resolver.json", "How the sets combine into themes (DTCG resolver)."],
  ["theme.css", "The compiled Tailwind v4 theme, variables and utilities."],
  ["contrast-report.json", "Every checked pair with WCAG and APCA values."],
];

const example = `"primary": {
  "$type": "color",
  "$value": "{color.kairos.500}",
  "$description": "The decision. Primary actions and the moment a person is needed.",
  "$extensions": {
    "ui.kairos": {
      "cssVar": "--primary",
      "tailwind": ["bg-primary", "text-primary", "border-primary"],
      "figma": { "type": "COLOR", "scopes": ["FRAME_FILL", "SHAPE_FILL", "STROKE_COLOR"], "codeSyntax": { "WEB": "var(--primary)" } }
    }
  }
}`;

export default function TokensPage() {
  return (
    <article>
      <PageHeader
        overline="Foundations"
        title="Tokens"
        lead="Code is the source of truth. Tokens are generated from TypeScript into CSS for the app and into DTCG JSON for every other tool, including Figma."
      />

      <Section id="pipeline" title="One source, three outputs">
        <p>
          <Code>@kairos-ds/tokens</Code> defines seeds and rules in TypeScript. The build generates palettes, checks contrast,
          compiles springs, then writes the Tailwind theme, the DTCG files and a contrast report. Change a seed and all three
          move together.
        </p>
      </Section>

      <Section id="files" title="Files">
        <DataTable
          caption="Token files"
          head={["File", "Contents"]}
          rows={files.map(([name, what]) => [
            <a key="a" className="font-mono text-code underline underline-offset-4" href={`/tokens/${name}`}>{name}</a>,
            what,
          ])}
        />
      </Section>

      <Section id="figma" title="Ready for Figma">
        <p>
          There is no Figma file to keep in sync. Each token carries what a Figma generator needs: variable type, scopes and
          code syntax, under <Code>$extensions[&quot;ui.kairos&quot;]</Code>. Components carry their variants, parts and token
          bindings in the <a className="text-foreground underline underline-offset-4" href="/docs/agents">manifest</a>. A library
          can be generated from these whenever it is needed.
        </p>
        <CodeBlock code={example} label="Copy JSON" />
      </Section>

      <Section id="custom" title="Your own theme">
        <p>Re-seed the palettes and the gate re-checks every pair. A seed that fails contrast fails the build.</p>
        <CodeBlock
          code={`import { createThemeCss } from "@kairos-ds/tokens";

const css = createThemeCss({
  seed: { kairos: { hue: 250, chroma: 0.18 } },
  radius: 0.5,
  strict: true, // throw if any pair drops below WCAG
});`}
        />
      </Section>

      <Pager href="/docs/foundations/tokens" />
    </article>
  );
}
