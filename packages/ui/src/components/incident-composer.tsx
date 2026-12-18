"use client";

import * as React from "react";
import { BasicMarkdown } from "../lib/basic-markdown.tsx";
import { cn } from "../lib/cn.ts";
import { formatList, formatNumber } from "../lib/format.ts";
import {
  componentStatuses,
  flattenComponents,
  impactToStatus,
  incidentImpacts,
  isStatusGroup,
  statusToImpact,
  worstStatus,
  type AffectedComponent,
  type ComponentStatus,
  type Incident,
  type IncidentImpact,
  type IncidentStage,
  type StatusComponent,
  type StatusListItem,
  type StatusPageLabelsInput,
} from "../lib/status-page.ts";
import { useStatusPageLabels } from "./status-page-provider.tsx";
import { Button } from "./button.tsx";
import { Checkbox } from "./checkbox.tsx";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.tsx";
import { IncidentCard } from "./incident-card.tsx";
import { Input } from "./input.tsx";
import { useLocale } from "./locale-provider.tsx";
import { MaintenanceNotice } from "./maintenance-notice.tsx";
import { useHydratedNow } from "./relative-time.tsx";
import { SegmentedControl, SegmentedControlItem } from "./segmented-control.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.tsx";
import { ComponentStatusGlyph, IncidentStageGlyph } from "./status-legend.tsx";
import { Switch } from "./switch.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs.tsx";
import { Textarea } from "./textarea.tsx";

export interface IncidentDraft {
  kind: "incident" | "maintenance";
  /** Set when updating an existing incident. */
  id?: string;
  title: string;
  impact: IncidentImpact;
  stage: IncidentStage;
  /** Markdown. */
  message: string;
  affected: AffectedComponent[];
  notify: boolean;
  /** Back-dated post time, as typed (local "2026-12-14T09:30"). Empty means now. */
  postedAt?: string;
  /** Maintenance window, local datetime strings. */
  scheduledFor?: string;
  scheduledUntil?: string;
  autoStart?: boolean;
  autoComplete?: boolean;
  /** On resolve: set every affected component back to operational. */
  restoreComponents?: boolean;
}

export const defaultIncidentTemplates: Record<IncidentStage, string> = {
  investigating: "We are looking into reports of **errors and slow responses**. We will post an update within 30 minutes.",
  identified: "We found the cause: _describe it in one sentence_. A fix is being rolled out.",
  monitoring: "A fix is live and error rates are back to normal. We are watching to make sure it holds.",
  update: "We are still working on this. Next update within 30 minutes.",
  resolved: "This incident is resolved. Everything has worked normally since _time_. We will publish a postmortem.",
};

/** The composer's own words; the shared status words come from StatusPageLabels. */
export interface IncidentComposerLabels {
  type: string;
  incident: string;
  maintenance: string;
  title: string;
  titlePlaceholder: Record<"incident" | "maintenance", string>;
  impact: string;
  stage: string;
  window: string;
  starts: string;
  ends: string;
  autoStart: string;
  autoStartHint: string;
  autoComplete: string;
  autoCompleteHint: string;
  affectedComponents: string;
  /** "3 components of 12"; receives labels.components(count) already worded. */
  selectedOf: (components: string, total: number) => string;
  noneSelected: string;
  message: string;
  /** Button that fills the message; receives the stage name. */
  useTemplate: (stage: string) => string;
  write: string;
  preview: string;
  messagePlaceholder: string;
  emptyPreview: string;
  markdownHint: string;
  /** Receives labels.components(count), or null when none are chosen. */
  restore: (components: string | null) => string;
  draftPostmortem: string;
  postedAt: string;
  postedAtHint: string;
  notify: string;
  /** Hint under notify: the formatted list of subscriber counts, or null without counts. */
  notifyHint: (counts: string | null) => string;
  /** Channel names in the subscriber count list. */
  channels: Record<"email" | "sms" | "webhook" | "slack", string>;
  submit: Record<"create" | "update" | "resolve" | "maintenance", string>;
  resolve: string;
  cancel: string;
  publicPreview: string;
  previewHeading: string;
  untitled: Record<"incident" | "maintenance", string>;
  messageFallback: string;
  newStatus: (component: string) => string;
  notAffected: string;
  /** submit: shown when onSubmit rejects; the draft stays in the form. */
  errors: Record<"title" | "message" | "window" | "windowOrder" | "submit", string>;
}

