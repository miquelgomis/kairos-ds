"use client";

import * as React from "react";
import { Command as CommandPrimitive } from "cmdk";
import { Popover as PopoverPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { exitNonModalOnTab } from "../lib/popover-tab.ts";
import { CheckIcon, ChevronsUpDownIcon, SearchIcon } from "../lib/icons.tsx";
import { anchoredMotion, popoverSurface } from "../lib/surface.ts";
import { useLocale } from "./locale-provider.tsx";

export type ModelCapability = "vision" | "tools" | "reasoning" | "code" | "audio" | "files" | "web" | (string & {});

export interface ModelOption {
  id: string;
  name: string;
  /** Groups the list: "Anthropic", "Local"… */
  provider?: string;
  /** One line: what it is good at. */
  description?: string;
  capabilities?: readonly ModelCapability[];
  /** Context window in tokens. */
  context?: number;
  /** USD per million tokens. */
  cost?: { input: number; output: number };
  disabled?: boolean;
  /** Why it is unavailable, e.g. "Needs the Team plan". */
  disabledReason?: string;
  /**
   * A logo or icon from any source (SVG, icon font span with `data-icon`,
   * `<img>`), shown in the row and in the trigger. Decorative: the name is
   * always read.
   */
  icon?: React.ReactNode;
}

export interface ModelSelectorLabels {
  placeholder: string;
  search: string;
  /** Trigger name: "Model: Claude Sonnet". */
  trigger: (name: string) => string;
  /** Name of the panel. */
  panel: string;
  /** Name of the list. */
  list: string;
  empty: string;
  /** Badge text per capability; unknown ones show as given. */
  capabilities: Partial<Record<string, string>>;
  /** Read in the row: "200K context". */
  context: (tokens: string) => string;
  /** Read in the row: "$3 in, $15 out per million tokens". */
  cost: (input: string, output: string) => string;
  relativeCost: string;
  /** Footer: "In $3 / M". */
  input: (price: string) => string;
  output: (price: string) => string;
  /** Footer: "200K tokens of context". */
  contextFooter: (tokens: string) => string;
}

export const defaultModelSelectorLabels: ModelSelectorLabels = {
  placeholder: "Choose a model",
  search: "Search models",
  trigger: (name) => `Model: ${name}`,
  panel: "Choose a model",
  list: "Models",
  empty: "No model matches.",
  capabilities: { vision: "Vision", tools: "Tools", reasoning: "Reasoning", code: "Code", audio: "Audio", files: "Files", web: "Web" },
  context: (tokens) => `${tokens} context`,
  cost: (input, output) => `${input} in, ${output} out per million tokens`,
  relativeCost: "Relative cost",
  input: (price) => `In ${price} / M`,
  output: (price) => `Out ${price} / M`,
  contextFooter: (tokens) => `${tokens} tokens of context`,
};

const compactIn = (locale: string) => (n: number) => new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(n);
const money = (n: number) => `$${n < 1 ? n.toFixed(2) : n % 1 ? n.toFixed(2) : n}`;

/** A relative cost mark (one to four steps) from the output price, read with the exact price beside it. */
function costTier(cost: ModelOption["cost"]) {
  if (!cost) return 0;
  const p = cost.output;
  return p < 2 ? 1 : p < 10 ? 2 : p < 40 ? 3 : 4;
}

export interface ModelSelectorProps extends Omit<React.ComponentProps<typeof PopoverPrimitive.Root>, "children"> {
  models: readonly ModelOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Trigger text before a model is chosen. */
  placeholder?: string;
  searchPlaceholder?: string;
  /** Classes for the trigger button. */
  className?: string;
  /** Classes for the floating panel. */
  contentClassName?: string;
  /** Align the panel to the trigger. Default "start". */
  align?: "start" | "center" | "end";
  side?: "top" | "bottom";
  disabled?: boolean;
  /** Every string, for translation. placeholder and searchPlaceholder win over theirs. */
  labels?: Partial<ModelSelectorLabels>;
  /** BCP 47 locale for token counts ("200K"). Default: the nearest LocaleProvider. */
  locale?: string;
}

/**
 * Choose the model for the next turn. Search by name, provider or
 * capability; each row shows what the model can do and how much it can
 * hold, and the footer prices whichever row is active, so cost is known
 * before the choice, not after.
 */
export function ModelSelector({
  models,
  value: valueProp,
  defaultValue,
  onValueChange,
  placeholder: placeholderProp,
  searchPlaceholder: searchPlaceholderProp,
  labels: labelsProp,
  locale: localeProp,
  className,
  contentClassName,
  align = "start",
  side = "bottom",
  disabled,
  open: openProp,
  defaultOpen,
  onOpenChange,
  ...props
}: ModelSelectorProps) {
  const labels = {
    ...defaultModelSelectorLabels,
    ...labelsProp,
    capabilities: { ...defaultModelSelectorLabels.capabilities, ...labelsProp?.capabilities },
  };
  const placeholder = placeholderProp ?? labels.placeholder;
  const searchPlaceholder = searchPlaceholderProp ?? labels.search;
  const compact = compactIn(useLocale(localeProp).locale);
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue);
  const value = valueProp ?? uncontrolled;
  const [openState, setOpenState] = React.useState(defaultOpen ?? false);
  // Disabled while open (a form that starts sending): close, so nothing can still be picked.
  if (disabled && openState) setOpenState(false);
  const open = !disabled && (openProp ?? openState);
  const setOpen = (next: boolean) => {
    setOpenState(next);
    onOpenChange?.(next);
  };
  const [active, setActive] = React.useState(value ?? "");
  const selected = models.find((m) => m.id === value);
  const highlighted = models.find((m) => m.id === active) ?? selected;

  const groups = React.useMemo(() => {
    const map = new Map<string, ModelOption[]>();
    for (const m of models) {
      const key = m.provider ?? "";
      map.set(key, [...(map.get(key) ?? []), m]);
    }
    return [...map];
  }, [models]);

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen} {...props}>
      <PopoverPrimitive.Trigger
        data-slot="model-selector-trigger"
        data-state={open ? "open" : "closed"}
        disabled={disabled}
        aria-label={labels.trigger(selected?.name ?? placeholder)}
        className={cn(
          "inline-flex h-8 max-w-full items-center gap-2 rounded-full px-3 text-label text-foreground",
          "pressable hover:bg-accent hover:text-accent-foreground data-[state=open]:bg-accent",
          "focus-ring disabled:pointer-events-none disabled:opacity-50",
          "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4 [&_img]:size-4",
          className,
        )}
      >
        {selected?.icon ? <span aria-hidden="true" data-slot="model-selector-icon" className="contents">{selected.icon}</span> : null}
        <span className={cn("truncate", !selected && "text-muted-foreground")}>{selected?.name ?? placeholder}</span>
        <ChevronsUpDownIcon aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          data-slot="model-selector-content"
          onKeyDownCapture={props.modal ? undefined : exitNonModalOnTab}
          aria-label={labels.panel}
          align={align}
          side={side}
          sideOffset={6}
          className={cn(popoverSurface, anchoredMotion, "w-[min(24rem,calc(100vw-2rem))] overflow-hidden p-0", contentClassName)}
        >
          <CommandPrimitive
            label={labels.list}
            value={active}
            onValueChange={setActive}
            loop
            className="grid"
            filter={(itemValue, search, keywords) => {
              const haystack = `${itemValue} ${keywords?.join(" ") ?? ""}`.toLowerCase();
              return search
                .toLowerCase()
                .split(/\s+/)
                .filter(Boolean)
                .every((word) => haystack.includes(word))
                ? 1
                : 0;
            }}
          >
            <div className="flex items-center gap-2 border-b border-border px-3.5">
              <SearchIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              <CommandPrimitive.Input
                data-slot="model-selector-input"
                placeholder={searchPlaceholder}
                className="h-10 w-full bg-transparent text-body-sm text-foreground outline-none placeholder:text-muted-foreground"
              />
            </div>
            <CommandPrimitive.List data-slot="model-selector-list" label={labels.list} className="max-h-80 overflow-y-auto overscroll-contain p-1.5">
              <CommandPrimitive.Empty data-slot="model-selector-empty" className="px-3 py-6 text-center text-body-sm text-muted-foreground">
                {labels.empty}
              </CommandPrimitive.Empty>
              {groups.map(([provider, items]) => (
                <CommandPrimitive.Group
                  key={provider || "models"}
                  heading={provider || undefined}
                  data-slot="model-selector-group"
                  className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-caption [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-muted-foreground"
                >
                  {items.map((model) => (
                    <ModelSelectorItem
                      key={model.id}
                      model={model}
                      selected={model.id === value}
                      labels={labels}
                      compact={compact}
                      onSelect={() => {
                        setUncontrolled(model.id);
                        onValueChange?.(model.id);
                        setOpen(false);
                      }}
                    />
                  ))}
                </CommandPrimitive.Group>
              ))}
            </CommandPrimitive.List>
            {highlighted ? <ModelSelectorFooter model={highlighted} labels={labels} compact={compact} /> : null}
          </CommandPrimitive>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}

