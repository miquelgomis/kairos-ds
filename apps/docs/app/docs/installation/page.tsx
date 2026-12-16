import type { Metadata } from "next";
import { cliAliases, cliCode } from "../../../lib/cli";
import { entryPeers } from "../../../lib/docs";
import { metadataFor } from "../../../lib/seo";
import { CodeBlock } from "../_components/preview";
import { Code, Pager, PageHeader, Section } from "../_components/prose";

export const metadata: Metadata = metadataFor("/docs/installation");

const entryUse: Record<string, string> = {
  "@kairos-ds/ui/charts": "Bar, line, area, radar, scatter and combo charts, ChartContainer, ReviewsStats, StatusResponseTime.",
  "@kairos-ds/ui/editor": "RichTextEditor and its toolbar, menus, link editor, image and embed blocks, outline, CommentComposerLite.",
  "@kairos-ds/ui/code": "CodeBlock, Markdown, MarkdownEditor.",
  "@kairos-ds/ui/dnd": "Sortable lists, grids and trees, Kanban, TransferList, RepeaterField, ImageUpload, PhotoManager, ReviewComposer, HumanCallComposer.",
};

const css = `@import "tailwindcss";
@import "@kairos-ds/ui/styles.css";`;

const layout = `import { DM_Mono, Funnel_Display, Funnel_Sans } from "next/font/google";
import { Toaster, TooltipProvider } from "@kairos-ds/ui";
import "./globals.css";

const display = Funnel_Display({ subsets: ["latin"], variable: "--font-kairos-display" });
const sans = Funnel_Sans({ subsets: ["latin"], variable: "--font-kairos-sans" });
const mono = DM_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-kairos-mono" });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="dark"
      data-intensity="subtle"
      className={\`\${display.variable} \${sans.variable} \${mono.variable}\`}
    >
      <body className="bg-background text-foreground font-sans antialiased">
        <TooltipProvider>{children}</TooltipProvider>
        <Toaster />
      </body>
    </html>
  );
}`;

// The CLI variant is the CLI's own rewrite of the package one, so the two can't drift.
const cliLayout = cliCode(layout);