export const defaultIncidentComposerLabels: IncidentComposerLabels = {
  type: "Type",
  incident: "Incident",
  maintenance: "Maintenance",
  title: "Title",
  titlePlaceholder: { incident: "Slow checkout in Europe", maintenance: "Database upgrade" },
  impact: "Impact",
  stage: "Stage",
  window: "Window",
  starts: "Starts",
  ends: "Ends",
  autoStart: "Start automatically",
  autoStartHint: "Components switch to maintenance when the window opens.",
  autoComplete: "Complete automatically",
  autoCompleteHint: "Components go back to operational when it closes.",
  affectedComponents: "Affected components",
  selectedOf: (components, total) => `${components} of ${total}`,
  noneSelected: "None selected. The incident shows without component changes.",
  message: "Message",
  useTemplate: (stage) => `Use the ${stage.toLowerCase()} template`,
  write: "Write",
  preview: "Preview",
  messagePlaceholder: "What do people see, and what are you doing about it?",
  emptyPreview: "Nothing to preview yet.",
  markdownHint: "Markdown: **bold**, _italic_, [links](https://example.com), lists.",
  restore: (components) => `Set ${components ?? "all affected components"} back to operational`,
  draftPostmortem: "Draft a postmortem",
  postedAt: "Posted at",
  postedAtHint: "Leave empty to post now. Back-date to record when it really started.",
  notify: "Notify subscribers",
  notifyHint: (counts) => (counts ? `${counts}.` : "Everyone subscribed to these components."),
  channels: { email: "email", sms: "SMS", webhook: "webhook", slack: "slack" },
  submit: { create: "Create incident", update: "Post update", resolve: "Resolve incident", maintenance: "Schedule maintenance" },
  resolve: "Resolve…",
  cancel: "Cancel",
  publicPreview: "Public preview",
  previewHeading: "How it reads on the status page",
  untitled: { incident: "Untitled incident", maintenance: "Untitled maintenance" },
  messageFallback: "Your message appears here.",
  newStatus: (component) => `New status for ${component}`,
  notAffected: "Not affected",
  errors: {
    title: "Give the incident a title people will recognise.",
    message: "Write what people see and what you are doing about it.",
    window: "Set when the window starts and ends.",
    windowOrder: "The window has to end after it starts.",
    submit: "Could not publish. Your draft is still here: try again.",
  },
};

export type IncidentComposerLabelsInput = Partial<Omit<IncidentComposerLabels, "titlePlaceholder" | "channels" | "submit" | "untitled" | "errors">> & {
  titlePlaceholder?: Partial<IncidentComposerLabels["titlePlaceholder"]>;
  channels?: Partial<IncidentComposerLabels["channels"]>;
  submit?: Partial<IncidentComposerLabels["submit"]>;
  untitled?: Partial<IncidentComposerLabels["untitled"]>;
  errors?: Partial<IncidentComposerLabels["errors"]>;
};

function mergeComposerLabels(input?: IncidentComposerLabelsInput): IncidentComposerLabels {
  const d = defaultIncidentComposerLabels;
  if (!input) return d;
  return {
    ...d,
    ...input,
    titlePlaceholder: { ...d.titlePlaceholder, ...input.titlePlaceholder },
    channels: { ...d.channels, ...input.channels },
    submit: { ...d.submit, ...input.submit },
    untitled: { ...d.untitled, ...input.untitled },
    errors: { ...d.errors, ...input.errors },
  };
}

