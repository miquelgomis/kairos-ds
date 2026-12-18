"use client";

import type { ComponentType } from "react";
import { Preview } from "../_components/preview";
import * as agent from "./agent";
import * as core from "./core";
import { demos as overlays_nav } from "./overlays-nav";
import { demos as forms_inputs } from "./forms-inputs";
import { demos as data_display } from "./data-display";
import { demos as conversation } from "./conversation";
import { demos as execution_trust } from "./execution-trust";
import { demos as layout_type } from "./layout-type";
import { demos as commerce } from "./commerce";
import { demos as site_kit } from "./site-kit";
import { demos as dnd_files } from "./dnd-files";
import { demos as carousels } from "./carousels";
import { demos as integrations } from "./integrations";
import { demos as charts } from "./charts";
import { demos as status } from "./status";
import { demos as reviews } from "./reviews";
import { demos as editor } from "./editor";
import { demos as primitives } from "./primitives";
import { demos as booking } from "./booking";
import { demos as account } from "./account";
import { demos as celebration } from "./celebration";
import { demos as search } from "./search";
import { demos as email } from "./email";
import { demos as directory } from "./directory";
import { demos as geo_trust } from "./geo-trust";
import { demos as emoji } from "./emoji";
import { demos as forms_admin } from "./forms-admin";
import { demos as easter_egg } from "./easter-egg";

/** slug → demo. `timed` demos play out over a few seconds and get a Replay control. */
export const demos: Record<string, { Demo: ComponentType; timed?: boolean }> = {
  approval: { Demo: agent.ApprovalDemo, timed: true },
  "tool-call": { Demo: agent.ToolCallDemo, timed: true },
  "step-list": { Demo: agent.StepListDemo, timed: true },
  thinking: { Demo: agent.ThinkingDemo, timed: true },
  "streaming-text": { Demo: agent.StreamingTextDemo, timed: true },
  "usage-meter": { Demo: agent.UsageMeterDemo, timed: true },
  message: { Demo: agent.MessageDemo },
  "prompt-input": { Demo: agent.PromptInputDemo },
  "diff-view": { Demo: agent.DiffViewDemo },
  citation: { Demo: agent.CitationDemo },
  elapsed: { Demo: agent.ElapsedDemo },
  button: { Demo: core.ButtonDemo },
  badge: { Demo: core.BadgeDemo },
  card: { Demo: core.CardDemo },
  field: { Demo: core.FieldDemo },
  input: { Demo: core.InputDemo },
  "honeypot-field": { Demo: core.HoneypotFieldDemo },
  textarea: { Demo: core.TextareaDemo },
  kbd: { Demo: core.KbdDemo },
  separator: { Demo: core.SeparatorDemo },
  skeleton: { Demo: core.SkeletonDemo },
  checkbox: { Demo: core.CheckboxDemo },
  switch: { Demo: core.SwitchDemo },
  "radio-group": { Demo: core.RadioGroupDemo },
  select: { Demo: core.SelectDemo },
  dialog: { Demo: core.DialogDemo },
  tooltip: { Demo: core.TooltipDemo },
  popover: { Demo: core.PopoverDemo },
  "dropdown-menu": { Demo: core.DropdownMenuDemo },
  tabs: { Demo: core.TabsDemo },
  toast: { Demo: core.ToastDemo },
  ...overlays_nav,
  ...forms_inputs,
  ...data_display,
  ...conversation,
  ...execution_trust,
  ...layout_type,
  ...commerce,
  ...site_kit,
  ...dnd_files,
  ...carousels,
  ...integrations,
  ...charts,
  ...status,
  ...reviews,
  ...editor,
  ...primitives,
  ...booking,
  ...account,
  ...celebration,
  ...search,
  ...email,
  ...directory,
  ...geo_trust,
  ...emoji,
  ...forms_admin,
  ...easter_egg,
};

/**
 * Demos built around today's date or the current time (calendars, pickers,
 * bookings, delivery windows, trackers). The pages are prerendered at build
 * time, so "today" there is neither the reader's day nor in the reader's time
 * zone: these render after hydration.
 */
const clientOnlyDemos = new Set([
  "calendar",
  "date-picker",
  "date-range-picker",
  "date-time-picker",
  "delivery-estimate",
  "booking-calendar-timeline",
  "cancellation-policy",
  "reservation-card",
  "reservation-detail",
  "order-tracker",
  "process-tracker",
]);

/**
 * The demo for a component page. Looked up on the client: the area files are
 * client modules, so their `demos` records cannot be read from a server page.
 */
export function ComponentDemo({ slug, code, label }: { slug: string; code: string; label: string }) {
  const demo = demos[slug];
  if (!demo) return null;
  return (
    <div className="mt-10">
      <Preview code={code} timed={demo.timed} clientOnly={clientOnlyDemos.has(slug)} label={label}>
        <demo.Demo />
      </Preview>
    </div>
  );
}
