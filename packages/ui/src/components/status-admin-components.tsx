"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { ArrowDownIcon, ArrowUpIcon, ChevronDownIcon, PlusIcon, TrashIcon } from "../lib/icons.tsx";
import {
  componentStatuses,
  isStatusGroup,
  type ComponentStatus,
  type StatusComponent,
  type StatusComponentGroup,
  type StatusListItem,
  type StatusPageLabelsInput,
} from "../lib/status-page.ts";
import { useStatusPageLabels } from "./status-page-provider.tsx";
import { Button } from "./button.tsx";
import { Input } from "./input.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.tsx";
import { ComponentStatusGlyph } from "./status-legend.tsx";
import { Switch } from "./switch.tsx";

export interface StatusAdminComponentsProps extends Omit<React.ComponentProps<"div">, "onChange" | "defaultValue"> {
  /** Groups and loose components in display order (controlled). */
  items?: readonly StatusListItem[];
  defaultItems?: readonly StatusListItem[];
  onItemsChange?: (items: StatusListItem[]) => void;
  /** Makes ids for new rows. Default a random id. */
  createId?: () => string;
  /** Links a component to its monitor (shown in details). */
  renderMonitor?: (component: StatusComponent) => React.ReactNode;
  /** Status words (shared with the public components) plus `admin`, this list's own words. */
  labels?: StatusPageLabelsInput & { admin?: Partial<StatusAdminComponentsLabels> };
}

export interface StatusAdminComponentsLabels {
  /** Announced after a move: name and direction. */
  moved: (name: string, direction: "up" | "down") => string;
  removed: (name: string) => string;
  newComponent: string;
  newGroup: string;
  groupName: string;
  componentName: string;
  addComponent: string;
  addGroup: string;
  addUngrouped: string;
  moveUp: (name: string) => string;
  moveDown: (name: string) => string;
  manual: string;
  handBack: string;
  fromMonitors: string;
  statusOf: (name: string) => string;
  detailsFor: (name: string) => string;
  description: string;
  descriptionPlaceholder: string;
  showUptime: string;
  remove: (name: string) => string;
}

export const defaultStatusAdminComponentsLabels: StatusAdminComponentsLabels = {
  moved: (name, direction) => `${name} moved ${direction}.`,
  removed: (name) => `${name} removed.`,
  newComponent: "New component",
  newGroup: "New group",
  groupName: "Group name",
  componentName: "Component name",
  addComponent: "Add component",
  addGroup: "Add group",
  addUngrouped: "Add component without a group",
  moveUp: (name) => `Move ${name} up`,
  moveDown: (name) => `Move ${name} down`,
  manual: "Set by hand",
  handBack: "Hand the status back to monitors",
  fromMonitors: "From monitors",
  statusOf: (name) => `Status of ${name}`,
  detailsFor: (name) => `Details for ${name}`,
  description: "Description",
  descriptionPlaceholder: "What this covers, in one line",
  showUptime: "Show uptime",
  remove: (name) => `Remove ${name}`,
};

type Path = { group?: number; index: number };

function randomId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10);
}

function move<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item!);
  return next;
}

/**
 * The admin list behind a status page: groups and components to rename,
 * reorder, describe, mark as third party, hide from uptime, link to a
 * monitor, and set a status by hand (which wins over monitors until you hand
 * it back).
 */
