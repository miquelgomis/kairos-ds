import type { Metadata } from "next";
import { CodeBlock } from "../_components/preview";
import { Code, Pager, PageHeader, Section } from "../_components/prose";

export const metadata: Metadata = { title: "Installation", alternates: { canonical: "/docs/installation" } };

const css = `@import "tailwindcss";
@import "@kairos-ds/ui/styles.css";`;

const layout = `import { Martian_Mono, Newsreader, Schibsted_Grotesk } from "next/font/google";
import { Toaster, TooltipProvider } from "@kairos-ds/ui";
import "./globals.css";

const sans = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-kairos-sans" });
const mono = Martian_Mono({ subsets: ["latin"], variable: "--font-kairos-mono", axes: ["wdth"] });
const serif = Newsreader({ subsets: ["latin"], variable: "--font-kairos-serif", style: ["normal", "italic"] });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="dark"
      data-intensity="subtle"
      className={\`\${sans.variable} \${mono.variable} \${serif.variable}\`}
    >
      <body className="bg-background text-foreground font-sans antialiased">
        <TooltipProvider>{children}</TooltipProvider>
        <Toaster />
      </body>
    </html>
  );
}`;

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
        <CodeBlock code={`npx kairos-ds init\nnpx kairos-ds add approval tool-call prompt-input`} />
        <p>
          Already on shadcn/ui? The registry is compatible: <Code>npx shadcn add https://kairos.miquelgomis.es/r/approval.json</Code>.
        </p>
      </Section>

      <Section id="package" title="As a package">
        <CodeBlock code="npm install @kairos-ds/ui" />
        <p>Import the styles once, after Tailwind. They bring the tokens and tell Tailwind where the component classes are.</p>
        <CodeBlock code={css} label="Copy CSS" />
      </Section>

      <Section id="layout" title="Fonts and providers">
        <p>
          Kairos speaks in three voices: a grotesk for the interface, a condensed mono for the machine, a serif for the
          person. Load them with <Code>next/font</Code> under the variable names the tokens expect, and mount the tooltip
          provider and the toaster once.
        </p>
        <CodeBlock code={layout} label="Copy layout" />
      </Section>

      <Section id="settings" title="Theme, intensity, motion">
        <p>Three attributes on <Code>&lt;html&gt;</Code>, or on any subtree, change the whole system at runtime:</p>
        <ul className="grid list-none gap-2">
          <li className="border-l border-border pl-3"><Code>data-theme</Code>: <Code>dark</Code>, <Code>light</Code> or <Code>system</Code>.</li>
          <li className="border-l border-border pl-3"><Code>data-intensity</Code>: <Code>calm</Code>, <Code>subtle</Code> or <Code>expressive</Code>. Glow, glass and ambient motion only appear at expressive.</li>
          <li className="border-l border-border pl-3"><Code>data-motion</Code>: <Code>full</Code>, <Code>reduced</Code> or <Code>off</Code>. Without it, Kairos follows <Code>prefers-reduced-motion</Code>.</li>
        </ul>
      </Section>

      <Pager href="/docs/installation" />
    </article>
  );
}
