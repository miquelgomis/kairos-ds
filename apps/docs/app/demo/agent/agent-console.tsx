"use client";

import {
  Approval,
  ApprovalActions,
  ApprovalApprove,
  ApprovalDescription,
  ApprovalHeader,
  ApprovalReject,
  ApprovalTitle,
  Avatar,
  AvatarFallback,
  Badge,
  Button,
  KeyValueTable,
  Kbd,
  Message,
  MessageAuthor,
  MessageContent,
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  Step,
  StepList,
  StepTitle,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Thinking,
  Timeline,
  TimelineContent,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
  TimelineTitle,
  ToolCall,
  monogramOf,
  toast,
} from "@kairos-ds/ui";
import { Anchor, Inbox, Ship } from "lucide-react";
import { useEffect, useState } from "react";

type Decision = "pending" | "approved" | "rejected";

const tickets = [
  { id: "t1", name: "Maja Lind", subject: "Cancelled 14:30 sailing, need to rebook with my car", when: "2 min", state: "Agent working" },
  { id: "t2", name: "Tomas Berg", subject: "Can I bring a dog in the cabin?", when: "9 min", state: "Answered" },
  { id: "t3", name: "Aino Koski", subject: "Invoice for a company booking", when: "24 min", state: "Waiting on customer" },
  { id: "t4", name: "Rui Santos", subject: "Wheelchair space on Friday's crossing", when: "1 h", state: "Answered" },
];

const hhmm = (offsetMinutes: number) => {
  const d = new Date(Date.UTC(2026, 11, 15, 13, 2 + offsetMinutes));
  return { iso: d.toISOString(), label: `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}` };
};

