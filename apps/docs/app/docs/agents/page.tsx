import type { Metadata } from "next";
import Link from "next/link";
import { components, SITE } from "../../../lib/docs";
import { CodeBlock } from "../_components/preview";
import { Code, DataTable, Pager, PageHeader, Section } from "../_components/prose";

export const metadata: Metadata = { title: "For agents", alternates: { canonical: "/docs/agents" } };

const agentsMd = `## UI: Kairos design system

- Components come from @kairos-ds/ui. Reference: ${SITE}/llms.txt
- Use semantic tokens only (bg-primary, text-muted-foreground, border-border). Never palette primitives or raw colours.
- One primary button per view. Primary colour means "a person must decide".
- Any irreversible agent action (write, delete, send, deploy, spend) goes through <Approval>.
- Never move focus programmatically to announce agent activity; use the components' built-in announcements.
- Show tool activity with <ToolCall>, plans with <StepList>, reasoning with <Thinking>.
- Before using a component, read its Markdown: ${SITE}/docs/components/<name>.md`;

export default function ForAgents() {
  const example = components.find((c) => c.slug === "approval")!;
  return (
    <article>
      <PageHeader
        overline="Start"
        title="For agents"
        lead="Coding agents write most new UI now. Kairos documents itself for them in formats they read well, from the same source as these pages, so the two never drift."
      />

      <Section id="formats" title="What is published">
        <DataTable
          caption="Machine-readable resources"
          head={["Resource", "What it is"]}
          rows={[
            [<Link key="l" className="underline underline-offset-4" href="/llms.txt">/llms.txt</Link>, "Index of every page and component, with a one-line summary and the rules for generated UI."],
            [<Link key="l" className="underline underline-offset-4" href="/llms-full.txt">/llms-full.txt</Link>, "The complete component reference in one Markdown file."],
            [<Code key="c">/docs/components/&lt;name&gt;.md</Code>, "Each component page as Markdown: when to use it, anatomy, props, keyboard, tokens."],
            [<Link key="l" className="underline underline-offset-4" href="/kairos.manifest.json">/kairos.manifest.json</Link>, "Structured metadata for every component: parts, variants, states, tokens, accessibility."],
            [<Link key="l" className="underline underline-offset-4" href="/r/index.json">/r/index.json</Link>, "A shadcn-compatible registry. Each item carries its source, dependencies and helpers."],
            [<Link key="l" className="underline underline-offset-4" href="/docs/foundations/tokens">Design tokens</Link>, "DTCG 2025.10 JSON with CSS variable names, Tailwind utilities and Figma scopes."],
          ]}
        />
      </Section>

      <Section id="agents-md" title="Tell your agent">
        <p>
          Paste this into your repository&apos;s <Code>AGENTS.md</Code> or <Code>CLAUDE.md</Code>. It is short on purpose:
          the details live at the links, where they stay current.
        </p>
        <CodeBlock code={agentsMd} label="Copy instructions" />
      </Section>

      <Section id="manifest" title="The manifest">
        <p>
          Every component ships a <Code>meta</Code> file next to its source. The build compiles them into the manifest, the
          registry, these pages and their Markdown. This is the entry for {example.name}, abridged:
        </p>
        <CodeBlock
          label="Copy JSON"
          code={JSON.stringify(
            {
              name: example.name,
              slug: example.slug,
              kind: example.kind,
              summary: example.summary,
              avoid: example.avoid.slice(0, 2),
              parts: example.parts.slice(0, 3),
              variants: example.variants,
              tokens: example.tokens.slice(0, 4),
              accessibility: { notes: example.accessibility.notes.slice(0, 1) },
            },
            null,
            2,
          )}
        />
      </Section>

      <Section id="operating" title="Agents operating your UI">
        <p>
          Browser agents read the accessibility tree, not pixels. Kairos components give every control a name that includes
          its state (<Code>read_file src/auth.ts, Done</Code>), put status in text rather than colour alone, and mark the
          step in progress with <Code>aria-current</Code>. What helps a screen-reader user helps an agent, and the reverse.
        </p>
      </Section>

      <Pager href="/docs/agents" />
    </article>
  );
}
