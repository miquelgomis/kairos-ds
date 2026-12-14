"use client";

import * as React from "react";
import type { ComponentType } from "react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Kbd,
  KbdGroup,
  SecretCode,
  SecretCodeHint,
  ToggleGroup,
  ToggleGroupItem,
  type SecretCodeEffect,
} from "@kairos-ds/ui";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, CloudRain, Gift, PartyPopper, Sparkles, Ticket, Wrench } from "lucide-react";

function Section({ title, description, children }: { title: string; description?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="grid gap-3">
      <div className="grid gap-1">
        <h3 className="font-display text-heading-4">{title}</h3>
        {description ? <p className="max-w-[60ch] text-body-sm text-pretty text-muted-foreground">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}

const KONAMI_CAPS = ["↑", "↑", "↓", "↓", "←", "→", "←", "→", "B", "A"];

const EFFECTS: { value: SecretCodeEffect; label: string; icon: React.ReactNode }[] = [
  { value: "celebration", label: "Celebration", icon: <PartyPopper strokeWidth={1.75} /> },
  { value: "party", label: "Party", icon: <Sparkles strokeWidth={1.75} /> },
  { value: "rain", label: "Rain", icon: <CloudRain strokeWidth={1.75} /> },
  { value: "takeover", label: "Takeover", icon: <Ticket strokeWidth={1.75} /> },
];

/** An on-screen pad that feeds the code, for mouse and phone users. */
function Pad({ feed }: { feed: (key: string) => void }) {
  const arrow = (key: string, label: string, icon: React.ReactNode, area: string) => (
    <Button variant="outline" size="icon-lg" aria-label={label} className={area} onClick={() => feed(key)}>
      {icon}
    </Button>
  );
  return (
    <div className="flex items-center gap-6" role="group" aria-label="On-screen pad">
      <div className="grid grid-cols-3 grid-rows-3 gap-1">
        {arrow("ArrowUp", "Up arrow", <ArrowUp strokeWidth={1.75} />, "col-start-2 row-start-1")}
        {arrow("ArrowLeft", "Left arrow", <ArrowLeft strokeWidth={1.75} />, "col-start-1 row-start-2")}
        {arrow("ArrowRight", "Right arrow", <ArrowRight strokeWidth={1.75} />, "col-start-3 row-start-2")}
        {arrow("ArrowDown", "Down arrow", <ArrowDown strokeWidth={1.75} />, "col-start-2 row-start-3")}
      </div>
      <div className="flex items-end gap-2 pt-6">
        <Button variant="secondary" size="icon-lg" className="font-display text-heading-4" onClick={() => feed("b")}>
          B
        </Button>
        <Button variant="secondary" size="icon-lg" className="-translate-y-4 font-display text-heading-4" onClick={() => feed("a")}>
          A
        </Button>
      </div>
    </div>
  );
}

function TryIt() {
  const [effects, setEffects] = React.useState<string[]>(["celebration", "party"]);
  const chosen = (effects.length ? effects : ["celebration"]) as SecretCodeEffect[];
  return (
    <SecretCode
      effect={chosen}
      touch
      takeover={{ title: "You found it", description: "The oldest cheat code in games, now in your design system.", code: "KONAMI30" }}
    >
      {({ progress, total, feed, count }) => (
        <Card>
          <CardHeader>
            <CardTitle>Enter the code</CardTitle>
            <CardDescription>
              Press these keys anywhere on this page. On a phone, swipe up, up, down, down, left, right, left, right and tap twice, or use the pad.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-6">
            <KbdGroup className="flex-wrap gap-1.5">
              <span className="sr-only">Up, up, down, down, left, right, left, right, B, A</span>
              {KONAMI_CAPS.map((cap, i) => (
                <Kbd
                  key={i}
                  aria-hidden="true"
                  data-state={i < progress ? "on" : "off"}
                  className="min-w-8 justify-center transition-colors motion-hover data-[state=on]:border-highlight data-[state=on]:bg-highlight data-[state=on]:text-highlight-foreground"
                >
                  {cap}
                </Kbd>
              ))}
            </KbdGroup>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <Pad feed={feed} />
              <div className="grid gap-2">
                <p id="easter-egg-effects" className="text-label">
                  Effects
                </p>
                <ToggleGroup
                  type="multiple"
                  variant="outline"
                  size="sm"
                  attached={false}
                  className="flex-wrap"
                  aria-labelledby="easter-egg-effects"
                  value={effects}
                  onValueChange={setEffects}
                >
                  {EFFECTS.map((e) => (
                    <ToggleGroupItem key={e.value} value={e.value} className="flex-none">
                      {e.icon}
                      {e.label}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </div>
            </div>
            <p className="text-body-sm text-muted-foreground tabular-nums" aria-live="off">
              {count === 0 ? `${progress} of ${total} keys` : `Unlocked ${count} ${count === 1 ? "time" : "times"}. Try another effect.`}
            </p>
          </CardContent>
        </Card>
      )}
    </SecretCode>
  );
}

function WordCode() {
  return (
    <SecretCode sequence="kairos" effect="rain" shapes={[{ text: "🌸" }, { text: "✨" }, { text: "💖" }]} message="Kairos code unlocked">
      {({ unlocked, progress, total }) => (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border p-4">
          <p className="text-body-sm">
            Type <Kbd>kairos</Kbd> outside a field
          </p>
          <SecretCodeHint progress={progress} total={total} />
          {unlocked ? <Badge variant="success" className="animate-snap-in">Petals unlocked</Badge> : null}
        </div>
      )}
    </SecretCode>
  );
}

function Coupon() {
  return (
    <SecretCode
      sequence="gift"
      effect={["takeover", "celebration"]}
      takeover={{
        eyebrow: "Launch week",
        title: "30% off, just for you",
        description: "Use this code at checkout before Sunday. One per account.",
        code: "SPRING30",
        action: (
          <Button asChild startIcon={<Gift strokeWidth={1.75} />}>
            <a href="#">Use it now</a>
          </Button>
        ),
        closeLabel: "Maybe later",
      }}
    >
      {({ trigger }) => (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border p-4">
          <p className="text-body-sm">
            Type <Kbd>gift</Kbd> to reveal a promo code
          </p>
          <Button variant="outline" size="sm" startIcon={<Ticket strokeWidth={1.75} />} onClick={trigger}>
            Preview
          </Button>
        </div>
      )}
    </SecretCode>
  );
}

function DebugUnlock() {
  return (
    <SecretCode sequence="debug" effect="custom" message="Debug tools unlocked">
      {({ unlocked, reset }) => (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border p-4">
          {unlocked ? (
            <>
              <Badge variant="success" className="animate-snap-in" startIcon={<Wrench strokeWidth={1.75} />}>
                Debug tools on
              </Badge>
              <Button variant="ghost" size="sm" onClick={reset}>
                Hide again
              </Button>
            </>
          ) : (
            <p className="text-body-sm">
              Type <Kbd>debug</Kbd> to unlock a hidden panel (custom effect)
            </p>
          )}
        </div>
      )}
    </SecretCode>
  );
}

function EasterEggDemo() {
  return (
    <div className="grid w-full gap-10">
      <Section title="Try it">
        <TryIt />
      </Section>
      <Section title="A word as the code" description="Letters ignore case, and keys typed into fields never count.">
        <WordCode />
      </Section>
      <Section title="Promo code" description="The takeover effect: a full-screen slab with a code to copy. Escape or a click closes it.">
        <Coupon />
      </Section>
      <Section title="Your own effect" description={'effect="custom" plays nothing of its own: render what the code unlocks.'}>
        <DebugUnlock />
      </Section>
    </div>
  );
}

export const demos: Record<string, { Demo: ComponentType; timed?: boolean }> = {
  "easter-egg": { Demo: EasterEggDemo },
};
