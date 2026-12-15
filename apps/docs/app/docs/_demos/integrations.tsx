"use client";

import {
  HumanCall,
  ToolCall,
  type CallHumanCallRequest,
  type HumanCallStatus,
} from "@kairos-ds/ui";
import {
  HumanCallComposer,
} from "@kairos-ds/ui/dnd";
import { useState, type ComponentType } from "react";
import { useReplay } from "./use-replay";

/* ------------------------------------------------------------------ */
/* Human call: a purchasing agent phones the office manager             */
/* ------------------------------------------------------------------ */

const orderCall: CallHumanCallRequest = {
  to: "+34600111412",
  message:
    "Hi Marta, this is the purchasing assistant. The office order from Paperline comes to €212.40: forty reams of paper and twelve toner cartridges, delivered Friday. Should I place it?",
  options: [
    { id: "approve", label: "Approve", reply: "Thanks, I'll place the order now and send you the invoice." },
    { id: "decline", label: "Decline", reply: "Understood. I won't order anything." },
    { id: "callback", label: "Ask me at 3 pm", reply: "I'll call you back at 3 pm." },
  ],
  answer_mode: "keypad_voice",
  retries: 2,
};

// When each moment happens, in ms from the start of the replay.
const RING = 1200;
const PICK_UP = 4200;
const ANSWER = 10_500;
const LENGTH = 12_000;

function HumanCallLiveDemo() {
  const { t } = useReplay(LENGTH);
  // The preview remounts on Replay, so the start time resets with it.
  const [start] = useState(() => Date.now());
  const [canceled, setCanceled] = useState(false);

  const status: HumanCallStatus = canceled ? "canceled" : t < RING ? "queued" : t < ANSWER ? "in_progress" : "answered";
  const answered = status === "answered";

  return (
    <div className="grid w-full max-w-xl grid-cols-[minmax(0,1fr)] gap-0.5">
      <ToolCall name="compare_quotes" target="3 suppliers" status="success" duration={2300} />
      <ToolCall
        name="call_human"
        target="Marta Ruiz, office manager"
        status={answered ? "success" : canceled ? "cancelled" : "running"}
        startedAt={start}
        duration={answered ? ANSWER : undefined}
      />
      <HumanCall
        className="mt-3"
        status={status}
        callId="call_x9f2k"
        to={orderCall.to}
        recipientName="Marta Ruiz"
        message={orderCall.message}
        options={orderCall.options}
        attempt={1}
        maxAttempts={3}
        startedAt={start + RING}
        connectedAt={t >= PICK_UP ? start + PICK_UP : undefined}
        optionId={answered ? "approve" : null}
        optionLabel={answered ? "Approve" : null}
        answerMethod={answered ? "voice" : null}
        transcript={answered ? "yes, go ahead" : null}
        onCancel={() => setCanceled(true)}
      />
      {answered ? <ToolCall className="mt-3" name="place_order" target="Paperline · €212.40" status="success" duration={1400} /> : null}
    </div>
  );
}

/** No answer after every attempt: the person can call again. */
function HumanCallNoAnswerDemo() {
  const [status, setStatus] = useState<HumanCallStatus>("not_answered");
  const [startedAt, setStartedAt] = useState<number>();
  return (
    <HumanCall
      className="w-full max-w-xl"
      status={status}
      to="+447700900318"
      recipientName="Sam Okafor, on call"
      message="The payments API has returned errors for 6 minutes. Can you take it?"
      options={[
        { id: "ack", label: "I'm on it", reply: "Thanks. The incident is assigned to you." },
        { id: "escalate", label: "Call the next person", reply: "OK, calling the backup engineer." },
      ]}
      attempt={3}
      maxAttempts={3}
      phase="ringing"
      startedAt={startedAt}
      onRetry={() => {
        setStartedAt(Date.now());
        setStatus("in_progress");
      }}
      onCancel={() => setStatus("canceled")}
    />
  );
}

/** A one-way message that reads a code. The code is spoken, never shown or stored. */
function HumanCallNotificationDemo() {
  return (
    <HumanCall
      className="w-full max-w-xl"
      variant="notification"
      status="answered"
      to="+34611222904"
      recipientName="Jordi Puig"
      message="Hi Jordi, your parcel is in locker 14 at Carrer de Mallorca 210. Your pickup code is [[482913]]. Again, [[482913]]."
    />
  );
}

function HumanCallDemos() {
  return (
    <div className="grid w-full justify-items-center gap-10">
      <HumanCallLiveDemo />
      <HumanCallNoAnswerDemo />
      <HumanCallNotificationDemo />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Composer: the same call, drafted by the agent for a person to edit   */
/* ------------------------------------------------------------------ */

function HumanCallComposerDemo() {
  const [payload, setPayload] = useState<CallHumanCallRequest | null>(null);
  return (
    <div className="grid w-full max-w-xl gap-4">
      <HumanCallComposer
        defaultValue={orderCall}
        metadata={{ order: "PO-2291" }}
        maxCharacters={500}
        onSubmit={setPayload}
      />
      {payload ? (
        <div className="grid gap-2">
          <p className="text-caption text-muted-foreground">Body for POST /v1/calls (nothing was called)</p>
          <pre className="overflow-x-auto rounded-xl bg-ink p-4 font-mono text-code text-ink-foreground">{JSON.stringify(payload, null, 2)}</pre>
        </div>
      ) : null}
    </div>
  );
}

/** slug → demo for the integrations area. */
export const demos: Record<string, { Demo: ComponentType; timed?: boolean }> = {
  "human-call": { Demo: HumanCallDemos, timed: true },
  "human-call-composer": { Demo: HumanCallComposerDemo },
};