export default function Installation() {
  return (
    <article>
      <PageHeader
        overline="Start"
        title="Installation"
        lead="Kairos needs Next.js with the App Router, React 19 and Tailwind CSS v4. Use it as a package, or copy components into your app with the CLI and own the source."
      />

      <Section id="cli" title="With the CLI">
        <p>
          <Code>init</Code> checks your setup, adds the styles and writes <Code>kairos.json</Code>. <Code>add</Code> copies
          components and the helpers they need into your project, with imports rewritten to your aliases.
        </p>
        <p>
          It stops, without writing anything, if the app lacks Tailwind CSS v4, a global CSS that imports it, or an import
          alias in <Code>tsconfig.json</Code> (<Code>{`"paths": { "@/*": ["./src/*"] }`}</Code>; <Code>~/*</Code> works too). It
          also removes the colours and Arial body that create-next-app puts in <Code>globals.css</Code>, which would
          otherwise override the Kairos theme.
        </p>
        <CodeBlock code={`npx kairos-ds init\nnpx kairos-ds add approval tool-call prompt-input`} />
        <p>
          It installs with the package manager your project uses, pinned to the versions Kairos was built with. In a
          monorepo, run it in the app&apos;s folder: it finds the lockfile at the workspace root (or the{" "}
          <Code>packageManager</Code> field) and installs into that app, not with npm next to it. <Code>pnpm dlx kairos-ds</Code>,{" "}
          <Code>yarn dlx</Code> and <Code>bunx</Code> work as well as <Code>npx</Code>.
        </p>
        <p>
          Already on shadcn/ui? The registry is compatible: <Code>npx shadcn add https://kairos.miquelgomis.es/r/shadcn/approval.json</Code>.
          It also installs <Code>@kairos-ds/tokens</Code> and adds <Code>@import &quot;@kairos-ds/tokens/theme.css&quot;</Code> to your
          CSS: the components use Kairos colours, type sizes and utilities that a shadcn theme doesn&apos;t define. Your own
          values for the shared variables (<Code>--primary</Code>, <Code>--background</Code>...) still win. Kairos&apos;s{" "}
          <Code>cn()</Code> knows its type scale, so it arrives as <Code>lib/kairos/utils.ts</Code> and your{" "}
          <Code>lib/utils.ts</Code> stays untouched. Where a name clashes with a shadcn component you already have
          (<Code>button</Code>, <Code>dialog</Code>...), add <Code>--overwrite</Code> to replace it with Kairos&apos;s.
        </p>
      </Section>

      <Section id="brand" title="Your colours and fonts">
        <p>
          <Code>theme</Code> makes Kairos look like your product. Give it your brand colour and it builds every palette from
          it, checks contrast for light and dark, and writes the result into your global CSS between two marked comments. Each run adds to the
          last: <Code>--radius small</Code> after <Code>--preset cobalt</Code> keeps cobalt, and <Code>--preset kairos</Code>{" "}
          goes back to the default colours. If you edit inside the block, it stops instead of overwriting your edits. Fonts load through <Code>next/font</Code> and
          get wired into your root layout for you.
        </p>
        <CodeBlock
          code={`npx kairos-ds theme --primary "#2f6fed" --radius medium --font-sans "IBM Plex Sans" --font-mono "JetBrains Mono"`}
        />
        <p>
          Run it with no flags in a terminal and it asks instead. Other options: <Code>--preset</Code> (kairos, cobalt, grove,
          signal, mono), <Code>--neutral</Code> (tinted, warm, cool, pure), <Code>--density</Code> and <Code>--intensity</Code>.
          If your colours can&apos;t reach readable contrast it stops and tells you which pairs fail; <Code>--force</Code> writes
          them anyway. To try things before touching your code, use the{" "}
          <a className="link-fill text-foreground" href="/docs/foundations/theming">theming lab</a>.
        </p>
      </Section>

      <Section id="package" title="As a package">
        <CodeBlock code="npm install @kairos-ds/ui" />
        <p>Import the styles once, after Tailwind. They bring the tokens and tell Tailwind where the component classes are.</p>
        <CodeBlock code={css} label="Copy CSS" />
        <p>
          Tailwind can&apos;t tell which components you import from a package, so these styles carry the classes of all of
          them: about 60 KB gzipped. To ship only the CSS of what you use, copy the components with the CLI instead.
        </p>
        <p>
          The package installs only what the core components need. Four features sit behind their own entry and their
          own peers, so a project that never draws a chart never downloads a charting library. Install the peers of the
          entries you use:
        </p>
        <ul className="grid list-none gap-2">
          {Object.entries(entryPeers).map(([entry, peers]) => (
            <li key={entry} className="grid gap-1 rounded-xl bg-muted px-4 py-3">
              <Code>{entry}</Code>
              <span className="text-body-sm text-muted-foreground">
                {entryUse[entry]} <Code>{`npm i ${peers.join(" ")}`}</Code>
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="layout" title="Fonts and providers">
        <p>
          Kairos uses three faces from one family of ideas: Funnel Display for headings, Funnel Sans for the interface and
          DM Mono for code and numbers. Load them with <Code>next/font</Code> under the variable names the tokens expect, and mount the tooltip
          provider and the toaster once. The imports depend on how you installed Kairos.
        </p>
        <p>
          <strong className="font-medium text-foreground">npm package</strong>: everything comes from <Code>@kairos-ds/ui</Code>.
        </p>
        <CodeBlock code={layout} label="Copy layout" />
        <p>
          <strong className="font-medium text-foreground">CLI</strong>: your project has no <Code>@kairos-ds/ui</Code>; import the
          copies <Code>add</Code> wrote. Add them first with <Code>npx kairos-ds add toast tooltip</Code>. These are the default
          aliases (<Code>{cliAliases.components}</Code>, <Code>{`${cliAliases.lib}/kairos`}</Code>); yours are in{" "}
          <Code>kairos.json</Code>. <Code>npx kairos-ds theme --font-sans ...</Code> writes the fonts part for you.
        </p>
        <CodeBlock code={cliLayout} label="Copy layout" />
      </Section>

      <Section id="settings" title="Theme, intensity, motion">
        <p>Three attributes on <Code>&lt;html&gt;</Code>, or on any subtree, change the whole system at runtime:</p>
        <ul className="grid list-none gap-2">
          <li className="rounded-xl bg-muted px-4 py-3"><Code>data-theme</Code>: <Code>dark</Code>, <Code>light</Code> or <Code>system</Code>.</li>
          <li className="rounded-xl bg-muted px-4 py-3"><Code>data-intensity</Code>: <Code>calm</Code>, <Code>subtle</Code> or <Code>expressive</Code>. Expressive adds wider, bouncier choreography; components never depend on it.</li>
          <li className="rounded-xl bg-muted px-4 py-3"><Code>data-motion</Code>: <Code>full</Code>, <Code>reduced</Code> or <Code>off</Code>. Without it, Kairos follows <Code>prefers-reduced-motion</Code>.</li>
        </ul>
      </Section>

      <Pager href="/docs/installation" />
    </article>
  );
}
