"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { PlusIcon } from "../lib/icons.tsx";
import { Slot, slottable } from "../lib/slot.tsx";
import { iconHost, iconHostLg, warnIfUnnamed } from "./icon.tsx";

type Placement = "bottom-end" | "bottom-start" | "bottom-center";

const placementClass: Record<Placement, string> = {
  "bottom-end": "end-[max(1rem,env(safe-area-inset-right))]",
  "bottom-start": "start-[max(1rem,env(safe-area-inset-left))]",
  "bottom-center": "inset-x-0 mx-auto w-fit",
};

const fabClass = cn(
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold shadow-lg pressable focus-ring",
  "transition-[background-color,box-shadow] motion-hover disabled:pointer-events-none disabled:opacity-50",
  iconHostLg,
);

const toneClass = {
  // the page's main human action: pink
  primary: "bg-primary text-primary-foreground hover:bg-primary-hover",
  secondary: "border border-border bg-popover text-popover-foreground hover:bg-raised",
} as const;

export interface FabProps extends React.ComponentProps<"button"> {
  /** The icon, from any source. */
  icon?: React.ReactNode;
  /** Visible text makes it an extended FAB. Without it, aria-label is required. */
  label?: React.ReactNode;
  tone?: keyof typeof toneClass;
  /** "fixed" floats in a viewport corner (default); "static" leaves positioning to you. */
  position?: "fixed" | "static";
  placement?: Placement;
  asChild?: boolean;
}

/** A floating action button: the one main action on a mobile screen, or a contact bubble. */
export function Fab({ icon, label, tone = "primary", position = "fixed", placement = "bottom-end", asChild = false, className, children, ...props }: FabProps) {
  if (!label) warnIfUnnamed("Fab", { children: children ?? null, ...props });
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      data-slot="fab"
      data-extended={label ? "" : undefined}
      type={asChild ? undefined : "button"}
      className={cn(
        fabClass,
        toneClass[tone],
        label ? "h-14 px-5 text-body" : "size-14",
        position === "fixed" && cn("fixed bottom-[max(1rem,env(safe-area-inset-bottom))] z-header", placementClass[placement]),
        className,
      )}
      {...props}
    >
      {/* with asChild the icon and label land inside the caller's link */}
      {icon != null ? <span aria-hidden="true" className="inline-flex">{icon}</span> : null}
      {label ? <span>{label}</span> : null}
      {slottable(asChild, children)}
    </Comp>
  );
}

export interface SpeedDialAction {
  label: string;
  icon: React.ReactNode;
  onSelect?: () => void;
  href?: string;
}

export interface SpeedDialProps extends Omit<React.ComponentProps<"div">, "children"> {
  actions: readonly SpeedDialAction[];
  /** Accessible name of the toggle. Default "Quick actions". */
  label?: string;
  /** Toggle icon; rotates 45° when open. Default a plus. */
  icon?: React.ReactNode;
  tone?: keyof typeof toneClass;
  position?: "fixed" | "static";
  placement?: Exclude<Placement, "bottom-center">;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/**
 * A FAB that opens a short stack of labelled actions. Arrow keys move
 * between them, Escape closes and returns focus to the toggle.
 */
export function SpeedDial({
  actions,
  label = "Quick actions",
  icon,
  tone = "primary",
  position = "fixed",
  placement = "bottom-end",
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  className,
  ...props
}: SpeedDialProps) {
  const id = React.useId();
  const [openState, setOpenState] = React.useState(defaultOpen);
  const open = openProp ?? openState;
  const toggleRef = React.useRef<HTMLButtonElement>(null);
  const listRef = React.useRef<HTMLUListElement>(null);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const setOpen = (v: boolean) => {
    if (openProp === undefined) setOpenState(v);
    onOpenChange?.(v);
  };

  // The outside-press listener lives while open and calls the latest setOpen.
  const latestSetOpen = React.useRef(setOpen);
  React.useLayoutEffect(() => {
    latestSetOpen.current = setOpen;
  });
  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) latestSetOpen.current(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const items = () => Array.from(listRef.current?.querySelectorAll<HTMLElement>("[data-slot=speed-dial-action]") ?? []);
  const end = placement === "bottom-end";

  return (
    <div
      ref={rootRef}
      data-slot="speed-dial"
      data-state={open ? "open" : "closed"}
      className={cn(
        "flex flex-col gap-3",
        end ? "items-end" : "items-start",
        position === "fixed" && cn("fixed bottom-[max(1rem,env(safe-area-inset-bottom))] z-header", placementClass[placement]),
        className,
      )}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.preventDefault();
          setOpen(false);
          toggleRef.current?.focus();
          return;
        }
        if (!open || !["ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) return;
        const list = items();
        if (list.length === 0) return;
        e.preventDefault();
        const index = list.indexOf(document.activeElement as HTMLElement);
        // The list is drawn bottom-up: ArrowUp moves away from the toggle.
        const next =
          e.key === "Home" ? list.length - 1 : e.key === "End" ? 0 : e.key === "ArrowUp" ? (index === -1 ? list.length - 1 : Math.max(0, index - 1)) : index === -1 ? -1 : index + 1;
        if (next >= list.length || next === -1) toggleRef.current?.focus();
        else list[next]?.focus();
      }}
      {...props}
    >
      {open ? (
        <ul id={`${id}-list`} ref={listRef} data-slot="speed-dial-list" className={cn("flex flex-col gap-2", end ? "items-end" : "items-start")}>
          {actions.map((action, i) => {
            const content = (
              <>
                <span className="rounded-full border border-border bg-popover px-3 py-1 text-label text-popover-foreground shadow-sm">{action.label}</span>
                <span aria-hidden="true" className={cn("grid size-11 place-items-center rounded-full border border-border bg-popover text-popover-foreground shadow-md", iconHost)}>
                  {action.icon}
                </span>
              </>
            );
            const itemClass = cn(
              "group/action flex items-center gap-3 rounded-full outline-none focus-ring",
              !end && "flex-row-reverse",
            );
            return (
              <li key={action.label} style={{ animationDelay: `${(actions.length - 1 - i) * 30}ms` }} className="animate-snap-in">
                {action.href ? (
                  <a href={action.href} data-slot="speed-dial-action" className={itemClass} onClick={() => setOpen(false)}>
                    {content}
                  </a>
                ) : (
                  <button
                    type="button"
                    data-slot="speed-dial-action"
                    className={cn(itemClass, "[&>span:last-child]:pressable [&>span:last-child]:hover:bg-accent")}
                    onClick={() => {
                      action.onSelect?.();
                      setOpen(false);
                      toggleRef.current?.focus();
                    }}
                  >
                    {content}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      ) : null}
      <button
        ref={toggleRef}
        type="button"
        data-slot="speed-dial-toggle"
        aria-label={label}
        aria-expanded={open}
        aria-controls={open ? `${id}-list` : undefined}
        onClick={() => setOpen(!open)}
        className={cn(fabClass, toneClass[tone], "size-14")}
      >
        <span aria-hidden="true" className={cn("inline-flex transition-[rotate] motion-release", open && "rotate-45")}>
          {icon ?? <PlusIcon />}
        </span>
      </button>
    </div>
  );
}
