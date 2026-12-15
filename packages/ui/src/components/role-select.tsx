"use client";

import * as React from "react";
import { Select as SelectPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { CheckIcon, ChevronDownIcon } from "../lib/icons.tsx";
import { anchoredMotion, menuItem, popoverSurface } from "../lib/surface.ts";
import { controlClasses } from "./input.tsx";
import { useFieldControl } from "./field.tsx";

export interface RoleOption {
  value: string;
  label: string;
  /** One line on what this role can do. */
  description?: string;
  /** A role your customer defined, tagged "Custom". */
  custom?: boolean;
  /** Can't be picked: true, or the reason ("Seat limit reached", "You can't grant a role above your own"). */
  disabled?: boolean | string;
  icon?: React.ReactNode;
}

export interface RoleSelectProps extends Omit<React.ComponentProps<typeof SelectPrimitive.Root>, "children"> {
  roles: readonly RoleOption[];
  /** Wins over labels.placeholder. */
  placeholder?: string;
  /** Every string, for translation. Defaults in defaultRoleSelectLabels. */
  labels?: Partial<RoleSelectLabels>;
  size?: "sm" | "md";
  className?: string;
  id?: string;
  "aria-label"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: React.AriaAttributes["aria-invalid"];
}

export interface RoleSelectLabels {
  placeholder: string;
  /** Tag on custom roles. */
  custom: string;
}

export const defaultRoleSelectLabels: RoleSelectLabels = {
  placeholder: "Choose a role",
  custom: "Custom",
};

/**
 * Pick a role. Every option says what the role can do in one line, custom
 * roles are tagged, and roles you can't grant explain why instead of
 * disappearing.
 */
export function RoleSelect({ roles, placeholder: placeholderProp, labels: labelsProp, size = "md", className, id, "aria-label": ariaLabel, ...props }: RoleSelectProps) {
  const l = { ...defaultRoleSelectLabels, ...labelsProp };
  const placeholder = placeholderProp ?? l.placeholder;
  const field = useFieldControl({ id, "aria-describedby": props["aria-describedby"], "aria-invalid": props["aria-invalid"] });
  return (
    <SelectPrimitive.Root {...props}>
      <SelectPrimitive.Trigger
        data-slot="role-select"
        aria-label={ariaLabel}
        className={cn(
          controlClasses,
          "flex items-center justify-between gap-2 text-left whitespace-nowrap data-placeholder:text-muted-foreground [&>span]:truncate",
          size === "sm" ? "h-8 w-auto min-w-28 rounded-full px-3" : "h-9 px-3",
          "[&>svg]:transition-[rotate] [&>svg]:motion-release data-[state=open]:[&>svg]:rotate-180",
          className,
        )}
        {...field}
        id={field.id ?? id}
      >
        <SelectPrimitive.Value placeholder={placeholder} />
        <SelectPrimitive.Icon asChild>
          <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          data-slot="role-select-content"
          position="popper"
          sideOffset={4}
          className={cn(popoverSurface, anchoredMotion, "max-h-(--radix-select-content-available-height) w-[min(22rem,calc(100vw-2rem))] min-w-(--radix-select-trigger-width) overflow-y-auto")}
        >
          <SelectPrimitive.Viewport className="p-1.5">
            {roles.map((role) => {
              const reason = typeof role.disabled === "string" ? role.disabled : null;
              return (
                <SelectPrimitive.Item
                  key={role.value}
                  value={role.value}
                  disabled={!!role.disabled}
                  data-slot="role-select-item"
                  className={cn(menuItem, "items-start py-2 pe-8 data-disabled:opacity-60")}
                >
                  {role.icon ? <span aria-hidden="true" className="mt-0.5 text-muted-foreground">{role.icon}</span> : null}
                  <span className="grid min-w-0 gap-0.5">
                    <span className="flex items-center gap-2 font-semibold">
                      <SelectPrimitive.ItemText>{role.label}</SelectPrimitive.ItemText>
                      {role.custom ? <span className="rounded-full border border-border px-1.5 text-caption font-medium text-muted-foreground">{l.custom}</span> : null}
                    </span>
                    {role.description || reason ? (
                      <span className="text-caption font-normal text-pretty whitespace-normal text-muted-foreground">
                        {reason ?? role.description}
                      </span>
                    ) : null}
                  </span>
                  <span className="absolute end-2 top-2.5 flex size-4 items-center justify-center">
                    <SelectPrimitive.ItemIndicator>
                      <CheckIcon className="text-primary" />
                    </SelectPrimitive.ItemIndicator>
                  </span>
                </SelectPrimitive.Item>
              );
            })}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
