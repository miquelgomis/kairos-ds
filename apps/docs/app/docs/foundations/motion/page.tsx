import { compileSpring, intensity, motion, resolveMotion, springs } from "@kairos-ds/tokens";
import type { Metadata } from "next";
import { metadataFor } from "../../../../lib/seo";
import { Code, DataTable, Pager, PageHeader, Section } from "../../_components/prose";
import { FeedbackBench, IntensityBench } from "./motion-bench";
import { SpringLab } from "./spring-lab";

export const metadata: Metadata = metadataFor("/docs/foundations/motion");

const usedBy: Record<string, string> = {
  snappy: "Menus, popovers, tooltips, checkmarks. Arrives fast, no overshoot you can see.",
  gentle: "Dialogs and overlays. Large surfaces settle; they don't bounce.",
  bouncy: "Toasts and confirmations: the only place a little overshoot says “done”.",
};

export default function MotionPage() {
  const rows = (Object.keys(springs) as (keyof typeof springs)[]).map((name) => {
    const compiled = compileSpring(springs[name]);
    return { name, ...compiled, ...springs[name], usedBy: usedBy[name] ?? "" };
  });
  return (
    <article>
      <PageHeader
        overline="Foundations"
        title="Motion"
        lead="Motion is time made visible. Things that arrive use springs, things that leave get out of the way, and controls answer the hand. Every animation is a token with a reduced and an off form."
      />

      <Section id="springs" title="Springs">
        <p>
          Springs are defined physically, by stiffness, damping and mass, then simulated at build time and compiled to CSS{" "}
          <Code>linear()</Code> easing with the time they take to settle. No JavaScript animation library, and the same curve
          in every browser.
        </p>
        <SpringLab springs={rows} />
      </Section>

      <Section id="tokens" title="Semantic motion">
        <p>
          Components never name a duration. They use a purpose: <Code>motion-press</Code> for transitions,{" "}
          <Code>animate-enter-popover</Code> for keyframes. Change the token and every component follows.
        </p>
        <DataTable
          caption="Motion tokens"
          widths={["11rem", "6.5rem", "8rem", "auto"]}
          head={["Token", "Duration", "Easing", "For"]}
          rows={Object.entries(motion).map(([name, token]) => {
            const r = resolveMotion(token);
            return [
              <span key="n" className="font-mono text-code">{name}</span>,
              <span key="d" className="font-mono tabular-nums">{r.duration} ms</span>,
              <span key="e" className="font-mono">{r.easingSource}</span>,
              token.description,
            ];
          })}
        />
      </Section>

      <Section id="feedback" title="Feedback">
        <p>
          Controls answer the hand. A press dips by <Code>--kairos-press-scale</Code> and springs back on{" "}
          <Code>motion-release</Code>; the focus ring locks on from a wider orbit; checks write themselves. Two utilities carry
          it: <Code>pressable</Code> and <Code>focus-ring</Code>.
        </p>
        <FeedbackBench />
      </Section>

      <Section id="choreography" title="Choreography and intensity">
        <p>
          Things that arrive together arrive in order: <Code>stagger</Code> delays each child by{" "}
          <Code>--kairos-stagger</Code>. Rails, rules and meters draw from their origin (<Code>animate-draw-x</Code>,{" "}
          <Code>animate-draw-y</Code>); a running task shows a dial whose hand ticks round in twelve steps, never a spinner.
          How much of this you see is set by <Code>data-intensity</Code>:
        </p>
        <DataTable
          caption="Intensity levels"
          widths={["8rem", "6rem", "auto"]}
          head={["Intensity", "Stagger", "What you get"]}
          rows={(Object.keys(intensity) as (keyof typeof intensity)[]).map((k) => [
            <Code key="k">{k}</Code>,
            <span key="s" className="font-mono tabular-nums">{intensity[k].stagger} ms</span>,
            intensity[k].description,
          ])}
        />
        <IntensityBench />
      </Section>

      <Section id="tiers" title="Three tiers">
        <DataTable
          caption="Motion tiers"
          head={["Tier", "What moves"]}
          rows={[
            [<Code key="f">full</Code>, "Everything, including springs and loading loops. Ambient loops also need intensity=expressive."],
            [<Code key="r">reduced</Code>, "Short opacity fades only; nothing travels, scales, draws or loops. Presses do not dip. Applied automatically under prefers-reduced-motion."],
            [<Code key="o">off</Code>, "No animation at all. State changes are instant."],
          ]}
        />
        <p>
          Set it with <Code>data-motion</Code> on <Code>&lt;html&gt;</Code>. Try it in the sidebar: the springs above and
          every component on these pages respond.
        </p>
      </Section>

      <Pager href="/docs/foundations/motion" />
    </article>
  );
}
