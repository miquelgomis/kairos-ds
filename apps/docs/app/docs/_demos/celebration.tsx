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
  Confetti,
  ConfettiButton,
  Result,
  ResultActions,
  ResultContent,
  ResultDescription,
  ResultIcon,
  ResultTitle,
  SegmentedControl,
  SegmentedControlItem,
  confetti,
  formatCurrency,
  useConfetti,
  useLocale,
  type ConfettiPreset,
} from "@kairos-ds/ui";
import { CloudRain, FolderPlus, Heart, PartyPopper, Rocket, Send, ShoppingBag, Sparkles, Star, Zap } from "lucide-react";

// Lucide's heart, as a path in a 24 viewBox.
const HEART = "M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z";

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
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

const presets: { preset: ConfettiPreset; label: string; icon: React.ReactNode }[] = [
  { preset: "burst", label: "Burst", icon: <PartyPopper strokeWidth={1.75} /> },
  { preset: "cannons", label: "Cannons", icon: <Rocket strokeWidth={1.75} /> },
  { preset: "shower", label: "Shower", icon: <CloudRain strokeWidth={1.75} /> },
  { preset: "fireworks", label: "Fireworks", icon: <Sparkles strokeWidth={1.75} /> },
  { preset: "pop", label: "Pop", icon: <Zap strokeWidth={1.75} /> },
];

function Presets() {
  return (
    <div className="flex flex-wrap gap-2">
      {presets.map(({ preset, label, icon }) => (
        <Button
          key={preset}
          variant="outline"
          startIcon={icon}
          data-preset={preset}
          onClick={(event) =>
            confetti({
              preset,
              // burst and pop leave from the button (pop from the exact click point)
              origin: preset === "pop" ? (event.detail ? event : event.currentTarget) : preset === "burst" ? event.currentTarget : undefined,
            })
          }
        >
          {label}
        </Button>
      ))}
    </div>
  );
}

function OrderConfirmed() {
  const { locale } = useLocale();
  const money = (n: number) => formatCurrency(n, "EUR", locale);
  const lines = [
    { name: "Linen overshirt, sage", qty: 1, price: 49 },
    { name: "Canvas tote", qty: 1, price: 15 },
  ];
  const total = lines.reduce((sum, l) => sum + l.qty * l.price, 0);
  return (
    <Card className="mx-auto w-full max-w-md">
      {/* Fires once on mount: cannons from both bottom corners of the window. */}
      <Confetti fire preset="cannons" announce="Order placed" />
      <Result status="success">
        <ResultIcon />
        <ResultTitle>Order placed</ResultTitle>
        <ResultDescription>We sent the receipt to ana@paperandpine.com. It ships tomorrow.</ResultDescription>
        <ResultContent>
          <div className="flex items-center justify-between pb-2">
            <span className="text-caption text-muted-foreground">Order</span>
            <span className="font-mono text-caption">#4417</span>
          </div>
          <ul className="grid gap-1.5 border-t border-border pt-2">
            {lines.map((l) => (
              <li key={l.name} className="flex justify-between gap-3">
                <span className="truncate">{l.name}</span>
                <span className="tabular-nums">{money(l.price)}</span>
              </li>
            ))}
            <li className="mt-1 flex justify-between gap-3 border-t border-border pt-2 font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{money(total)}</span>
            </li>
          </ul>
        </ResultContent>
        <ResultActions>
          <Button variant="outline">Keep shopping</Button>
          <Button>Track order</Button>
        </ResultActions>
      </Result>
    </Card>
  );
}

