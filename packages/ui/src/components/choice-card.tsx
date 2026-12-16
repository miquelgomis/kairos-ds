"use client";

import * as React from "react";
import { Checkbox as CheckboxPrimitive, RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { omit } from "../lib/omit.ts";
import { useFormReset } from "../lib/form-reset.ts";
import { iconHostLg } from "./icon.tsx";

type GroupType = "radio" | "checkbox";

interface ChoiceContextValue {
  type: GroupType;
  values: string[];
  toggle: (value: string, checked: boolean) => void;
  disabled?: boolean;
}

const ChoiceContext = React.createContext<ChoiceContextValue | null>(null);

const columnClass = {
  1: "grid-cols-1",
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
} as const;

interface GroupBase extends Omit<React.ComponentProps<"div">, "defaultValue" | "dir" | "onChange"> {
  /** Columns from `sm` up (phones always stack). Default 1. */
  columns?: keyof typeof columnClass;
  disabled?: boolean;
  /** Accessible name if there is no visible label pointing at the group. */
  "aria-label"?: string;
  name?: string;
  required?: boolean;
}

export interface ChoiceCardGroupRadioProps extends GroupBase {
  type?: "radio";
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}

export interface ChoiceCardGroupCheckboxProps extends GroupBase {
  type: "checkbox";
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
}

export type ChoiceCardGroupProps = ChoiceCardGroupRadioProps | ChoiceCardGroupCheckboxProps;

/**
 * A set of selectable cards: one choice (radio) or several (checkbox). Plan
 * pickers, shipping options, onboarding questions.
 */
export function ChoiceCardGroup(props: ChoiceCardGroupProps) {
  const { columns = 1, className, children, disabled } = props;
  const grid = cn("grid gap-3", columnClass[columns], className);

  if (props.type === "checkbox") {
    const { value, defaultValue, onValueChange, ...rest } = omit(props, ["type", "columns", "className", "children", "disabled"]);
    return <CheckboxGroup value={value} defaultValue={defaultValue} onValueChange={onValueChange} disabled={disabled} className={grid} {...rest}>{children}</CheckboxGroup>;
  }
  const { value, defaultValue, onValueChange, ...rest } = omit(props, ["type", "columns", "className", "children"]);
  return (
    <ChoiceContext.Provider value={{ type: "radio", values: [], toggle: () => {}, disabled }}>
      <RadioGroupPrimitive.Root
        data-slot="choice-card-group"
        data-type="radio"
        value={value}
        defaultValue={defaultValue}
        onValueChange={onValueChange}
        className={grid}
        {...(rest as React.ComponentProps<typeof RadioGroupPrimitive.Root>)}
      >
        {children}
      </RadioGroupPrimitive.Root>
    </ChoiceContext.Provider>
  );
}

function CheckboxGroup({
  value: valueProp,
  defaultValue = [],
  onValueChange,
  disabled,
  className,
  children,
  name,
  required,
  ...props
}: Omit<ChoiceCardGroupCheckboxProps, "type" | "columns">) {
  const groupRef = React.useRef<HTMLDivElement | null>(null);
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue);
  const values = valueProp ?? uncontrolled;
  // A change not rendered yet: several toggles in one tick build on each other instead of on the render's copy.
  const pending = React.useRef<string[] | null>(null);
  const toggle = (v: string, checked: boolean) => {
    const current = pending.current ?? values;
    const next = checked ? [...current.filter((x) => x !== v), v] : current.filter((x) => x !== v);
    pending.current = next;
    queueMicrotask(() => {
      pending.current = null;
    });
    if (valueProp === undefined) setUncontrolled(next);
    onValueChange?.(next);
  };
  // A form reset brings uncontrolled cards back to defaultValue in one go (each card ignores its own reset).
  const resetRef = useFormReset(() => {
    if (valueProp === undefined) setUncontrolled(defaultValue);
  });
  const setGroup = React.useCallback(
    (el: HTMLDivElement | null) => {
      groupRef.current = el;
      resetRef(el);
    },
    [resetRef],
  );
  return (
    <ChoiceContext.Provider value={{ type: "checkbox", values, toggle, disabled }}>
      <div ref={setGroup} data-slot="choice-card-group" data-type="checkbox" role="group" className={cn("relative", className)} {...props}>
        {children}
        {/* A plain form post gets one entry per checked card, as native checkboxes send. */}
        {name && values.map((v) => <input key={v} type="hidden" name={name} value={v} disabled={disabled} />)}
        {/* required: at least one card. The browser stops the submit on this input and focus goes to the first card. */}
        {required && values.length === 0 && !disabled ? (
          <input
            aria-hidden="true"
            tabIndex={-1}
            required
            value=""
            onChange={() => {}}
            onFocus={() => groupRef.current?.querySelector<HTMLElement>("[data-slot=choice-card]")?.focus()}
            className="pointer-events-none absolute bottom-0 start-0 size-px opacity-0"
          />
        ) : null}
      </div>
    </ChoiceContext.Provider>
  );
}

