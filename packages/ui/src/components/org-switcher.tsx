"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { CheckIcon, ChevronsUpDownIcon, PlusIcon } from "../lib/icons.tsx";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator, CommandShortcut } from "./command.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.tsx";

export interface Organization {
  id: string;
  name: string;
  /** A logo: <img>, inline SVG or any icon. Falls back to the initial on a square. */
  logo?: React.ReactNode;
  /** Your role here: "Owner", "Member". */
  role?: string;
  /** "Pro", "Free trial". */
  plan?: string;
}

export interface OrgSwitcherProps {
  organizations: readonly Organization[];
  value: string;
  onValueChange?: (id: string) => void;
  onCreate?: () => void;
  /** Default labels.create(noun), "Create organization". */
  createLabel?: string;
  /** Register ⇧⌘1…9 (Ctrl+Shift on Windows and Linux) to switch without opening the menu. Default false. */
  hotkeys?: boolean;
  /** Show the filter box. Default true above 5 organizations. */
  searchable?: boolean;
  /** Word for the thing: "workspace", "team", "store". Default labels.noun, "organization". */
  noun?: string;
  align?: "start" | "center" | "end";
  className?: string;
  /** Every string, for translation; most take the noun. Defaults in defaultOrgSwitcherLabels. */
  labels?: Partial<OrgSwitcherLabels>;
}

export interface OrgSwitcherLabels {
  noun: string;
  switched: (name: string) => string;
  trigger: (noun: string, current: string) => string;
  find: (noun: string) => string;
  empty: (noun: string) => string;
  /** Heading of the list: "Organizations". */
  group: (noun: string) => string;
  current: string;
  create: (noun: string) => string;
  /** The trigger when `value` matches no organization (still loading, just left). */
  choose: (noun: string) => string;
}

export const defaultOrgSwitcherLabels: OrgSwitcherLabels = {
  noun: "organization",
  switched: (name) => `Switched to ${name}.`,
  trigger: (noun, current) => `Switch ${noun}, current: ${current}`,
  find: (noun) => `Find ${noun}`,
  empty: (noun) => `No ${noun} found.`,
  group: (noun) => `${noun[0]?.toUpperCase()}${noun.slice(1)}s`,
  current: "Current",
  create: (noun) => `Create ${noun}`,
  choose: (noun) => `Choose ${noun}`,
};

function OrgLogo({ org, className }: { org: Organization; className?: string }) {
  return (
    <span
      aria-hidden="true"
      data-slot="org-switcher-logo"
      className={cn(
        "grid size-7 shrink-0 place-items-center overflow-hidden rounded-lg bg-foreground text-caption font-bold text-background",
        "[&_img]:size-full [&_img]:object-cover [&_svg]:size-4",
        org.logo != null && "bg-raised text-foreground",
        className,
      )}
    >
      {org.logo ?? org.name.slice(0, 1).toUpperCase()}
    </span>
  );
}

const noopSubscribe = () => () => {};
const isMac = () => typeof navigator !== "undefined" && /Mac|iP(hone|ad)/.test(navigator.platform || navigator.userAgent);

/**
 * Switch the workspace, team or store you're working in: a searchable list
 * with your role in each, an optional keyboard shortcut per entry, and
 * "Create organization".
 */
export function OrgSwitcher({
  organizations,
  value,
  onValueChange,
  onCreate,
  createLabel,
  hotkeys = false,
  searchable,
  noun: nounProp,
  align = "start",
  className,
  labels: labelsProp,
}: OrgSwitcherProps) {
  const l = { ...defaultOrgSwitcherLabels, ...labelsProp };
  const noun = nounProp ?? l.noun;
  // Read at announce time, so a new labels object each render doesn't rebuild `select`.
  const switchedRef = React.useRef(l.switched);
  React.useLayoutEffect(() => {
    switchedRef.current = l.switched;
  });
  const [open, setOpen] = React.useState(false);
  // The platform is read after hydration, so server and client agree.
  const mac = React.useSyncExternalStore(noopSubscribe, isMac, () => false);
  // A value that matches no organization shows none as current, never the first one.
  const current = organizations.find((o) => o.id === value);
  const listId = React.useId();


  const select = React.useCallback(
    (org: Organization) => {
      setOpen(false);
      if (org.id !== value) {
        onValueChange?.(org.id);
        announce(switchedRef.current(org.name));
      }
    },
    [onValueChange, value],
  );

  React.useEffect(() => {
    if (!hotkeys) return;
    const onKey = (event: KeyboardEvent) => {
      const mod = isMac() ? event.metaKey : event.ctrlKey;
      if (!mod || !event.shiftKey || event.altKey) return;
      const digit = /^Digit([1-9])$/.exec(event.code)?.[1];
      if (!digit) return;
      const org = organizations[Number(digit) - 1];
      if (!org) return;
      event.preventDefault();
      select(org);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hotkeys, organizations, select]);

  if (!organizations.length) return null;
  const showSearch = searchable ?? organizations.length > 5;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-label={current ? l.trigger(noun, current.name) : l.choose(noun)}
          data-slot="org-switcher-trigger"
          className={cn(
            "flex min-w-0 items-center gap-2.5 rounded-xl p-1.5 pe-2 text-left pressable focus-ring hover:bg-accent hover:text-accent-foreground data-[state=open]:bg-accent",
            className,
          )}
        >
          {current ? (
            <OrgLogo org={current} />
          ) : (
            <span aria-hidden="true" data-slot="org-switcher-logo" className="size-7 shrink-0 rounded-lg border-2 border-dashed border-foreground/25" />
          )}
          <span className="grid min-w-0 flex-1">
            <span className={cn("truncate text-label", !current && "text-muted-foreground")}>{current ? current.name : l.choose(noun)}</span>
            {current?.plan ? <span className="truncate text-caption text-muted-foreground">{current.plan}</span> : null}
          </span>
          <ChevronsUpDownIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent data-slot="org-switcher" align={align} className="w-72 p-0">
        <Command loop>
          {showSearch ? <CommandInput placeholder={l.find(noun)} /> : null}
          <CommandList id={listId} className="max-h-80 p-1.5">
            <CommandEmpty>{l.empty(noun)}</CommandEmpty>
            <CommandGroup heading={l.group(noun)}>
              {organizations.map((org, i) => (
                <CommandItem key={org.id} value={`${org.name} ${org.id}`} onSelect={() => select(org)} data-state={org.id === current?.id ? "active" : undefined}>
                  <OrgLogo org={org} className="size-6 rounded-md" />
                  <span className="grid min-w-0 flex-1">
                    <span className="truncate">{org.name}</span>
                    {org.role ? <span className="truncate text-caption text-muted-foreground">{org.role}</span> : null}
                  </span>
                  {org.id === current?.id ? <CheckIcon aria-label={l.current} className="text-primary" /> : null}
                  {hotkeys && i < 9 ? (
                    <CommandShortcut className="ml-0 pl-1">{mac ? `⇧⌘${i + 1}` : `Ctrl+Shift+${i + 1}`}</CommandShortcut>
                  ) : null}
                </CommandItem>
              ))}
            </CommandGroup>
            {onCreate ? (
              <>
                <CommandSeparator />
                <CommandGroup>
                  <CommandItem
                    value="__create"
                    onSelect={() => {
                      setOpen(false);
                      onCreate();
                    }}
                  >
                    <PlusIcon />
                    {createLabel ?? l.create(noun)}
                  </CommandItem>
                </CommandGroup>
              </>
            ) : null}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