function FirstProject() {
  const card = React.useRef<HTMLDivElement>(null);
  const tile = React.useRef<HTMLDivElement>(null);
  const [created, setCreated] = React.useState(false);
  const fire = useConfetti({ container: card, origin: tile, preset: "burst", announce: "Project created" });
  return (
    <Card ref={card} className="w-full max-w-md overflow-hidden">
      <CardHeader>
        <CardTitle>{created ? "Your first project is ready" : "Create your first project"}</CardTitle>
        <CardDescription>
          {created ? "Invite your team or import a board to get going." : "Projects hold your boards, files and people. You can rename it later."}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="flex items-center gap-3 rounded-xl border border-border p-3">
          <div
            ref={tile}
            className="grid size-11 shrink-0 place-items-center rounded-lg bg-sun text-sun-foreground"
            aria-hidden="true"
          >
            <FolderPlus className="size-5" strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-label">Spring launch</p>
            <p className="text-caption text-muted-foreground">{created ? "Created just now" : "Not created yet"}</p>
          </div>
          {created ? (
            <Badge className="ms-auto animate-snap-in" variant="success">
              New
            </Badge>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {created ? (
            <>
              <Button>Invite people</Button>
              <Button variant="ghost" onClick={() => setCreated(false)}>
                Start over
              </Button>
            </>
          ) : (
            <Button
              startIcon={<FolderPlus strokeWidth={1.75} />}
              onClick={() => {
                setCreated(true);
                void fire();
              }}
            >
              Create project
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function LikeButton() {
  const [liked, setLiked] = React.useState(false);
  // shouldFire runs right after onClick, before React re-renders: read the new value from a ref.
  const next = React.useRef(false);
  const count = 128 + (liked ? 1 : 0);
  return (
    <div className="flex items-center gap-2">
      <ConfettiButton
        variant={liked ? "secondary" : "outline"}
        aria-pressed={liked}
        startIcon={<Heart strokeWidth={1.75} className={liked ? "fill-current" : undefined} />}
        shouldFire={() => next.current}
        onClick={() => {
          next.current = !liked;
          setLiked(next.current);
        }}
        confetti={{ preset: "pop", shapes: ["circle", "half", { path: HEART }], colors: ["highlight", "primary", "sun"] }}
      >
        <span className="tabular-nums">{count}</span>
        <span className="sr-only">likes</span>
      </ConfettiButton>
    </div>
  );
}

function CustomShapes() {
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="outline"
        startIcon={<Heart strokeWidth={1.75} />}
        onClick={(e) => confetti({ origin: e.currentTarget, shapes: [{ path: HEART }, { path: HEART }, "circle"], colors: ["highlight", "primary"] })}
      >
        Hearts (SVG path)
      </Button>
      <Button variant="outline" onClick={(e) => confetti({ origin: e.currentTarget, shapes: [{ text: "🎉" }, { text: "✨" }, { text: "🥳" }], particleCount: 60, scalar: 1.4 })}>
        <span aria-hidden="true">🎉</span> Emoji
      </Button>
      <Button
        variant="outline"
        startIcon={<Star strokeWidth={1.75} />}
        onClick={(e) => confetti({ origin: e.currentTarget, preset: "fireworks", shapes: [{ text: "★" }, "circle"], colors: ["sun", "highlight"] })}
      >
        Star glyphs
      </Button>
    </div>
  );
}

function MotionTiers() {
  const [tier, setTier] = React.useState("reduced");
  return (
    <div data-motion={tier} className="grid gap-3 rounded-2xl border border-border p-5">
      <SegmentedControl size="sm" aria-label="Motion" value={tier} onValueChange={setTier}>
        <SegmentedControlItem value="full">Full</SegmentedControlItem>
        <SegmentedControlItem value="reduced">Reduced</SegmentedControlItem>
        <SegmentedControlItem value="off">Off</SegmentedControlItem>
      </SegmentedControl>
      <p className="max-w-[60ch] text-body-sm text-pretty text-muted-foreground">
        {tier === "full"
          ? "Full flight: gravity, drag, flutter and flip."
          : tier === "reduced"
            ? "A few stickers appear around the button and fade in place. Nothing flies."
            : "Nothing is drawn. The announcement is still spoken."}
      </p>
      <div>
        <ConfettiButton startIcon={<Send strokeWidth={1.75} />} confetti={{ announce: "Invoice sent" }}>
          Send invoice
        </ConfettiButton>
      </div>
    </div>
  );
}

function ConfettiDemo() {
  return (
    <div className="grid w-full gap-10">
      <Section title="Presets" description="Burst and pop leave from the button you press; cannons, shower and fireworks use the whole window.">
        <Presets />
      </Section>
      <Section title="Order confirmed" description="Cannons on mount, with the outcome announced to screen readers. Press Replay to see it again.">
        <OrderConfirmed />
      </Section>
      <Section title="First project created" description="Contained: the confetti stays inside the card and bursts from the project tile.">
        <FirstProject />
      </Section>
      <Section title="Like" description="A small pop in human colours, only when liking.">
        <LikeButton />
      </Section>
      <Section title="Custom shapes" description="SVG paths, emoji and text glyphs.">
        <CustomShapes />
      </Section>
      <Section title="Motion tiers" description="data-motion on any ancestor sets the tier; prefers-reduced-motion gives reduced unless you set full.">
        <MotionTiers />
      </Section>
    </div>
  );
}

function ConfettiButtonDemo() {
  const { locale } = useLocale();
  const [error, setError] = React.useState<string | null>(null);
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  return (
    <div className="grid w-full gap-8">
      <Section title="After the action succeeds" description="Return a promise from onClick: pending while it runs, confetti only if it resolves.">
        <div className="flex flex-wrap items-center gap-2">
          <ConfettiButton
            size="lg"
            startIcon={<ShoppingBag />}
            onClick={() => wait(900)}
            confetti={{ preset: "cannons", announce: "Order placed" }}
          >
            Place order · {formatCurrency(64, "EUR", locale)}
          </ConfettiButton>
          <ConfettiButton
            size="lg"
            variant="outline"
            onClick={async () => {
              setError(null);
              await wait(700);
              setError("Your card was declined. Nothing was charged.");
              throw new Error("declined");
            }}
          >
            Pay with expired card
          </ConfettiButton>
        </div>
        {error ? (
          <p role="alert" className="text-body-sm text-destructive">
            {error}
          </p>
        ) : null}
      </Section>
      <Section title="Sizes and icons">
        <div className="flex flex-wrap items-center gap-2">
          <ConfettiButton size="sm" variant="secondary" startIcon={<Rocket />}>
            Publish
          </ConfettiButton>
          <ConfettiButton variant="outline" endIcon={<Sparkles />} confetti={{ preset: "fireworks" }}>
            Finish setup
          </ConfettiButton>
          <ConfettiButton size="icon" variant="ghost" aria-label="Celebrate" confetti={{ preset: "pop", shapes: [{ text: "🎉" }, "circle"] }}>
            <PartyPopper />
          </ConfettiButton>
        </div>
      </Section>
      <Section title="Like">
        <LikeButton />
      </Section>
    </div>
  );
}

export const demos: Record<string, { Demo: ComponentType; timed?: boolean }> = {
  confetti: { Demo: ConfettiDemo, timed: true },
  "confetti-button": { Demo: ConfettiButtonDemo },
};
