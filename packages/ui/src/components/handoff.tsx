"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { HandIcon } from "../lib/icons.tsx";
import { StatusGlyph } from "../lib/status.tsx";
import { Button } from "./button.tsx";
import { Elapsed } from "./elapsed.tsx";

/** agent: the agent drives. requested: the agent asks the person to take over. human: the person drives. */
export type HandoffState = "agent" | "requested" | "human";

export interface HandoffLabels {
  /** Default of agentName. */
  agent: string;
  /** Announced; `reason` is passed only when it is a string. */
  asksToTakeOver: (agentName: string, reason: string | undefined) => string;
  agentInControl: (agentName: string) => string;
  needsYou: (agentName: string) => string;
  youAreInControl: string;
  control: string;
  /** Before the timer while requested, and while someone drives. */
  waiting: string;
  for: string;
  takeOver: string;
  giveBack: string;
}

export const defaultHandoffLabels: HandoffLabels = {
  agent: "The agent",
  asksToTakeOver: (name, reason) => `${name} asks you to take over${reason ? `: ${reason}` : ""}`,
  agentInControl: (name) => `${name} is in control`,
  needsYou: (name) => `${name} needs you to take over`,
  youAreInControl: "You are in control",
  control: "Control",
  waiting: "waiting ",
  for: "for ",
  takeOver: "Take over",
  giveBack: "Give back to agent",
};

export interface HandoffProps extends Omit<React.ComponentProps<"section">, "children"> {
  state: HandoffState;
  /** Display name of the agent. Default "The agent". */
  agentName?: string;
  /** Why control is changing hands: "Your bank needs you to sign in". */
  reason?: React.ReactNode;
  /** When the current controller took over (or when the request was made). */
  since?: Date | number;
  onTakeOver?: () => void;
  onGiveBack?: () => void;
  /** Labels for the two actions. */
  takeOverLabel?: string;
  giveBackLabel?: string;
  /** Extra controls on the right, e.g. a Stop button. */
  actions?: React.ReactNode;
  /** Replaces the hand glyph shown while the person is in control. Any icon source (SVG, `data-icon` span, `<img>`). */
  icon?: React.ReactNode;
  /** Every string, for translation. Defaults in defaultHandoffLabels. */
  labels?: Partial<HandoffLabels>;
}

/**
 * Who has the controls right now. The agent drives quietly; when it needs the
 * person to take over (a sign-in, a captcha, a judgment call) the banner
 * becomes the moment; while the person drives, the agent waits to be given
 * control back.
 */
export function Handoff({
  state,
  agentName: agentNameProp,
  reason,
  since,
  onTakeOver,
  onGiveBack,
  takeOverLabel: takeOverLabelProp,
  giveBackLabel: giveBackLabelProp,
  actions,
  icon,
  labels: labelsProp,
  className,
  ...props
}: HandoffProps) {
  const t = { ...defaultHandoffLabels, ...labelsProp };
  const agentName = agentNameProp ?? t.agent;
  const takeOverLabel = takeOverLabelProp ?? t.takeOver;
  const giveBackLabel = giveBackLabelProp ?? t.giveBack;
  const wording = React.useRef(t);
  // Read by effects and callbacks; updated after render, never during it.
  React.useLayoutEffect(() => {
    wording.current = t;
  });
  const previous = React.useRef(state);
  React.useEffect(() => {
    if (previous.current !== state) {
      const w = wording.current;
      if (state === "requested") announce(w.asksToTakeOver(agentName, typeof reason === "string" ? reason : undefined));
      else if (state === "human") announce(w.youAreInControl);
      else announce(w.agentInControl(agentName));
    }
    previous.current = state;
  }, [state, agentName, reason]);

  // A request present on first render is announced too: it needs the person.
  const [firstRequest] = React.useState(() =>
    state === "requested" ? t.asksToTakeOver(agentName, typeof reason === "string" ? reason : undefined) : null,
  );
  React.useEffect(() => {
    if (firstRequest) announce(firstRequest);
  }, [firstRequest]);

  const headline =
    state === "agent" ? t.agentInControl(agentName) : state === "requested" ? t.needsYou(agentName) : t.youAreInControl;

  return (
    <section
      data-slot="handoff"
      data-state={state}
      aria-label={t.control}
      className={cn(
        "flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border py-3 pr-3 pl-4 transition-[background-color,border-color] motion-morph",
        state === "agent" && "border-ai-border bg-ai-muted",
        state === "requested" && "border-2 border-moment-border bg-moment-muted shadow-sm animate-snap-in",
        state === "human" && "border-2 border-foreground bg-card",
        className,
      )}
      {...props}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {state === "agent" ? <StatusGlyph status="running" label="" /> : state === "requested" ? <StatusGlyph status="waiting" label="" /> : (
              <span
                aria-hidden="true"
                data-slot="handoff-icon"
                className="inline-grid size-4 shrink-0 place-content-center [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4 [&_img]:size-4"
              >
                {icon ?? <HandIcon />}
              </span>
            )}
        <div className="grid min-w-0">
          <p data-slot="handoff-title" className={cn("text-body-sm font-medium", state === "agent" && "text-ai")}>
            {headline}
            {since !== undefined ? (
              <span className="ml-2 text-caption font-normal whitespace-nowrap text-muted-foreground">
                {state === "requested" ? t.waiting : t.for}
                <Elapsed since={since} className="text-inherit" />
              </span>
            ) : null}
          </p>
          {reason ? <p data-slot="handoff-reason" className="text-body-sm text-pretty text-muted-foreground">{reason}</p> : null}
        </div>
      </div>
      <div className="flex items-center gap-2">
        {actions}
        {state !== "human" && onTakeOver ? (
          <Button data-slot="handoff-take-over" size="sm" variant={state === "requested" ? "primary" : "outline"} onClick={onTakeOver}>
            {takeOverLabel}
          </Button>
        ) : null}
        {state === "human" && onGiveBack ? (
          <Button data-slot="handoff-give-back" size="sm" variant="outline" onClick={onGiveBack}>
            {giveBackLabel}
          </Button>
        ) : null}
      </div>
    </section>
  );
}