interface ModelSelectorItemProps {
  model: ModelOption;
  selected: boolean;
  onSelect: () => void;
  labels: ModelSelectorLabels;
  compact: (n: number) => string;
}

function ModelSelectorItem({ model, selected, onSelect, labels, compact }: ModelSelectorItemProps) {
  const capabilityLabel = labels.capabilities;
  const tier = costTier(model.cost);
  return (
    <CommandPrimitive.Item
      value={model.id}
      keywords={[model.name, model.provider ?? "", ...(model.capabilities ?? []).map(String)]}
      disabled={model.disabled}
      onSelect={onSelect}
      data-slot="model-selector-item"
      data-selected-model={selected || undefined}
      aria-label={[
        model.name,
        model.capabilities?.length ? model.capabilities.map((c) => capabilityLabel[c] ?? c).join(", ") : null,
        model.context ? labels.context(compact(model.context)) : null,
        model.cost ? labels.cost(money(model.cost.input), money(model.cost.output)) : null,
        model.disabled && model.disabledReason ? model.disabledReason : null,
      ]
        .filter(Boolean)
        .join(", ")}
      className={cn(
        "grid cursor-default grid-cols-[1rem_1fr_auto] items-start gap-x-2 rounded-md px-2.5 py-2 outline-none select-none",
        "transition-colors motion-hover data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4 [&_img]:size-4",
        "data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50",
      )}
    >
      <span aria-hidden="true" className="mt-0.5 grid size-4 place-content-center">
        {selected ? <CheckIcon className="size-4 text-primary" /> : model.icon ? <span data-slot="model-selector-icon" className="contents">{model.icon}</span> : null}
      </span>
      <span className="grid min-w-0 gap-1">
        <span className={cn("truncate text-body-sm text-foreground", selected && "font-semibold")}>{model.name}</span>
        {model.capabilities?.length || (model.disabled && model.disabledReason) ? (
          <span className="flex flex-wrap gap-1">
            {model.disabled && model.disabledReason ? (
              <span className="text-caption text-muted-foreground">{model.disabledReason}</span>
            ) : (
              model.capabilities?.map((c) => (
                <span
                  key={c}
                  data-slot="model-selector-badge"
                  className="rounded-full bg-foreground/10 px-2 text-caption leading-5 text-muted-foreground"
                >
                  {capabilityLabel[c] ?? c}
                </span>
              ))
            )}
          </span>
        ) : null}
      </span>
      <span aria-hidden="true" className="flex items-center gap-2 pt-0.5 font-mono text-caption text-muted-foreground tabular-nums">
        {model.context ? <span>{compact(model.context)}</span> : null}
        {tier ? (
          <span title={labels.relativeCost}>
            <span className="text-foreground">{"$".repeat(tier)}</span>
            <span className="opacity-40">{"$".repeat(4 - tier)}</span>
          </span>
        ) : null}
      </span>
    </CommandPrimitive.Item>
  );
}

function ModelSelectorFooter({ model, labels, compact }: { model: ModelOption; labels: ModelSelectorLabels; compact: (n: number) => string }) {
  return (
    <div data-slot="model-selector-footer" className="grid gap-1 border-t border-border bg-raised px-3.5 py-3">
      {model.description ? <p className="text-body-sm text-foreground">{model.description}</p> : null}
      <p className="flex flex-wrap gap-x-3 text-caption text-muted-foreground tabular-nums">
        {model.cost ? (
          <>
            <span>{labels.input(money(model.cost.input))}</span>
            <span>{labels.output(money(model.cost.output))}</span>
          </>
        ) : null}
        {model.context ? <span>{labels.contextFooter(compact(model.context))}</span> : null}
      </p>
    </div>
  );
}