/** A support desk where an agent handles a rebooking and stops for a person before refunding money. */
export function AgentConsole() {
  const [phase, setPhase] = useState(0);
  const [decision, setDecision] = useState<Decision>("pending");
  const [decidedAt, setDecidedAt] = useState<number>();
  const [t0] = useState(() => Date.now());

  useEffect(() => {
    if (phase >= 4) return;
    const id = window.setTimeout(() => setPhase((p) => p + 1), phase === 0 ? 1100 : 1500);
    return () => window.clearTimeout(id);
  }, [phase]);

  const stepStatus = (n: number) => (phase > n ? "success" : phase === n ? "running" : "pending");
  const refundStatus = phase < 4 ? "pending" : decision === "pending" ? "waiting" : decision === "approved" ? "success" : "cancelled";

  const events = [
    { at: 0, tone: "human" as const, title: "Maja Lind opened a ticket" },
    ...(phase >= 1 ? [{ at: 1, tone: "agent" as const, title: "Agent found booking HF-20391" }] : []),
    ...(phase >= 3 ? [{ at: 2, tone: "agent" as const, title: "Agent moved the booking to 08:15" }] : []),
    ...(phase >= 4 ? [{ at: 3, tone: "agent" as const, title: "Agent asked to refund €38.00" }] : []),
    ...(decision !== "pending" ? [{ at: 4, tone: "human" as const, title: decision === "approved" ? "You approved the refund" : "You declined the refund" }] : []),
  ];

  return (
    <div className="grid min-h-[calc(100dvh-3rem)] grid-cols-[minmax(0,1fr)] bg-background lg:grid-cols-[17rem_minmax(0,1fr)_20rem]">
      {/* Inbox */}
      <aside aria-label="Tickets" className="border-border max-lg:hidden lg:border-r">
        <div className="flex h-14 items-center gap-2 border-b border-border px-4">
          <Ship className="size-5" aria-hidden="true" />
          <span className="font-display text-body-lg font-bold">Halden support</span>
        </div>
        <p className="flex items-center gap-2 px-4 pt-4 pb-2 text-caption text-muted-foreground">
          <Inbox className="size-3.5" aria-hidden="true" /> Open tickets
        </p>
        <ul className="grid gap-1 px-2">
          {tickets.map((t, i) => (
            <li key={t.id}>
              <button
                type="button"
                aria-current={i === 0 ? "true" : undefined}
                onClick={() => i !== 0 && toast("This is a demo", { description: "Only Maja's ticket is wired up." })}
                className="grid w-full grid-cols-[auto_minmax(0,1fr)] gap-x-3 rounded-xl p-2.5 text-left transition-colors motion-hover focus-ring hover:bg-accent aria-[current=true]:bg-raised"
              >
                <Avatar size="sm" className="row-span-2">
                  <AvatarFallback seed={t.name}>{monogramOf(t.name)}</AvatarFallback>
                </Avatar>
                <span className="flex items-baseline justify-between gap-2 text-body-sm font-semibold">
                  <span className="truncate">{t.name}</span>
                  <span className="shrink-0 text-caption font-normal text-muted-foreground">{t.when}</span>
                </span>
                <span className="truncate text-caption text-muted-foreground">{t.subject}</span>
              </button>
            </li>
          ))}
        </ul>
      </aside>

      {/* Conversation */}
      <main className="grid min-w-0 grid-rows-[auto_minmax(0,1fr)_auto]">
        <header className="flex min-h-14 flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2 sm:px-6">
          <div className="min-w-0">
            <h1 className="truncate font-display text-body-lg font-bold">Rebook after a cancelled sailing</h1>
            <p className="text-caption text-muted-foreground">Maja Lind · booking HF-20391</p>
          </div>
          <Badge variant={decision === "pending" && phase >= 4 ? "moment" : "ai"}>
            {phase < 4 ? "Agent working" : decision === "pending" ? "Needs your decision" : "Resolved"}
          </Badge>
        </header>

        <div className="grid content-start grid-cols-[minmax(0,1fr)] gap-5 overflow-y-auto px-4 py-6 sm:px-6">
          <Message from="user">
            <MessageAuthor>Maja Lind</MessageAuthor>
            <MessageContent>
              Our 14:30 sailing to Isle of Sand was cancelled. I need to be on the first boat tomorrow morning, with my car. Can you move us?
            </MessageContent>
          </Message>
          <Message from="agent">
            <MessageAuthor>Support agent</MessageAuthor>
            <MessageContent>
              <div className="grid gap-4">
                <Thinking active={phase < 2} duration={phase >= 2 ? 3400 : undefined}>
                  The cancellation was weather, so the fare rules waive the change fee. Tomorrow&apos;s 08:15 is a cheaper
                  off-peak sailing: the difference goes back to her card, and a refund needs a person.
                </Thinking>
                <StepList>
                  <Step status={stepStatus(0)}><StepTitle>Find Maja&apos;s booking</StepTitle></Step>
                  <Step status={stepStatus(1)}><StepTitle>Check tomorrow&apos;s sailings with car space</StepTitle></Step>
                  <Step status={stepStatus(2)}><StepTitle>Move the booking to 08:15</StepTitle></Step>
                  <Step status={refundStatus}><StepTitle>Refund the €38.00 difference</StepTitle></Step>
                </StepList>
              </div>
            </MessageContent>
          </Message>
          <div className="grid gap-0.5">
            <ToolCall name="bookings.get" target="HF-20391" status={phase >= 1 ? "success" : "running"} startedAt={t0} duration={phase >= 1 ? 640 : undefined} input={`{ "ref": "HF-20391" }`} output={`{ "sailing": "2026-12-15T14:30", "vehicle": "car", "paid": 126.00 }`} />
            {phase >= 1 ? <ToolCall name="sailings.search" target="tomorrow, car" status={phase >= 2 ? "success" : "running"} startedAt={t0 + 1200} duration={phase >= 2 ? 910 : undefined} output={`[{ "departs": "08:15", "car_space": 4, "fare": 88.00 }]`} /> : null}
            {phase >= 2 ? <ToolCall name="bookings.update" target="HF-20391 → 08:15" status={phase >= 3 ? "success" : "running"} startedAt={t0 + 2700} duration={phase >= 3 ? 720 : undefined} /> : null}
          </div>
          {phase >= 4 ? (
            <Approval
              status={decision}
              requestedAt={t0 + 4200}
              decidedAt={decidedAt}
              decidedBy="you"
              onDecision={(d) => {
                setDecision(d);
                setDecidedAt(Date.now());
              }}
            >
              <ApprovalHeader />
              <ApprovalTitle>Refund €38.00 to Maja&apos;s Visa ending 4242?</ApprovalTitle>
              <ApprovalDescription>She moves from the €126 peak sailing to the €88 off-peak one. Refunds can&apos;t be undone.</ApprovalDescription>
              <ApprovalActions>
                <ApprovalApprove>Refund €38.00</ApprovalApprove>
                <ApprovalReject />
              </ApprovalActions>
            </Approval>
          ) : null}
          {decision !== "pending" ? (
            <Message from="agent">
              <MessageAuthor>Support agent</MessageAuthor>
              <MessageContent>
                {decision === "approved"
                  ? "Done. Maja and her car are on tomorrow's 08:15 and €38.00 is on its way to her card. I've sent her the new ticket."
                  : "Understood, no refund. Maja is on tomorrow's 08:15 with her car; I've told her the fare difference stays as credit on her account."}
              </MessageContent>
            </Message>
          ) : null}
        </div>

        <div className="border-t border-border p-4 sm:px-6">
          <PromptInput onSubmit={() => toast("This is a demo", { description: "Messages aren't sent anywhere." })}>
            <PromptInputTextarea placeholder="Write to the agent or reply to Maja…" />
            <PromptInputToolbar>
              <span className="text-caption text-muted-foreground"><Kbd>↵</Kbd> to send</span>
              <PromptInputSubmit />
            </PromptInputToolbar>
          </PromptInput>
        </div>
      </main>

      {/* Run details */}
      <aside aria-label="Ticket details" className="grid content-start gap-6 border-border p-4 max-lg:border-t lg:border-l lg:p-5">
        <div className="flex items-center gap-3">
          <Avatar>
            <AvatarFallback seed="Maja Lind">{monogramOf("Maja Lind")}</AvatarFallback>
          </Avatar>
          <div>
            <p className="text-label">Maja Lind</p>
            <p className="text-caption text-muted-foreground">Customer since 2021 · 14 crossings</p>
          </div>
        </div>
        <Tabs defaultValue="booking">
          <TabsList aria-label="Details">
            <TabsTrigger value="booking">Booking</TabsTrigger>
            <TabsTrigger value="activity">Activity</TabsTrigger>
          </TabsList>
          <TabsContent value="booking" className="pt-4">
            <KeyValueTable
              caption="Booking"
              entries={[
                { key: "Reference", value: "HF-20391", copyValue: "HF-20391", mono: true },
                { key: "Route", value: "Halden → Isle of Sand" },
                { key: "Sailing", value: phase >= 3 ? "16 Dec, 08:15" : "15 Dec, 14:30 (cancelled)" },
                { key: "Passengers", value: "2 adults" },
                { key: "Vehicle", value: "Car, under 5 m" },
                { key: "Paid", value: "€126.00" },
              ]}
            />
          </TabsContent>
          <TabsContent value="activity" className="pt-4">
            <Timeline>
              {events.map((e) => {
                const t = hhmm(e.at);
                return (
                  <TimelineItem key={e.title} tone={e.tone}>
                    <TimelineTime dateTime={t.iso}>{t.label}</TimelineTime>
                    <TimelineMarker />
                    <TimelineContent><TimelineTitle>{e.title}</TimelineTitle></TimelineContent>
                  </TimelineItem>
                );
              })}
            </Timeline>
          </TabsContent>
        </Tabs>
        <Button variant="outline" className="w-fit" onClick={() => toast("This is a demo", { description: "Nothing is handed over." })}>
          <Anchor /> Take over the ticket
        </Button>
      </aside>
    </div>
  );
}
