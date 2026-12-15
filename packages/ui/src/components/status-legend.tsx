"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import {
  componentStatuses,
  type ComponentStatus,
  type IncidentStage,
  type StatusPageLabelsInput,
} from "../lib/status-page.ts";
import { useStatusPageLabels } from "./status-page-provider.tsx";

/* -------------------------------------------------------------------------- */
/* Glyphs                                                                     */
/* -------------------------------------------------------------------------- */

export interface ComponentStatusGlyphProps extends Omit<React.ComponentProps<"svg">, "children"> {
  status: ComponentStatus;
  /** Text for assistive tech. Default: none (decorative), because a word always sits next to it. */
  label?: string;
}

/**
 * One shape per state, so the state reads without colour: an outlined check
 * (operational, ink), a filled dot with a dash (degraded), a half-filled
 * circle (partial outage), a filled cross (major outage), a clock
 * (maintenance) and a dashed question (no data). Colour is spent only on the
 * broken states, and always on a fill, never on text.
 */
export function ComponentStatusGlyph({ status, label, className, ...props }: ComponentStatusGlyphProps) {
  return (
    <svg
      data-slot="status-glyph"
      data-status={status}
      viewBox="0 0 16 16"
      width={16}
      height={16}
      fill="none"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      className={cn("size-4 shrink-0", className)}
      {...props}
    >
      {status === "operational" ? (
        <>
          <circle cx="8" cy="8" r="6.25" stroke="currentColor" />
          <path d="M5.4 8.2l1.8 1.8 3.5-3.7" stroke="currentColor" />
        </>
      ) : null}
      {status === "degraded" ? (
        <>
          <circle cx="8" cy="8" r="7" className="fill-warning" />
          <path d="M5 8h6" strokeWidth={1.75} className="stroke-warning-foreground" />
        </>
      ) : null}
      {status === "partial_outage" ? (
        <>
          <circle cx="8" cy="8" r="6.25" className="stroke-destructive" />
          <path d="M8 1.75a6.25 6.25 0 0 0 0 12.5z" className="fill-destructive stroke-destructive" />
        </>
      ) : null}
      {status === "major_outage" ? (
        <>
          <circle cx="8" cy="8" r="7" className="fill-destructive" />
          <path d="M5.75 5.75l4.5 4.5M10.25 5.75l-4.5 4.5" strokeWidth={1.75} className="stroke-destructive-foreground" />
        </>
      ) : null}
      {status === "maintenance" ? (
        <>
          <circle cx="8" cy="8" r="7" className="fill-info" />
          <path d="M8 4.75V8l2.1 1.4" strokeWidth={1.6} className="stroke-info-foreground" />
        </>
      ) : null}
      {status === "unknown" ? (
        <>
          <circle cx="8" cy="8" r="6.25" strokeDasharray="1.6 2.3" className="stroke-muted-foreground" />
          <path d="M6.6 6.4a1.45 1.45 0 1 1 2 1.35c-.4.18-.6.5-.6.9v.2M8 10.9h.01" className="stroke-muted-foreground" />
        </>
      ) : null}
    </svg>
  );
}

export interface IncidentStageGlyphProps extends Omit<React.ComponentProps<"svg">, "children"> {
  stage: IncidentStage;
  label?: string;
}

/** The stage of an incident as a shape: a lens (investigating), a target (identified), a pulse (monitoring), a dot (update), a check (resolved). */
export function IncidentStageGlyph({ stage, label, className, ...props }: IncidentStageGlyphProps) {
  return (
    <svg
      data-slot="incident-stage-glyph"
      data-stage={stage}
      viewBox="0 0 16 16"
      width={16}
      height={16}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      className={cn("size-4 shrink-0", stage === "resolved" && "text-success", className)}
      {...props}
    >
      {stage === "investigating" ? (
        <>
          <circle cx="7" cy="7" r="4.25" />
          <path d="M10.25 10.25L13.5 13.5" />
        </>
      ) : null}
      {stage === "identified" ? (
        <>
          <circle cx="8" cy="8" r="5.75" />
          <circle cx="8" cy="8" r="2.25" fill="currentColor" stroke="none" />
        </>
      ) : null}
      {stage === "monitoring" ? <path d="M1.75 8.5h2.5L6 5l3 6.5 1.75-3h3.5" /> : null}
      {stage === "update" ? (
        <>
          <circle cx="8" cy="8" r="5.75" />
          <path d="M8 7.25v3.5M8 5.25h.01" />
        </>
      ) : null}
      {stage === "resolved" ? (
        <>
          <circle cx="8" cy="8" r="5.75" />
          <path d="M5.5 8.25l1.75 1.75L10.5 6.5" />
        </>
      ) : null}
    </svg>
  );
}

