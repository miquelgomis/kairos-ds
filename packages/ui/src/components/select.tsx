"use client";

import * as React from "react";
import { Select as SelectPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { CheckIcon, ChevronDownIcon } from "../lib/icons.tsx";
import { anchoredMotion, menuItem, popoverSurface } from "../lib/surface.ts";
import { useFieldControl } from "./field.tsx";
import { iconHost } from "./icon.tsx";
import { controlClasses } from "./input.tsx";

/** Registers an item's value with its Select, so the Select knows which values it can show. */
const SelectItemsContext = React.createContext<((value: string) => () => void) | null>(null);

/**
 * Radix's Select root, keeping what is shown and what is submitted the same: a value that matches no
 * item (a deleted option, a stale id) shows the placeholder and submits nothing, instead of an empty
 * trigger over a native select that silently posts its first option.
 */
export function Select({ value: valueProp, defaultValue, onValueChange, ...props }: React.ComponentProps<typeof SelectPrimitive.Root>) {
  const [internal, setInternal] = React.useState(defaultValue);
  const current = valueProp !== undefined ? valueProp : internal;
  // Values of the mounted items, counted (two items may share one); null until any registers (and on the server).
  const [known, setKnown] = React.useState<ReadonlyMap<string, number> | null>(null);
  const register = React.useCallback((value: string) => {
    setKnown((prev) => new Map(prev ?? []).set(value, (prev?.get(value) ?? 0) + 1));
    return () =>
      setKnown((prev) => {
        const next = new Map(prev ?? []);
        const count = (next.get(value) ?? 1) - 1;
        if (count > 0) next.set(value, count);
        else next.delete(value);
        return next;
      });
  }, []);
  const unknown = current !== undefined && current !== "" && known !== null && known.size > 0 && !known.has(current);
  return (
    <SelectItemsContext value={register}>
      <SelectPrimitive.Root
        {...props}
        value={unknown ? "" : (current ?? "")}
        onValueChange={(next) => {
          if (valueProp === undefined) setInternal(next);
          onValueChange?.(next);
        }}
      />
    </SelectItemsContext>
  );
}
export const SelectGroup = SelectPrimitive.Group;
export const SelectValue = SelectPrimitive.Value;

export interface SelectTriggerProps extends React.ComponentProps<typeof SelectPrimitive.Trigger> {
  /** A fixed icon before the value (a globe for "Region"). Items with their own startIcon show theirs in the value too. */
  startIcon?: React.ReactNode;
}

export function SelectTrigger({ className, children, startIcon, ...props }: SelectTriggerProps) {
  const field = useFieldControl(props);
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      className={cn(
        controlClasses,
        "flex h-9 items-center justify-between gap-2 px-3 text-left whitespace-nowrap",
        "data-placeholder:text-muted-foreground [&>span]:truncate",
        iconHost,
        "[&>svg]:transition-[rotate] [&>svg]:motion-release data-[state=open]:[&>svg]:rotate-180 data-[state=open]:border-foreground",
        className,
      )}
      {...props}
      {...field}
    >
      {startIcon != null ? (
        <span data-slot="select-trigger-icon" aria-hidden="true" className="-me-0.5 inline-flex shrink-0 items-center text-muted-foreground">
          {startIcon}
        </span>
      ) : null}
      <span data-slot="select-trigger-value" className="flex min-w-0 flex-1 items-center gap-2 truncate [&>span]:flex [&>span]:items-center [&>span]:gap-2 [&>span]:truncate">
        {children}
      </span>
      <SelectPrimitive.Icon asChild>
        <ChevronDownIcon className="size-4 text-muted-foreground" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

export function SelectContent({
  className,
  children,
  position = "popper",
  sideOffset = 4,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Content>) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        data-slot="select-content"
        position={position}
        sideOffset={position === "popper" ? sideOffset : undefined}
        className={cn(
          popoverSurface,
          anchoredMotion,
          "relative max-h-(--radix-select-content-available-height) min-w-32 overflow-x-hidden overflow-y-auto",
          position === "popper" && "w-full min-w-(--radix-select-trigger-width)",
          className,
        )}
        {...props}
      >
        <SelectPrimitive.Viewport className="p-1.5">{children}</SelectPrimitive.Viewport>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
}

export function SelectLabel({ className, ...props }: React.ComponentProps<typeof SelectPrimitive.Label>) {
  return (
    <SelectPrimitive.Label
      data-slot="select-label"
      className={cn("px-2.5 pt-2 pb-1 text-caption font-semibold text-muted-foreground", className)}
      {...props}
    />
  );
}

// No asChild: an option is always Radix's own element, with ItemText for the trigger.
export interface SelectItemProps extends Omit<React.ComponentProps<typeof SelectPrimitive.Item>, "asChild"> {
  /** Icon before the label, from any source. It travels with the label into the trigger when chosen. Decorative. */
  startIcon?: React.ReactNode;
  /** Secondary text or icon after the label, shown in the list only (a price, a shortcut). */
  endIcon?: React.ReactNode;
}

export function SelectItem({ className, children, startIcon, endIcon, ...props }: SelectItemProps) {
  const register = React.useContext(SelectItemsContext);
  const { value } = props;
  React.useEffect(() => register?.(value), [register, value]);
  return (
    <SelectPrimitive.Item data-slot="select-item" className={cn(menuItem, iconHost, "pe-8 data-[state=checked]:font-semibold", className)} {...props}>
      <SelectPrimitive.ItemText>
        {startIcon != null ? (
          <span data-slot="select-item-icon" aria-hidden="true" className="me-2 inline-flex shrink-0 items-center align-[-0.2em] text-muted-foreground">
            {startIcon}
          </span>
        ) : null}
        {children}
      </SelectPrimitive.ItemText>
      {endIcon != null ? (
        <span data-slot="select-item-end" className="ms-auto inline-flex shrink-0 items-center ps-3 text-caption font-normal text-muted-foreground">
          {endIcon}
        </span>
      ) : null}
      <span className="absolute end-2 flex size-4 items-center justify-center">
        <SelectPrimitive.ItemIndicator>
          <CheckIcon className="text-primary" />
        </SelectPrimitive.ItemIndicator>
      </span>
    </SelectPrimitive.Item>
  );
}

export function SelectSeparator({ className, ...props }: React.ComponentProps<typeof SelectPrimitive.Separator>) {
  return <SelectPrimitive.Separator data-slot="select-separator" className={cn("-mx-1.5 my-1.5 h-px bg-border", className)} {...props} />;
}
