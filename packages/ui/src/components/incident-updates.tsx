"use client";

import * as React from "react";
import { BasicMarkdown } from "../lib/basic-markdown.tsx";
import { cn } from "../lib/cn.ts";
import { ArrowRightIcon } from "../lib/icons.tsx";
import {
  toMs,
  type IncidentUpdate,
  type StatusComponent,
  type StatusPageLabelsInput,
} from "../lib/status-page.ts";
import { useStatusPageLabels } from "./status-page-provider.tsx";
import { StatusTime } from "./incident-card.tsx";
import { useLocale } from "./locale-provider.tsx";
import { ComponentStatusGlyph, IncidentStageGlyph } from "./status-legend.tsx";

export interface IncidentUpdatesProps extends Omit<React.ComponentProps<"div">, "children"> {
  updates: readonly IncidentUpdate[];
  /** Components, to print names in "API requests → Partial outage". */
  components?: readonly Pick<StatusComponent, "id" | "name">[];
  /** Pinned above the updates once published: markdown, or your own node. */
  postmortem?: React.ReactNode;
  /** Default "newest" first, as status pages read. */
  order?: "newest" | "oldest";
  /** Render a body yourself (default: `renderMarkdown(update.body)`). */
  renderBody?: (update: IncidentUpdate) => React.ReactNode;
  /**
   * Renders Markdown bodies and a string postmortem. The default covers
   * paragraphs, lists, bold, italic, code and links with no dependency; for
   * full Markdown pass `(md) => <Markdown>{md}</Markdown>` from `@kairos-ds/ui/code`.
   */
  renderMarkdown?: (source: string) => React.ReactNode;
  labels?: StatusPageLabelsInput;
  locale?: string;
}

/**
 * The record of one incident: each update with its stage as glyph and word,
 * the time in the viewer's zone (UTC on hover), a markdown body and the
 * components it changed. A postmortem, once written, is pinned on top.
 */
export function IncidentUpdates({
  updates,
  components = [],
  postmortem,
  order = "newest",
  renderBody,
  renderMarkdown = (source) => <BasicMarkdown className="text-body-sm">{source}</BasicMarkdown>,
  labels: labelsProp,
  locale: localeProp,
  className,
  ...props
}: IncidentUpdatesProps) {
  const { locale } = useLocale(localeProp);
  const labels = useStatusPageLabels(labelsProp);
  const names = new Map(components.map((c) => [c.id, c.name]));
  const sorted = [...updates].sort((a, b) => (order === "newest" ? toMs(b.at) - toMs(a.at) : toMs(a.at) - toMs(b.at)));

  return (
    <div data-slot="incident-updates" className={cn("grid gap-6", className)} {...props}>
      {postmortem ? (
        <section data-slot="incident-updates-postmortem" aria-label={labels.postmortem} className="grid gap-2 rounded-xl border border-border bg-background p-4">
          <h3 className="font-display text-heading-4">{labels.postmortem}</h3>
          {typeof postmortem === "string" ? renderMarkdown(postmortem) : postmortem}
        </section>
      ) : null}
      <ol data-slot="incident-updates-list" className="grid">
        {sorted.map((u, i) => (
          <li
            key={u.id ?? `${u.status}-${toMs(u.at)}-${i}`}
            data-slot="incident-update"
            data-stage={u.status}
            className={cn(
              "relative grid grid-cols-[1.25rem_1fr] gap-x-3 pb-6 last:pb-0",
              // the rail, behind the glyphs
              "before:absolute before:start-[calc(0.625rem-0.5px)] before:top-6 before:bottom-1 before:w-px before:bg-rule last:before:hidden",
            )}
          >
            <span className="relative z-10 grid size-5 place-content-center rounded-full bg-card">
              <IncidentStageGlyph stage={u.status} />
            </span>
            <div className="grid min-w-0 gap-1.5">
              <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span data-slot="incident-update-stage" className="text-label">
                  {labels.stage[u.status]}
                </span>
                <StatusTime date={u.at} locale={locale} className="text-caption text-muted-foreground" />
              </p>
              <div data-slot="incident-update-body" className="max-w-[65ch] text-body-sm text-pretty">
                {renderBody ? renderBody(u) : renderMarkdown(u.body)}
              </div>
              {u.affected?.length ? (
                <ul data-slot="incident-update-changes" className="grid gap-1 text-caption text-muted-foreground">
                  {u.affected.map((a) => (
                    <li key={a.componentId} className="flex flex-wrap items-center gap-1.5">
                      <span className="text-foreground">{names.get(a.componentId) ?? a.componentId}</span>
                      <ArrowRightIcon aria-hidden="true" className="size-3 rtl:rotate-180" />
                      <ComponentStatusGlyph status={a.status} className="size-3.5" />
                      <span className="text-foreground">{labels.status[a.status]}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
