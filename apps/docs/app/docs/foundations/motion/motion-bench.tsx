"use client";

import {
  Button, Checkbox, Step, StepList, StepTitle, Switch, Tabs, TabsContent, TabsList, TabsTrigger, ToolCall, UsageMeter,
} from "@kairos-ds/ui";
import { Fragment, useState } from "react";

/** The same sequence at the three intensities, side by side. Replay to watch the choreography again. */
export function IntensityBench() {
  const [run, setRun] = useState(0);
  const [started] = useState(() => Date.now());
  return (
    <div className="grid gap-4">
      <div className="grid gap-px overflow-hidden rounded-2xl border border-border bg-border md:grid-cols-3">
        {(["calm", "subtle", "expressive"] as const).map((i) => (
          <div key={i} data-intensity={i} className="grid content-start gap-4 bg-card p-5">
            <p className="text-caption font-semibold text-muted-foreground">{i}</p>
            <Fragment key={run}>
              <StepList>
                <Step status="success"><StepTitle>Read the brief</StepTitle></Step>
                <Step status="success"><StepTitle>Draft three options</StepTitle></Step>
                <Step status="running"><StepTitle>Check the prices</StepTitle></Step>
                <Step status="pending"><StepTitle>Ask before ordering</StepTitle></Step>
              </StepList>
              <ToolCall name="search_catalog" target='"walnut desk"' status="running" startedAt={started} />
              <UsageMeter label="Budget" value={640} max={800} format={(n) => `€${n}`} />
            </Fragment>
          </div>
        ))}
      </div>
      <div>
        <Button variant="outline" size="sm" onClick={() => setRun((r) => r + 1)}>
          Replay the sequence
        </Button>
      </div>
    </div>
  );
}

/** Feedback you can feel: press, toggle, check and switch tabs. */
export function FeedbackBench() {
  return (
    <div className="grid gap-6 rounded-lg border border-border p-6 sm:grid-cols-2">
      <Item name="release" note="Press and hold: the button dips, then springs back.">
        <div className="flex gap-2">
          <Button>Place order</Button>
          <Button variant="outline">Save draft</Button>
        </div>
      </Item>
      <Item name="release" note="The thumb travels on a spring and stretches while held.">
        <Switch defaultChecked aria-label="Example switch" />
      </Item>
      <Item name="reveal" note="The check writes itself, stroke by stroke.">
        <label className="flex items-center gap-2 text-body-sm">
          <Checkbox /> Send a receipt
        </label>
      </Item>
      <Item name="release" note="The active rule springs out from the centre.">
        <Tabs defaultValue="a">
          <TabsList aria-label="Example tabs">
            <TabsTrigger value="a">Overview</TabsTrigger>
            <TabsTrigger value="b">Activity</TabsTrigger>
            <TabsTrigger value="c">Settings</TabsTrigger>
          </TabsList>
          <TabsContent value="a" className="text-body-sm text-muted-foreground">Three runs this week.</TabsContent>
          <TabsContent value="b" className="text-body-sm text-muted-foreground">Last change 2 hours ago.</TabsContent>
          <TabsContent value="c" className="text-body-sm text-muted-foreground">Notifications on.</TabsContent>
        </Tabs>
      </Item>
    </div>
  );
}

function Item({ name, note, children }: { name: string; note: string; children: React.ReactNode }) {
  return (
    <div className="grid content-start gap-3">
      <p className="text-caption font-semibold text-muted-foreground">motion-{name}</p>
      {children}
      <p className="text-body-sm text-muted-foreground">{note}</p>
    </div>
  );
}
