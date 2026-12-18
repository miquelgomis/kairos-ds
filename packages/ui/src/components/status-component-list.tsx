"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import {
  formatUptime,
  groupUptime,
  isStatusGroup,
  lastDays,
  toDayRange,
  worstStatus,
  type StatusComponent,
  type StatusComponentGroup,
  type StatusListItem,
  type StatusPageLabelsInput,
} from "../lib/status-page.ts";
import { useStatusPageLabels } from "./status-page-provider.tsx";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "./accordion.tsx";
import { useLocale } from "./locale-provider.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.tsx";
import { StatusLabel } from "./status-legend.tsx";
import { UptimeBar, type UptimeIncidentRef } from "./uptime-bar.tsx";

export interface StatusComponentListProps extends Omit<React.ComponentProps<"div">, "children" | "defaultValue" | "dir"> {
  /** Groups and loose components, in display order. */
  items: readonly StatusListItem[];
  /** Show uptime bars and percentages. Default true. */
  showUptime?: boolean;
  /** Days per bar strip. Default 90. */
  range?: number;
  /** Decimals of the percentages. Default 2 (Muvo shows 3). */
  precision?: number;
  /** Incidents the day cards can link to. */
  incidents?: readonly UptimeIncidentRef[];
  renderIncident?: (incident: UptimeIncidentRef) => React.ReactNode;
  /** Open groups (controlled). Default: groups with a component that is not operational. */
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** Leading icon per group or component id. Any source. */
  icons?: Record<string, React.ReactNode>;
  labels?: StatusPageLabelsInput;
  locale?: string;
}

/**
 * Services as a status page lists them: groups with their component count,
 * group uptime and worst state, that open to the components inside (each
 * with its state, its uptime and a 90-day strip). Groups with trouble start
 * open. Loose components sit between groups, as on a flat GitHub-style page.
 */
export function StatusComponentList({
  items,
  showUptime = true,
  range: rangeProp = 90,
  precision = 2,
  incidents,
  renderIncident,
  value,
  defaultValue,
  onValueChange,
  icons,
  labels: labelsProp,
  locale: localeProp,
  className,
  ...props
}: StatusComponentListProps) {
  const { locale } = useLocale(localeProp);
  const labels = useStatusPageLabels(labelsProp);
  // NaN, 0, negative or Infinity days fall back to the default range, for the bars and the group uptime alike.
  const range = toDayRange(rangeProp, 90);
  // Only on mount: groups do not jump open or shut while someone reads.
  const [initial] = React.useState(
    () => defaultValue ?? items.filter(isStatusGroup).filter((g) => worstStatus(g.components.map((c) => c.status)) !== "operational").map((g) => g.id),
  );
  const row = (c: StatusComponent, nested: boolean) => (
    <ComponentRow
      key={c.id}
      component={c}
      nested={nested}
      showUptime={showUptime}
      range={range}
      precision={precision}
      incidents={incidents}
      renderIncident={renderIncident}
      icon={icons?.[c.id]}
      labels={labelsProp}
      locale={locale}
    />
  );
  return (
    <Accordion
      type="multiple"
      data-slot="status-component-list"
      value={value}
      defaultValue={value ? undefined : initial}
      onValueChange={onValueChange}
      className={cn("overflow-hidden rounded-2xl border border-border bg-card text-card-foreground", className)}
      {...props}
    >
      {items.map((item) =>
        isStatusGroup(item) ? (
          <GroupItem key={item.id} group={item} showUptime={showUptime} range={range} precision={precision} icon={icons?.[item.id]} labels={labels} locale={locale}>
            {item.components.map((c) => row(c, true))}
          </GroupItem>
        ) : (
          <div key={item.id} className="border-b border-border last:border-b-0">
            {row(item, false)}
          </div>
        ),
      )}
    </Accordion>
  );
}

