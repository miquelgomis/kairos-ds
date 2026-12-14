import type { Metadata } from "next";
import { metadataFor } from "../../lib/seo";
import Link from "next/link";
import { agentComponents, components, coreComponents } from "../../lib/docs";
import { Pager, PageHeader, Section } from "./_components/prose";

export const metadata: Metadata = metadataFor("/docs");

export default function Introduction() {
  return (
    <article>
      <PageHeader
        overline="Start"
        title="Introduction"
        lead={`Kairos is an open-source design system for React, Next.js and Tailwind CSS: ${components.length} accessible components, design tokens and these docs. Use it for a store, a SaaS dashboard, a marketing site, a chatbot or an AI agent; it has the usual primitives plus the components products built with AI need.`}
      />

      <Section id="idea" title="The idea">
        <p>
          Kairos comes in parts. Every component is a part you copy into your app and own: a button, a dialog, a product
          card, an approval an agent waits on. Parts share one set of tokens, so a shop, a dashboard and a support bot built
          from them look like one product, and repainting all of them is a few lines of CSS.
        </p>
        <p>
          The look is <strong>Pine &amp; Pink</strong>: pine green carries the structure, pink marks what a person does (the
          main button, a checked box, the decision an agent is waiting for), and a little sun yellow lives in the drawings.
          The rules are written down in the design language, so anyone adding a part can match it.
        </p>
      </Section>

      <Section id="contents" title="What you get">
        <ul className="grid list-none gap-3">
          <li className="rounded-2xl border border-border p-4">
            <strong>{agentComponents.length} agent components</strong>: Approval, ToolCall, StepList, Thinking, StreamingText,
            PromptInput and more, sharing one status vocabulary and one timing model.
          </li>
          <li className="rounded-2xl border border-border p-4">
            <strong>{coreComponents.length} core and kit components</strong> with the shadcn/ui API you already know, on Radix
            primitives: actions, inputs, forms, overlays, navigation, data display, feedback, media, layout, plus commerce and
            marketing kits.
          </li>
          <li className="rounded-2xl border border-border p-4">
            <strong>Foundations as code</strong>: OKLCH palettes checked for contrast at build time, a theming API for your
            brand, physical springs compiled to CSS, motion tiers and intensities, three typefaces.
          </li>
          <li className="rounded-2xl border border-border p-4">
            <strong>Docs for machines</strong>: every component has a manifest entry, a Markdown twin and a registry item, so
            coding agents use it correctly.
          </li>
        </ul>
      </Section>

      <Section id="principles" title="Principles">
        <dl className="grid gap-5">
          {[
            ["Pink means a person does this.", "The main action, a selection, the focus ring, a decision. Agent activity is green and quiet; structure is pine."],
            ["Show work, don't perform it.", "Real tool calls, real durations, real reasoning. No fake progress, no decorative loading theatre."],
            ["Never take focus.", "Agents interrupt by appearing in the flow, announced politely. The person decides when to look."],
            ["The accessibility tree is an interface.", "Browser agents read it, screen readers read it. Names, roles and states are designed, not left over."],
            ["Motion explains, then gets out of the way.", "Springs for things that arrive, fast exits, and three tiers down to none."],
          ].map(([term, detail]) => (
            <div key={term}>
              <dt className="font-display text-heading-4 text-foreground">{term}</dt>
              <dd className="mt-1">{detail}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="next" title="Next">
        <p>
          <Link className="link-fill text-foreground" href="/docs/installation">Install Kairos</Link>, read the{" "}
          <Link className="link-fill text-foreground" href="/docs/foundations/color">foundations</Link>, or open the component
          most products start with:{" "}
          <Link className="link-fill text-foreground" href="/docs/components/button">Button</Link>.
        </p>
      </Section>

      <Pager href="/docs" />
    </article>
  );
}