export interface IncidentComposerProps extends Omit<React.ComponentProps<"form">, "onSubmit"> {
  components: readonly StatusListItem[];
  /** Updating an incident that already exists: pre-fills title, impact, components and stage. */
  incident?: Incident;
  /** Start on "incident" or "maintenance". Default "incident". */
  defaultKind?: "incident" | "maintenance";
  /** Saved messages per stage. Default: short, plain ones. */
  templates?: Partial<Record<IncidentStage, string>>;
  /** Subscribers per channel, for the notify switch. */
  subscriberCounts?: Partial<Record<"email" | "sms" | "webhook" | "slack", number>>;
  onSubmit?: (draft: IncidentDraft) => Promise<void> | void;
  onCancel?: () => void;
  /** Offered when resolving. */
  onDraftPostmortem?: () => void;
  /** Status words (shared with the public components) plus `composer`, the form's own words. */
  labels?: StatusPageLabelsInput & { composer?: IncidentComposerLabelsInput };
  /**
   * Renders the message preview. The default covers paragraphs, lists, bold,
   * italic, code and links with no dependency; for full Markdown pass
   * `(md) => <Markdown>{md}</Markdown>` from `@kairos-ds/ui/code`.
   */
  renderMarkdown?: (source: string) => React.ReactNode;
}

const STAGES: readonly IncidentStage[] = ["investigating", "identified", "monitoring", "update", "resolved"];

/**
 * Post and update incidents and maintenance: title, impact, stage, the
 * affected components each with its new state, a markdown message with
 * preview and templates, notify subscribers, back-dating, and a live
 * preview of the public card. Resolving offers to set every affected
 * component back to operational and to draft a postmortem.
 */
