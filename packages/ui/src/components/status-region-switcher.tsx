"use client";

import { sanitizeUrl } from "../lib/url.ts";
import * as React from "react";
import { cn } from "../lib/cn.ts";
import {
  type ComponentStatus,
  type StatusPageLabelsInput,
} from "../lib/status-page.ts";
import { useStatusPageLabels } from "./status-page-provider.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.tsx";
import { ComponentStatusGlyph } from "./status-legend.tsx";

export interface StatusRegion {
  id: string;
  label: string;
  /** The region's or product's worst state, shown as a glyph on its option. */
  status: ComponentStatus;
  /** Link to that page. With hrefs the switcher renders links; without, it calls onValueChange. */
  href?: string;
  /** Leading icon (a flag, a product mark). Any source. */
  icon?: React.ReactNode;
}

export interface StatusRegionSwitcherProps extends Omit<React.ComponentProps<"nav">, "onChange"> {
  regions: readonly StatusRegion[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** "auto" uses tabs up to `maxTabs` options and a select past it. Default "auto". */
  variant?: "auto" | "tabs" | "select";
  /** Default 5. */
  maxTabs?: number;
  /** Accessible name. Default "Status pages". */
  label?: string;
  labels?: StatusPageLabelsInput;
}

/**
 * Switch between regional or product status pages (AU, EU, JP, US; APIs,
 * ChatGPT, Codex). Each option carries its own worst-state glyph, so trouble
 * shows before you switch. Tabs when there are few, a select when many.
 */
export function StatusRegionSwitcher({
  regions,
  value: valueProp,
  defaultValue,
  onValueChange,
  variant = "auto",
  maxTabs = 5,
  label = "Status pages",
  labels: labelsProp,
  className,
  ...props
}: StatusRegionSwitcherProps) {
  const labels = useStatusPageLabels(labelsProp);
  const [inner, setInner] = React.useState(defaultValue ?? regions[0]?.id);
  const value = valueProp ?? inner;
  const choose = (id: string) => {
    if (valueProp === undefined) setInner(id);
    onValueChange?.(id);
  };
  const asSelect = variant === "select" || (variant === "auto" && regions.length > maxTabs);
  const glyph = (r: StatusRegion) => (
    <ComponentStatusGlyph status={r.status} label={r.status === "operational" ? undefined : labels.status[r.status]} className={cn("size-3.5", r.status === "operational" && "text-muted-foreground")} />
  );

  if (asSelect) {
    return (
      <nav data-slot="status-region-switcher" data-variant="select" aria-label={label} className={cn("w-full sm:w-64", className)} {...props}>
        <Select
          value={value}
          onValueChange={(id) => {
            choose(id);
            const href = regions.find((r) => r.id === id)?.href;
            const target = sanitizeUrl(href);
            if (target && typeof window !== "undefined") window.location.assign(target);
          }}
        >
          <SelectTrigger aria-label={label}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {regions.map((r) => (
              <SelectItem key={r.id} value={r.id} data-status={r.status}>
                <span className="inline-flex items-center gap-2">
                  {r.icon ? <span aria-hidden="true" className="flex [&_svg]:size-4">{r.icon}</span> : null}
                  {r.label}
                  {glyph(r)}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </nav>
    );
  }

  return (
    <nav data-slot="status-region-switcher" data-variant="tabs" aria-label={label} className={cn("-mx-1 overflow-x-auto px-1", className)} {...props}>
      <ul className="inline-flex w-max items-center gap-1 rounded-full border border-border bg-card p-1">
        {regions.map((r) => {
          const current = r.id === value;
          const cls = cn(
            "inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-body-sm font-semibold whitespace-nowrap pressable focus-ring",
            "[&_svg]:shrink-0 [&_[data-icon]]:size-4",
            current ? "bg-highlight text-highlight-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground",
          );
          const inner = (
            <>
              {r.icon ? <span aria-hidden="true" className="flex [&_svg]:size-4">{r.icon}</span> : null}
              {r.label}
              {glyph(r)}
            </>
          );
          // javascript:, data:, vbscript: and other schemes are dropped: that region becomes a button.
          const href = sanitizeUrl(r.href);
          return (
            <li key={r.id} data-status={r.status}>
              {href ? (
                <a href={href} aria-current={current ? "page" : undefined} className={cls} onClick={() => choose(r.id)}>
                  {inner}
                </a>
              ) : (
                <button type="button" aria-pressed={current} className={cls} onClick={() => choose(r.id)}>
                  {inner}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