/** Fill recipe for a day bar or a swatch. No data is a short stub, so it differs by shape too. */
export const statusBarClasses: Record<ComponentStatus, string> = {
  operational: "bg-foreground/35",
  degraded: "bg-warning",
  partial_outage: "bg-destructive/60",
  major_outage: "bg-destructive",
  maintenance: "bg-info",
  unknown: "bg-foreground/15",
};

/** Border recipe for a container that carries a state (the overall banner, an incident card). */
export const statusBorderClasses: Record<ComponentStatus, string> = {
  operational: "border-border",
  degraded: "border-warning",
  partial_outage: "border-destructive/60",
  major_outage: "border-destructive",
  maintenance: "border-info",
  unknown: "border-border border-dashed",
};

/* -------------------------------------------------------------------------- */
/* StatusLabel                                                                */
/* -------------------------------------------------------------------------- */

export interface StatusLabelProps extends React.ComponentProps<"span"> {
  status: ComponentStatus;
  /** Override the word. Default: the label for the state from StatusPageProvider. */
  children?: React.ReactNode;
  /** Glyph only, with the word kept for screen readers. */
  hideText?: boolean;
  labels?: StatusPageLabelsInput;
}

/** A state as glyph + word. The word stays in foreground: warning yellow is never text. */
export function StatusLabel({ status, children, hideText = false, labels: labelsProp, className, ...props }: StatusLabelProps) {
  const labels = useStatusPageLabels(labelsProp);
  const text = children ?? labels.status[status];
  return (
    <span
      data-slot="status-label"
      data-status={status}
      className={cn("inline-flex items-center gap-1.5 text-body-sm text-foreground", className)}
      {...props}
    >
      <ComponentStatusGlyph status={status} />
      <span data-slot="status-label-text" className={cn(hideText && "sr-only")}>
        {text}
      </span>
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* StatusLegend                                                               */
/* -------------------------------------------------------------------------- */

export interface StatusLegendProps extends React.ComponentProps<"ul"> {
  /** Which states to list. Default all six (No data last). */
  statuses?: readonly ComponentStatus[];
  /** Show a sample of the day bar next to each state. Default true. */
  swatches?: boolean;
  labels?: StatusPageLabelsInput;
}

const legendOrder: readonly ComponentStatus[] = ["operational", "degraded", "partial_outage", "major_outage", "maintenance", "unknown"];

/** The key to the bars and glyphs: every state with its shape, its bar and its word. */
export function StatusLegend({ statuses = legendOrder, swatches = true, labels: labelsProp, className, ...props }: StatusLegendProps) {
  const labels = useStatusPageLabels(labelsProp);
  return (
    <ul
      data-slot="status-legend"
      aria-label={labels.legend}
      className={cn("flex flex-wrap items-center gap-x-5 gap-y-2 text-caption text-muted-foreground", className)}
      {...props}
    >
      {statuses.filter((s) => componentStatuses.includes(s)).map((s) => (
        <li key={s} data-slot="status-legend-item" data-status={s} className="inline-flex items-center gap-1.5">
          {swatches ? (
            <span aria-hidden="true" data-slot="status-legend-swatch" className="flex h-4 w-1.5 items-end">
              <span className={cn("w-full rounded-full", statusBarClasses[s], s === "unknown" ? "h-1.5" : "h-full")} />
            </span>
          ) : null}
          <ComponentStatusGlyph status={s} className={s === "operational" ? "text-foreground" : undefined} />
          <span className="text-foreground">{s === "unknown" ? labels.status.unknown : labels.status[s]}</span>
        </li>
      ))}
    </ul>
  );
}