function GroupItem({
  group,
  showUptime,
  range,
  precision,
  icon,
  labels,
  locale,
  children,
}: {
  group: StatusComponentGroup;
  showUptime: boolean;
  range: number;
  precision: number;
  icon?: React.ReactNode;
  labels: ReturnType<typeof useStatusPageLabels>;
  locale: string;
  children: React.ReactNode;
}) {
  const status = worstStatus(group.components.map((c) => c.status));
  // Same window as the strips, so the numbers agree.
  const ratio = showUptime ? groupUptime(group.components.map((c) => (c.uptime ? { ...c, uptime: lastDays(c.uptime, range) } : c))) : null;
  return (
    <AccordionItem value={group.id} data-slot="status-group" data-status={status}>
      <AccordionTrigger startIcon={icon} className="px-5 hover:bg-accent/60 data-[state=open]:border-b data-[state=open]:border-border rounded-none">
        <span className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <span className="grid gap-0.5">
            <span data-slot="status-group-name" className="text-label">{group.name}</span>
            <span className="text-caption font-normal text-muted-foreground">
              {labels.components(group.components.length)}
              {ratio != null ? (
                <>
                  {" · "}
                  <span className="tabular-nums">{formatUptime(ratio, locale, precision)}</span> {labels.uptime}
                </>
              ) : null}
            </span>
          </span>
          <StatusLabel status={status} className="font-normal" />
        </span>
      </AccordionTrigger>
      <AccordionContent className="pb-0">
        <div className="divide-y divide-border">{children}</div>
      </AccordionContent>
    </AccordionItem>
  );
}

function ComponentRow({
  component: c,
  nested,
  showUptime,
  range,
  precision,
  incidents,
  renderIncident,
  icon,
  labels: labelsProp,
  locale,
}: {
  component: StatusComponent;
  nested: boolean;
  showUptime: boolean;
  range: number;
  precision: number;
  incidents?: readonly UptimeIncidentRef[];
  renderIncident?: (incident: UptimeIncidentRef) => React.ReactNode;
  icon?: React.ReactNode;
  labels?: StatusPageLabelsInput;
  locale: string;
}) {
  const labels = useStatusPageLabels(labelsProp);
  const withBar = showUptime && c.showUptime !== false && c.uptime?.length;
  return (
    <div data-slot="status-component" data-status={c.status} className={cn("grid gap-3 px-5 py-4", nested && "bg-background/40")}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <div className="flex min-w-0 items-center gap-1.5">
          {icon ? (
            <span aria-hidden="true" className="flex shrink-0 items-center text-muted-foreground [&_svg]:size-4 [&_[data-icon]]:size-4">
              {icon}
            </span>
          ) : null}
          <span data-slot="status-component-name" className="truncate text-body-sm font-semibold">
            {c.name}
          </span>
          {c.thirdParty ? <span className="rounded-full border border-border px-2 text-caption text-muted-foreground">{labels.thirdParty}</span> : null}
          {c.description ? (
            <Popover>
              <PopoverTrigger
                data-slot="status-component-help"
                aria-label={labels.about(c.name)}
                className="grid size-6 shrink-0 place-content-center rounded-full text-caption font-semibold text-muted-foreground pressable hover:bg-accent hover:text-foreground focus-ring"
              >
                <span aria-hidden="true" className="grid size-4 place-content-center rounded-full border border-current text-[0.625rem] leading-none">
                  ?
                </span>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-64 p-3 text-body-sm">
                {c.description}
              </PopoverContent>
            </Popover>
          ) : null}
        </div>
        <div className="flex items-center gap-3">
          <StatusLabel status={c.status} labels={labelsProp} />
        </div>
      </div>
      {withBar ? (
        <UptimeBar
          days={c.uptime!}
          name={c.name}
          range={range}
          precision={precision}
          incidents={incidents}
          renderIncident={renderIncident}
          labels={labelsProp}
          locale={locale}
        />
      ) : null}
    </div>
  );
}