export function StatusAdminComponents({ items: itemsProp, defaultItems = [], onItemsChange, createId = randomId, renderMonitor, labels: labelsProp, className, ...props }: StatusAdminComponentsProps) {
  const labels = useStatusPageLabels(labelsProp);
  const t = { ...defaultStatusAdminComponentsLabels, ...labelsProp?.admin };
  const [inner, setInner] = React.useState<StatusListItem[]>(() => [...defaultItems]);
  const items = (itemsProp as StatusListItem[] | undefined) ?? inner;
  const rootRef = React.useRef<HTMLDivElement>(null);
  const commit = (next: StatusListItem[]) => {
    if (itemsProp === undefined) setInner(next);
    onItemsChange?.(next);
  };

  const updateComponent = (path: Path, patch: Partial<StatusComponent>) => {
    commit(
      items.map((item, i) => {
        if (path.group === undefined) return i === path.index ? { ...(item as StatusComponent), ...patch } : item;
        if (i !== path.group) return item;
        const g = item as StatusComponentGroup;
        return { ...g, components: g.components.map((c, j) => (j === path.index ? { ...c, ...patch } : c)) };
      }),
    );
  };
  const moveComponent = (path: Path, by: number, name: string) => {
    if (path.group === undefined) {
      commit(move(items, path.index, path.index + by));
    } else {
      commit(items.map((item, i) => (i === path.group ? { ...(item as StatusComponentGroup), components: move((item as StatusComponentGroup).components, path.index, path.index + by) } : item)));
    }
    announce(t.moved(name, by < 0 ? "up" : "down"));
    requestAnimationFrame(() => rootRef.current?.querySelector<HTMLElement>(`[data-move="${path.group ?? "root"}-${path.index + by}-${by < 0 ? "up" : "down"}"]`)?.focus());
  };
  const removeComponent = (path: Path, name: string) => {
    if (path.group === undefined) commit(items.filter((_, i) => i !== path.index));
    else commit(items.map((item, i) => (i === path.group ? { ...(item as StatusComponentGroup), components: (item as StatusComponentGroup).components.filter((_, j) => j !== path.index) } : item)));
    announce(t.removed(name));
  };
  const addComponent = (group?: number) => {
    const c: StatusComponent = { id: createId(), name: t.newComponent, status: "operational" };
    if (group === undefined) commit([...items, c]);
    else commit(items.map((item, i) => (i === group ? { ...(item as StatusComponentGroup), components: [...(item as StatusComponentGroup).components, c] } : item)));
    requestAnimationFrame(() => rootRef.current?.querySelector<HTMLInputElement>(`[data-component-id="${c.id}"] input[data-slot=input]`)?.select());
  };
  const addGroup = () => {
    const g: StatusComponentGroup = { id: createId(), name: t.newGroup, components: [] };
    commit([...items, g]);
    requestAnimationFrame(() => rootRef.current?.querySelector<HTMLInputElement>(`[data-group-id="${g.id}"] input`)?.select());
  };

  const row = (c: StatusComponent, path: Path, count: number) => (
    <AdminRow
      key={c.id}
      component={c}
      path={path}
      count={count}
      labels={labels}
      text={t}
      onChange={(patch) => updateComponent(path, patch)}
      onMove={(by) => moveComponent(path, by, c.name)}
      onRemove={() => removeComponent(path, c.name)}
      monitor={renderMonitor?.(c)}
    />
  );

  return (
    <div ref={rootRef} data-slot="status-admin-components" className={cn("@container grid gap-4", className)} {...props}>
      {items.map((item, gi) =>
        isStatusGroup(item) ? (
          <section key={item.id} data-slot="status-admin-group" data-group-id={item.id} aria-label={item.name} className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
              <MoveButtons
                text={t}
                label={item.name}
                first={gi === 0}
                last={gi === items.length - 1}
                id={`root-${gi}`}
                onMove={(by) => {
                  commit(move(items, gi, gi + by));
                  announce(t.moved(item.name, by < 0 ? "up" : "down"));
                }}
              />
              <Input
                aria-label={t.groupName}
                value={item.name}
                onChange={(e) => commit(items.map((x, i) => (i === gi ? { ...(x as StatusComponentGroup), name: e.target.value } : x)))}
                className="h-8 min-w-0 max-w-64 flex-1 border-transparent bg-transparent font-display text-heading-4 shadow-none hover:border-input"
              />
              <span className="text-caption text-muted-foreground">{labels.components(item.components.length)}</span>
            </div>
            <ul className="divide-y divide-border">{item.components.map((c, ci) => row(c, { group: gi, index: ci }, item.components.length))}</ul>
            <div className="border-t border-border px-4 py-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => addComponent(gi)}>
                <PlusIcon />
                {t.addComponent}
              </Button>
            </div>
          </section>
        ) : (
          <ul key={item.id} className="overflow-hidden rounded-2xl border border-border bg-card">
            {row(item, { index: gi }, items.length)}
          </ul>
        ),
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={addGroup}>
          <PlusIcon />
          {t.addGroup}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => addComponent()}>
          <PlusIcon />
          {t.addUngrouped}
        </Button>
      </div>
    </div>
  );
}

function MoveButtons({ text, label, first, last, id, onMove }: { text: StatusAdminComponentsLabels; label: string; first: boolean; last: boolean; id: string; onMove: (by: number) => void }) {
  const cls = "grid size-7 place-content-center rounded-full text-muted-foreground pressable hover:bg-accent hover:text-foreground focus-ring disabled:pointer-events-none disabled:opacity-30 [&_svg]:size-3.5";
  const [scope, index] = [id.slice(0, id.lastIndexOf("-")), Number(id.slice(id.lastIndexOf("-") + 1))];
  return (
    <span className="flex shrink-0 items-center">
      <button type="button" aria-label={text.moveUp(label)} disabled={first} data-move={`${scope}-${index}-up`} onClick={() => onMove(-1)} className={cls}>
        <ArrowUpIcon />
      </button>
      <button type="button" aria-label={text.moveDown(label)} disabled={last} data-move={`${scope}-${index}-down`} onClick={() => onMove(1)} className={cls}>
        <ArrowDownIcon />
      </button>
    </span>
  );
}

function AdminRow({
  component: c,
  path,
  count,
  labels,
  text: t,
  onChange,
  onMove,
  onRemove,
  monitor,
}: {
  component: StatusComponent;
  path: Path;
  count: number;
  labels: ReturnType<typeof useStatusPageLabels>;
  text: StatusAdminComponentsLabels;
  onChange: (patch: Partial<StatusComponent>) => void;
  onMove: (by: number) => void;
  onRemove: () => void;
  monitor?: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  const id = React.useId();
  return (
    <li data-slot="status-admin-component" data-component-id={c.id} data-status={c.status} data-manual={c.manual || undefined} className="grid grid-cols-[minmax(0,1fr)] gap-3 px-4 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <MoveButtons text={t} label={c.name} first={path.index === 0} last={path.index === count - 1} id={`${path.group ?? "root"}-${path.index}`} onMove={onMove} />
        <Input aria-label={t.componentName} value={c.name} onChange={(e) => onChange({ name: e.target.value })} className="h-8 min-w-0 flex-1 @2xl:max-w-72" />
        <div className="flex w-full min-w-0 items-center gap-2 @2xl:ms-auto @2xl:w-auto">
          {c.manual ? (
            <button
              type="button"
              onClick={() => onChange({ manual: false })}
              className="inline-flex h-6 shrink-0 items-center gap-1 rounded-full bg-highlight px-2 text-caption font-semibold text-highlight-foreground pressable focus-ring"
              title={t.handBack}
            >
              {t.manual}
              <span className="sr-only">. {t.handBack}</span>
              <span aria-hidden="true">×</span>
            </button>
          ) : (
            <span className="hidden shrink-0 text-caption text-muted-foreground @md:inline">{t.fromMonitors}</span>
          )}
          <Select value={c.status} onValueChange={(v) => onChange({ status: v as ComponentStatus, manual: true })}>
            <SelectTrigger aria-label={t.statusOf(c.name)} className="h-8 min-w-0 flex-1 @2xl:w-52 @2xl:flex-none">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {componentStatuses.map((s) => (
                <SelectItem key={s} value={s}>
                  <span className="inline-flex items-center gap-2">
                    <ComponentStatusGlyph status={s} />
                    {labels.status[s]}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={`${id}-details`}
            aria-label={t.detailsFor(c.name)}
            onClick={() => setOpen((v) => !v)}
            className="grid size-8 shrink-0 place-content-center rounded-full text-muted-foreground pressable hover:bg-accent hover:text-foreground focus-ring [&_svg]:size-4"
          >
            <ChevronDownIcon className={cn("transition-[rotate] motion-release", open && "rotate-180")} />
          </button>
        </div>
      </div>
      {open ? (
        <div id={`${id}-details`} data-slot="status-admin-details" className="grid gap-3 rounded-xl border border-border bg-background p-3 animate-snap-in @2xl:ms-16">
          <label className="grid gap-1.5">
            <span className="text-label">{t.description}</span>
            <Input value={c.description ?? ""} onChange={(e) => onChange({ description: e.target.value || undefined })} placeholder={t.descriptionPlaceholder} />
          </label>
          <div className="grid gap-2 @2xl:grid-cols-2">
            <ToggleRow label={t.showUptime} checked={c.showUptime !== false} onChange={(v) => onChange({ showUptime: v })} />
            <ToggleRow label={labels.thirdParty} checked={!!c.thirdParty} onChange={(v) => onChange({ thirdParty: v })} />
          </div>
          {monitor ? <div className="text-body-sm">{monitor}</div> : null}
          <Button type="button" variant="ghost" size="sm" className="w-fit text-destructive" onClick={onRemove}>
            <TrashIcon />
            {t.remove(c.name)}
          </Button>
        </div>
      ) : null}
    </li>
  );
}

function ToggleRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  const id = React.useId();
  return (
    <div className="flex items-center gap-2.5">
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
      <label htmlFor={id} className="text-body-sm">
        {label}
      </label>
    </div>
  );
}