export interface ChoiceCardProps extends Omit<React.ComponentProps<"button">, "value" | "title"> {
  value: string;
  /** The choice, in a few words. */
  title: React.ReactNode;
  /** One line on what it means. */
  description?: React.ReactNode;
  /** Icon or image at the start, from any source. */
  icon?: React.ReactNode;
  /** Trailing detail: a price, "Free", "Recommended". */
  aside?: React.ReactNode;
  /** Extra content under the description (feature list, a field that only matters when chosen). */
  children?: React.ReactNode;
}

const cardClass = cn(
  "group/choice relative flex w-full items-start gap-3 rounded-2xl border border-border bg-card p-4 text-start text-card-foreground",
  "transition-[border-color,box-shadow] motion-hover hover:border-foreground",
  "focus-ring",
  // chosen: a 2px foreground outline (drawn inside, so nothing shifts) and the pink control
  "data-[state=checked]:border-foreground data-[state=checked]:ring-1 data-[state=checked]:ring-inset data-[state=checked]:ring-foreground",
  "disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-border",
);

function Indicator({ type }: { type: GroupType }) {
  return (
    <span
      aria-hidden="true"
      data-slot="choice-card-indicator"
      className={cn(
        "mt-0.5 grid size-[1.125rem] shrink-0 place-content-center border-[1.5px] border-input transition-colors motion-hover",
        type === "radio" ? "rounded-full" : "rounded-sm",
        "group-data-[state=checked]/choice:border-primary",
        type === "checkbox" && "group-data-[state=checked]/choice:bg-primary group-data-[state=checked]/choice:text-primary-foreground",
      )}
    >
      {type === "radio" ? (
        <span className="hidden size-2.5 rounded-full bg-primary group-data-[state=checked]/choice:block group-data-[state=checked]/choice:animate-snap-in" />
      ) : (
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={2.25} strokeLinecap="round" strokeLinejoin="round" className="hidden size-3.5 group-data-[state=checked]/choice:block">
          <path d="M3.5 7.75l3 3L12.5 4.25" pathLength={1} className="animate-draw-stroke [stroke-dasharray:1]" />
        </svg>
      )}
    </span>
  );
}

/** One selectable card. Its title names it; the description describes it. */
export function ChoiceCard({ value, title, description, icon, aside, children, className, disabled, onClick, ...props }: ChoiceCardProps) {
  const ctx = React.useContext(ChoiceContext);
  const id = React.useId();
  // Set by a click (pointer or keyboard). The checkbox also reports a change on form reset; the group handles that itself.
  const clicked = React.useRef(false);
  const type = ctx?.type ?? "radio";
  const body = (
    <>
      <Indicator type={type} />
      {icon != null ? (
        <span data-slot="choice-card-icon" aria-hidden="true" className={cn("grid size-10 shrink-0 place-items-center rounded-xl bg-foreground/5 text-foreground", iconHostLg)}>
          {icon}
        </span>
      ) : null}
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
          <span id={`${id}-title`} data-slot="choice-card-title" className="text-label text-foreground">
            {title}
          </span>
          {aside != null ? (
            <span data-slot="choice-card-aside" className="shrink-0 text-body-sm font-semibold tabular-nums text-foreground">
              {aside}
            </span>
          ) : null}
        </span>
        {description != null ? (
          <span id={`${id}-desc`} data-slot="choice-card-description" className="text-body-sm text-pretty text-muted-foreground">
            {description}
          </span>
        ) : null}
        {children != null ? <span data-slot="choice-card-content" className="mt-2 block text-body-sm">{children}</span> : null}
      </span>
    </>
  );
  const a11y = { "aria-labelledby": `${id}-title`, "aria-describedby": description != null ? `${id}-desc` : undefined };
  if (type === "checkbox" && ctx) {
    const checked = ctx.values.includes(value);
    return (
      <CheckboxPrimitive.Root
        data-slot="choice-card"
        value={value}
        checked={checked}
        disabled={disabled ?? ctx.disabled}
        className={cn(cardClass, className)}
        {...a11y}
        {...(props as Omit<React.ComponentProps<typeof CheckboxPrimitive.Root>, "value" | "checked">)}
        onClick={(e) => {
          onClick?.(e);
          clicked.current = !e.defaultPrevented;
        }}
        onCheckedChange={(c) => {
          if (!clicked.current) return;
          clicked.current = false;
          ctx.toggle(value, c === true);
        }}
      >
        {body}
      </CheckboxPrimitive.Root>
    );
  }
  return (
    <RadioGroupPrimitive.Item
      {...(props as Omit<React.ComponentProps<typeof RadioGroupPrimitive.Item>, "value">)}
      onClick={onClick}
      data-slot="choice-card"
      value={value}
      disabled={disabled ?? ctx?.disabled}
      className={cn(cardClass, className)}
      {...a11y}
    >
      {body}
    </RadioGroupPrimitive.Item>
  );
}
