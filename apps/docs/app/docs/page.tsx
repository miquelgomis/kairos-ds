import type { Metadata } from "next";
import Link from "next/link";
import { agentComponents, coreComponents } from "../../lib/docs";
import { Pager, PageHeader, Section } from "./_components/prose";

export const metadata: Metadata = { title: "Introduction", alternates: { canonical: "/docs" } };

export default function Introduction() {
  return (
    <article>
      <PageHeader
        overline="Start"
        title="Introduction"
        lead="Kairos is a design system for products where an AI agent does the work and a person decides. It is a full component library for Next.js, built around one idea: agent time and human time deserve different interfaces."
      />

      <Section id="idea" title="The idea">
        <p>
          An agent works in <strong>chronos</strong>, continuous time: reading files, calling tools, streaming text. Most of it
          needs no attention. A person works in <strong>kairos</strong>, the right moment: approving a change, choosing a plan,
          stopping something before it is too late.
        </p>
        <p>
          Kairos renders the first quietly, in monospace and steel, and spends its only colour on the second. If everything
          on screen is calm, the one vermilion button is the thing to look at.
        </p>
      </Section>

      <Section id="contents" title="What you get">
        <ul className="grid list-none gap-3">
          <li className="border-l border-border pl-3">
            <strong>{agentComponents.length} agent components</strong>: Approval, ToolCall, StepList, Thinking, StreamingText,
            PromptInput and more, sharing one status vocabulary and one timing model.
          </li>
          <li className="border-l border-border pl-3">
            <strong>{coreComponents.length} core components</strong> with the shadcn/ui API you already know, on Radix
            primitives, restyled for Kairos.
          </li>
          <li className="border-l border-border pl-3">
            <strong>Foundations as code</strong>: OKLCH palettes checked for contrast at build time, physical springs compiled
            to CSS, motion tiers, three type voices.
          </li>
          <li className="border-l border-border pl-3">
            <strong>Docs for machines</strong>: every component has a manifest entry, a Markdown twin and a registry item, so
            coding agents use it correctly.
          </li>
        </ul>
      </Section>

      <Section id="principles" title="Principles">
        <dl className="grid gap-5">
          {[
            ["Colour is an attention budget.", "Primary colour marks the moment a person is needed. Everything else is ink, bone and steel."],
            ["Show work, don't perform it.", "Real tool calls, real durations, real reasoning. No fake progress, no decorative loading theatre."],
            ["Never take focus.", "Agents interrupt by appearing in the flow, announced politely. The person decides when to look."],
            ["The accessibility tree is an interface.", "Browser agents read it, screen readers read it. Names, roles and states are designed, not left over."],
            ["Motion explains, then gets out of the way.", "Springs for things that arrive, fast exits, and three tiers down to none."],
          ].map(([term, detail]) => (
            <div key={term}>
              <dt className="text-foreground">{term}</dt>
              <dd className="mt-1">{detail}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="next" title="Next">
        <p>
          <Link className="text-foreground underline underline-offset-4" href="/docs/installation">Install Kairos</Link>, or
          start with the component the whole system is built around:{" "}
          <Link className="text-foreground underline underline-offset-4" href="/docs/components/approval">Approval</Link>.
        </p>
      </Section>

      <Pager href="/docs" />
    </article>
  );
}
