import type { Metadata } from "next";
import { metadataFor } from "../../../lib/seo";
import Link from "next/link";
import { cliAliases } from "../../../lib/cli";
import { components, SITE } from "../../../lib/docs";
import { llmsAreas } from "../../../lib/llms";
import { CodeBlock } from "../_components/preview";
import { Code, DataTable, Pager, PageHeader, Section } from "../_components/prose";

export const metadata: Metadata = metadataFor("/docs/agents");

const mcpSetup = `# Claude Code
claude mcp add kairos -- npx -y kairos-ds mcp

# Cursor, Windsurf, VS Code and other clients: add to their MCP config
{
  "mcpServers": {
    "kairos": { "command": "npx", "args": ["-y", "kairos-ds", "mcp"] }
  }
}`;

/**
 * The AGENTS.md snippet, in one source: only the line on where components come from differs
 * between a project on the npm package and one whose components were copied with the CLI.
 */
const agentsMd = (install: "package" | "cli") =>
  [
    "## UI: Kairos design system",
    "",
    install === "package"
      ? `- Components come from @kairos-ds/ui (npm package). Reference: ${SITE}/llms.txt`
      : `- Components are copies of Kairos's source made with the CLI (kairos.json lists the aliases). Import them from ${cliAliases.components}/<name> and helpers from ${cliAliases.lib}/kairos/<name>, never from @kairos-ds/ui, which this project doesn't install. Add a missing one with npx kairos-ds add <name>. Reference: ${SITE}/llms.txt`,
    "- If the kairos MCP server is connected, use it: search_components and get_component before writing UI, validate_code after.",
    "- Use semantic tokens only (bg-primary, text-muted-foreground, border-border). Never palette primitives or raw colours.",
    "- One primary button per view. Primary colour means \"a person must decide\".",
    "- Any irreversible agent action (write, delete, send, deploy, spend) goes through <Approval>.",
    "- Never move focus programmatically to announce agent activity; use the components' built-in announcements.",
    "- Show tool activity with <ToolCall>, plans with <StepList>, reasoning with <Thinking>.",
    `- Before using a component, read its Markdown: ${SITE}/docs/components/<name>.md${install === "cli" ? " (its \"Import, CLI\" line is the one for this project)" : ""}`,
  ].join("\n");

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
            [<Link key="l" className="link-fill text-foreground" href="/llms.txt">/llms.txt</Link>, "Index of every page and component, with a one-line summary and the rules for generated UI."],
            [<Code key="c">/llms/&lt;area&gt;.txt</Code>, `The component reference for one area, such as ${llmsAreas.find((a) => a.slug === "inputs")?.title ?? "Inputs"}: ${llmsAreas.length} files, so an agent loads only what it works on.`],
            [<Link key="l" className="link-fill text-foreground" href="/llms-full.txt">/llms-full.txt</Link>, "The complete component reference in one Markdown file, about 1 MB. Prefer the area files when context is tight."],
            [<Code key="c">/docs/components/&lt;name&gt;.md</Code>, "Each component page as Markdown: when to use it, anatomy, props, keyboard, tokens."],
            [<Link key="l" className="link-fill text-foreground" href="/kairos.manifest.json">/kairos.manifest.json</Link>, "Structured metadata for every component: parts, variants, states, tokens, accessibility."],
            [<Link key="l" className="link-fill text-foreground" href="/r/index.json">/r/index.json</Link>, "The registry kairos-ds add reads. Each item carries its source, dependencies and helpers; the shadcn CLI uses the copy at /r/shadcn/<item>.json."],
            [<Link key="l" className="link-fill text-foreground" href="/docs/foundations/tokens">Design tokens</Link>, "DTCG 2025.10 JSON with CSS variable names, Tailwind utilities and Figma scopes."],
          ]}
        />
      </Section>

      <Section id="mcp" title="MCP server">
        <p>
          The CLI includes a Model Context Protocol server. Connect it and your coding agent can look Kairos up instead of
          guessing: find the component for a need, read its props and an example, get the tokens, and check the code it
          wrote. It runs on your machine, reads the manifest of the <Code>@kairos-ds/ui</Code> version your project has
          installed (or the latest from this site when there is none), and calls no model and no server of ours. In a
          project set up with the CLI (a <Code>kairos.json</Code> at or above where it runs) it answers with imports of your
          own copies and checks them. Started at a monorepo root, it looks for <Code>kairos.json</Code> a few levels down and
          gives both import styles; <Code>kairos-ds mcp --cwd apps/web</Code> points it at one app.
        </p>
        <CodeBlock code={mcpSetup} label="Copy setup" />
        <DataTable
          caption="MCP tools"
          head={["Tool", "What it does"]}
          rows={[
            [<Code key="c">search_components</Code>, "Finds components for a need in plain words: \u201csearchable select\u201d, \u201capprove an agent action\u201d."],
            [<Code key="c">get_component</Code>, "One component in full: import line, when to use it and when not, example, parts, props, keyboard, tokens."],
            [<Code key="c">list_components</Code>, "Every group with its components, or one group with summaries."],
            [<Code key="c">get_tokens</Code>, "Semantic colours with what each is for, the type scale, radius, shadows and motion."],
            [<Code key="c">validate_code</Code>, "Checks a file: imports from the wrong entry, names Kairos doesn\u2019t export, raw colours, fill-only tokens as text, uppercase labels, two primary buttons, icon buttons with no name."],
          ]}
        />
        <p>
          <Code>validate_code</Code> applies fixed rules to the source text. It catches what a type checker can&apos;t, such as a
          palette colour or a second primary button, and it doesn&apos;t replace the type checker or a look in the browser.
        </p>
      </Section>

      <Section id="agents-md" title="Tell your agent">
        <p>
          Paste this into your repository&apos;s <Code>AGENTS.md</Code> or <Code>CLAUDE.md</Code>. It is short on purpose:
          the details live at the links, where they stay current.
        </p>
        <p>
          <strong className="font-medium text-foreground">npm package</strong>: the project installs <Code>@kairos-ds/ui</Code>.
        </p>
        <CodeBlock code={agentsMd("package")} label="Copy instructions" />
        <p>
          <strong className="font-medium text-foreground">CLI</strong>: the project has a <Code>kairos.json</Code> and owns
          copies of the components.
        </p>
        <CodeBlock code={agentsMd("cli")} label="Copy instructions" />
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