export function IncidentComposer({
  components,
  incident,
  defaultKind = "incident",
  templates: templatesProp,
  subscriberCounts,
  onSubmit,
  onCancel,
  onDraftPostmortem,
  labels: labelsProp,
  renderMarkdown = (source) => <BasicMarkdown className="text-body-sm">{source}</BasicMarkdown>,
  className,
  ...props
}: IncidentComposerProps) {
  const { locale } = useLocale();
  const labels = useStatusPageLabels(labelsProp);
  const t = mergeComposerLabels(labelsProp?.composer);
  const templates = { ...defaultIncidentTemplates, ...templatesProp };
  const flat = flattenComponents(components);
  const editing = !!incident;
  const [kind, setKind] = React.useState<"incident" | "maintenance">(editing ? "incident" : defaultKind);
  const [title, setTitle] = React.useState(incident?.title ?? "");
  const [impact, setImpact] = React.useState<IncidentImpact>(incident?.impact ?? "minor");
  const [impactTouched, setImpactTouched] = React.useState(editing);
  const [stage, setStage] = React.useState<IncidentStage>(editing ? "update" : "investigating");
  const [message, setMessage] = React.useState("");
  const [affected, setAffected] = React.useState<Map<string, ComponentStatus>>(() => new Map((incident?.affected ?? []).map((a) => [a.componentId, a.status])));
  const [notify, setNotify] = React.useState(true);
  const [postedAt, setPostedAt] = React.useState("");
  const [from, setFrom] = React.useState("");
  const [until, setUntil] = React.useState("");
  const [autoStart, setAutoStart] = React.useState(true);
  const [autoComplete, setAutoComplete] = React.useState(true);
  const [restore, setRestore] = React.useState(true);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [pending, setPending] = React.useState(false);
  // "Now" for the preview, read once after hydration: the server render reads no clock (Next.js
  // cannot prerender one that does), so the preview appears once it is known.
  const clock = useHydratedNow();
  const now = clock ?? 0;

  // Until someone picks an impact, it follows the worst component state chosen.
  const [impactFollows, setImpactFollows] = React.useState<Map<string, ComponentStatus> | null>(null);
  if (!impactTouched && affected.size && impactFollows !== affected) {
    setImpactFollows(affected);
    setImpact(statusToImpact(worstStatus(affected.values())) === "none" ? "minor" : statusToImpact(worstStatus(affected.values())));
  }

  const toggle = (id: string, on: boolean) =>
    setAffected((prev) => {
      const next = new Map(prev);
      if (on) next.set(id, next.get(id) ?? (kind === "maintenance" ? "maintenance" : "degraded"));
      else next.delete(id);
      return next;
    });
  const setStatus = (id: string, s: ComponentStatus) => setAffected((prev) => new Map(prev).set(id, s));

  const affectedList: AffectedComponent[] = [...affected.entries()].map(([componentId, status]) => ({
    componentId,
    status: stage === "resolved" && restore ? "operational" : status,
  }));

  const validate = () => {
    const e: Record<string, string> = {};
    if (!title.trim()) e.title = t.errors.title;
    if (!message.trim()) e.message = t.errors.message;
    if (kind === "maintenance") {
      if (!from || !until) e.window = t.errors.window;
      else if (new Date(until) <= new Date(from)) e.window = t.errors.windowOrder;
    }
    return e;
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      const firstKey = Object.keys(e)[0];
      (event.currentTarget as HTMLFormElement).querySelector<HTMLElement>(`[data-field="${firstKey}"] input, [data-field="${firstKey}"] textarea`)?.focus();
      return;
    }
    setPending(true);
    try {
      // A rejected onSubmit (the server refused) keeps the draft and says so, instead of failing silently.
      await onSubmit?.({
        kind,
        id: incident?.id,
        title: title.trim(),
        impact,
        stage,
        message,
        affected: affectedList,
        notify,
        postedAt: postedAt || undefined,
        scheduledFor: kind === "maintenance" ? from : undefined,
        scheduledUntil: kind === "maintenance" ? until : undefined,
        autoStart: kind === "maintenance" ? autoStart : undefined,
        autoComplete: kind === "maintenance" ? autoComplete : undefined,
        restoreComponents: stage === "resolved" ? restore : undefined,
      });
    } catch {
      setErrors({ submit: t.errors.submit });
    } finally {
      setPending(false);
    }
  };

  const counts = subscriberCounts
    ? formatList(
        (Object.entries(subscriberCounts) as [string, number][]).filter(([, n]) => n > 0).map(([k, n]) => `${formatNumber(n, locale)} ${t.channels[k as keyof IncidentComposerLabels["channels"]] ?? k}`),
        locale,
      )
    : null;

  const previewIncident: Incident = {
    id: "preview",
    title: title.trim() || t.untitled.incident,
    impact,
    status: stage === "update" ? (incident?.status ?? "investigating") : stage,
    affected: affectedList,
    updates: [...(incident?.updates ?? []), { status: stage, body: message || t.messageFallback, at: postedAt ? new Date(postedAt).valueOf() : now }],
    startedAt: incident?.startedAt ?? (postedAt ? new Date(postedAt).valueOf() : now),
    resolvedAt: stage === "resolved" ? (postedAt ? new Date(postedAt).valueOf() : now) : null,
  };

  const statusOptions = componentStatuses.filter((s) => s !== "unknown" && (kind === "maintenance" || s !== "maintenance"));
  const submitLabel = kind === "maintenance" ? t.submit.maintenance : editing ? (stage === "resolved" ? t.submit.resolve : t.submit.update) : t.submit.create;

  return (
    <form data-slot="incident-composer" data-kind={kind} noValidate onSubmit={submit} className={cn("@container", className)} {...props}>
      <div className="grid gap-6 @4xl:grid-cols-[minmax(0,1fr)_22rem] @4xl:items-start">
      <div className="grid min-w-0 gap-5">
        {!editing ? (
          <SegmentedControl aria-label={t.type} value={kind} onValueChange={(v) => setKind(v as typeof kind)} className="w-fit">
            <SegmentedControlItem value="incident">{t.incident}</SegmentedControlItem>
            <SegmentedControlItem value="maintenance">{t.maintenance}</SegmentedControlItem>
          </SegmentedControl>
        ) : null}

        <Field invalid={!!errors.title} data-field="title">
          <FieldLabel>{t.title}</FieldLabel>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t.titlePlaceholder[kind]} />
          <FieldError>{errors.title}</FieldError>
        </Field>

        {clock === null ? null : kind === "incident" ? (
          <div className="grid gap-4 @xl:grid-cols-2">
            <Field>
              <FieldLabel>{t.impact}</FieldLabel>
              <Select
                value={impact}
                onValueChange={(v) => {
                  setImpact(v as IncidentImpact);
                  setImpactTouched(true);
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {incidentImpacts.map((i) => (
                    <SelectItem key={i} value={i}>
                      <span className="inline-flex items-center gap-2">
                        <ComponentStatusGlyph status={impactToStatus(i)} />
                        {labels.impact[i]}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel>{t.stage}</FieldLabel>
              <Select value={stage} onValueChange={(v) => setStage(v as IncidentStage)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STAGES.filter((s) => editing || s !== "update").map((s) => (
                    <SelectItem key={s} value={s}>
                      <span className="inline-flex items-center gap-2">
                        <IncidentStageGlyph stage={s} />
                        {labels.stage[s]}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
        ) : (
          <fieldset data-field="window" className="grid gap-3">
            <legend className="mb-1.5 text-label">{t.window}</legend>
            <div className="grid gap-3 @xl:grid-cols-2">
              <Field invalid={!!errors.window}>
                <FieldLabel>{t.starts}</FieldLabel>
                <Input type="datetime-local" value={from} onChange={(e) => setFrom(e.target.value)} />
              </Field>
              <Field invalid={!!errors.window}>
                <FieldLabel>{t.ends}</FieldLabel>
                <Input type="datetime-local" value={until} onChange={(e) => setUntil(e.target.value)} />
              </Field>
            </div>
            {errors.window ? <p role="alert" className="text-body-sm font-medium text-destructive">{errors.window}</p> : null}
            <div className="grid gap-2">
              <SwitchRow checked={autoStart} onChange={setAutoStart} label={t.autoStart} hint={t.autoStartHint} />
              <SwitchRow checked={autoComplete} onChange={setAutoComplete} label={t.autoComplete} hint={t.autoCompleteHint} />
            </div>
          </fieldset>
        )}

        <fieldset data-slot="incident-composer-components" className="grid gap-2">
          <legend className="mb-1.5 text-label">{t.affectedComponents}</legend>
          <div className="divide-y divide-border rounded-xl border border-border bg-card">
            {components.map((item) =>
              isStatusGroup(item) ? (
                <div key={item.id} className="grid">
                  <p className="px-4 pt-3 pb-1 text-caption font-semibold text-muted-foreground">{item.name}</p>
                  {item.components.map((c) => (
                    <AffectedRow key={c.id} component={c} status={affected.get(c.id)} options={statusOptions} onToggle={toggle} onStatus={setStatus} labels={labels} text={t} />
                  ))}
                </div>
              ) : (
                <AffectedRow key={item.id} component={item} status={affected.get(item.id)} options={statusOptions} onToggle={toggle} onStatus={setStatus} labels={labels} text={t} />
              ),
            )}
          </div>
          <p className="text-caption text-muted-foreground">
            {affected.size ? t.selectedOf(labels.components(affected.size), flat.length) : t.noneSelected}
          </p>
        </fieldset>

        <Field invalid={!!errors.message} data-field="message">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <FieldLabel>{t.message}</FieldLabel>
            <Button type="button" variant="ghost" size="sm" onClick={() => setMessage(templates[stage])}>
              {t.useTemplate(labels.stage[stage])}
            </Button>
          </div>
          <Tabs defaultValue="write">
            <TabsList aria-label={t.message}>
              <TabsTrigger value="write">{t.write}</TabsTrigger>
              <TabsTrigger value="preview">{t.preview}</TabsTrigger>
            </TabsList>
            <TabsContent value="write">
              <Textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={6} placeholder={t.messagePlaceholder} aria-label={t.message} />
            </TabsContent>
            <TabsContent value="preview" className="min-h-36 rounded-lg border border-border bg-background p-3">
              {message.trim() ? renderMarkdown(message) : <p className="text-body-sm text-muted-foreground">{t.emptyPreview}</p>}
            </TabsContent>
          </Tabs>
          <FieldDescription>{t.markdownHint}</FieldDescription>
          <FieldError>{errors.message}</FieldError>
        </Field>

        {stage === "resolved" && kind === "incident" ? (
          <div data-slot="incident-composer-resolve" className="grid gap-3 rounded-xl border border-border bg-background p-4 animate-snap-in">
            <label className="flex items-start gap-2.5 text-body-sm">
              <Checkbox checked={restore} onCheckedChange={(v) => setRestore(v === true)} className="mt-0.5" />
              <span>{t.restore(affected.size ? labels.components(affected.size) : null)}</span>
            </label>
            {onDraftPostmortem ? (
              <Button type="button" variant="outline" size="sm" className="w-fit" onClick={onDraftPostmortem}>
                {t.draftPostmortem}
              </Button>
            ) : null}
          </div>
        ) : null}

        <div className="grid gap-4 @xl:grid-cols-2">
          <Field>
            <FieldLabel>{t.postedAt}</FieldLabel>
            <Input type="datetime-local" value={postedAt} onChange={(e) => setPostedAt(e.target.value)} />
            <FieldDescription>{t.postedAtHint}</FieldDescription>
          </Field>
          <div className="grid content-start gap-1.5">
            <SwitchRow checked={notify} onChange={setNotify} label={t.notify} hint={t.notifyHint(counts)} />
          </div>
        </div>

        {errors.submit ? (
          <p role="alert" data-slot="incident-composer-submit-error" className="text-body-sm font-medium text-destructive">
            {errors.submit}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" pending={pending}>
            {submitLabel}
          </Button>
          {editing && stage !== "resolved" ? (
            <Button type="button" variant="outline" onClick={() => setStage("resolved")}>
              {t.resolve}
            </Button>
          ) : null}
          {onCancel ? (
            <Button type="button" variant="ghost" onClick={onCancel}>
              {t.cancel}
            </Button>
          ) : null}
        </div>
      </div>

      <aside data-slot="incident-composer-preview" aria-label={t.publicPreview} className="grid min-w-0 gap-2 @4xl:sticky @4xl:top-4">
        <p className="text-overline text-muted-foreground">{t.previewHeading}</p>
        {clock === null ? null : kind === "incident" ? (
          <IncidentCard incident={previewIncident} components={flat} now={now} labels={labelsProp} />
        ) : (
          <MaintenanceNotice
            now={now}
            calendar={false}
            components={flat}
            labels={labelsProp}
            maintenance={{
              id: "preview",
              title: title.trim() || t.untitled.maintenance,
              body: message,
              scheduledFor: from ? new Date(from).valueOf() : now + 86_400_000,
              scheduledUntil: until ? new Date(until).valueOf() : now + 90_000_000,
              status: "scheduled",
              affected: affectedList,
            }}
          />
        )}
      </aside>
      </div>
    </form>
  );
}

function SwitchRow({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  const id = React.useId();
  return (
    <div className="flex items-start gap-3">
      <Switch id={id} checked={checked} onCheckedChange={onChange} aria-describedby={hint ? `${id}-hint` : undefined} className="mt-0.5" />
      <div className="grid gap-0.5">
        <label htmlFor={id} className="text-label">
          {label}
        </label>
        {hint ? (
          <p id={`${id}-hint`} className="text-caption text-muted-foreground">
            {hint}
          </p>
        ) : null}
      </div>
    </div>
  );
}

function AffectedRow({
  component: c,
  status,
  options,
  onToggle,
  onStatus,
  labels,
  text,
}: {
  component: StatusComponent;
  status: ComponentStatus | undefined;
  options: readonly ComponentStatus[];
  onToggle: (id: string, on: boolean) => void;
  onStatus: (id: string, s: ComponentStatus) => void;
  labels: ReturnType<typeof useStatusPageLabels>;
  text: IncidentComposerLabels;
}) {
  const id = React.useId();
  const on = status !== undefined;
  return (
    <div data-slot="incident-composer-component" data-state={on ? "checked" : "unchecked"} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5">
      <Checkbox id={id} checked={on} onCheckedChange={(v) => onToggle(c.id, v === true)} />
      <label htmlFor={id} className="min-w-0 flex-1 truncate text-body-sm">
        {c.name}
      </label>
      {on ? (
        <Select value={status} onValueChange={(v) => onStatus(c.id, v as ComponentStatus)}>
          <SelectTrigger aria-label={text.newStatus(c.name)} className="h-8 w-full @xl:w-52">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {options.map((s) => (
              <SelectItem key={s} value={s}>
                <span className="inline-flex items-center gap-2">
                  <ComponentStatusGlyph status={s} />
                  {labels.status[s]}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        <span className="text-caption text-muted-foreground">{text.notAffected}</span>
      )}
    </div>
  );
}
