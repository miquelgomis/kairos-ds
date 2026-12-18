"use client";

import * as React from "react";
import { Popover as PopoverPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { TriangleAlertIcon } from "../lib/icons.tsx";
import { anchoredMotion, popoverSurface } from "../lib/surface.ts";
import { Button } from "./button.tsx";

export interface PopconfirmProps extends Omit<React.ComponentProps<typeof PopoverPrimitive.Content>, "title" | "children"> {
  /** The trigger (a button). Rendered as-is (asChild). */
  children: React.ReactElement;
  /** The question: "Delete this webhook?" */
  title: React.ReactNode;
  /** One line on what happens. */
  description?: React.ReactNode;
  /** Say what it does: "Delete", "Remove". Default "Confirm". */
  confirmLabel?: string;
  cancelLabel?: string;
  /** Shown in the popover when onConfirm rejects. Default "That didn't work. Try again." */
  errorLabel?: string;
  /** Runs on confirm. Return a promise to keep the popover open with a pending button until it settles. */
  onConfirm: () => void | Promise<unknown>;
  onCancel?: () => void;
  /** Destructive styling for the confirm button and a warning mark. Default true. */
  destructive?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/**
 * A small anchored confirm for low-stakes destructive actions in tables and
 * lists ("Remove this member?"), without a full AlertDialog. Focus starts on
 * Cancel; Escape cancels and returns focus to the trigger.
 */
export function Popconfirm({
  children,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  errorLabel = "That didn't work. Try again.",
  onConfirm,
  onCancel,
  destructive = true,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  side = "top",
  align = "center",
  sideOffset = 8,
  className,
  ...props
}: PopconfirmProps) {
  const [openState, setOpenState] = React.useState(defaultOpen);
  const [pending, setPending] = React.useState(false);
  const open = openProp ?? openState;
  const id = React.useId();
  const cancelRef = React.useRef<HTMLButtonElement>(null);
  const setOpen = (value: boolean) => {
    if (openProp === undefined) setOpenState(value);
    if (value) setFailed(false);
    onOpenChange?.(value);
  };
  const [failed, setFailed] = React.useState(false);
  const confirm = async () => {
    let result: void | Promise<unknown>;
    try {
      result = onConfirm();
    } catch {
      // A synchronous throw is a failure too: say so in the popover, like a rejection.
      setFailed(true);
      return;
    }
    if (result && typeof (result as Promise<unknown>).then === "function") {
      setPending(true);
      setFailed(false);
      try {
        await result;
        setOpen(false);
      } catch {
        // A rejection stays in the popover and says so, instead of an unhandled rejection.
        setFailed(true);
      } finally {
        setPending(false);
      }
    } else {
      setOpen(false);
    }
  };
  return (
    <PopoverPrimitive.Root
      open={open}
      onOpenChange={(value) => {
        if (pending) return;
        if (!value) onCancel?.();
        setOpen(value);
      }}
    >
      <PopoverPrimitive.Trigger asChild>{children}</PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          data-slot="popconfirm"
          role="alertdialog"
          aria-labelledby={`${id}-title`}
          aria-describedby={description ? `${id}-desc` : undefined}
          side={side}
          align={align}
          sideOffset={sideOffset}
          collisionPadding={8}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            cancelRef.current?.focus();
          }}
          className={cn(popoverSurface, anchoredMotion, "grid w-[min(18rem,calc(100vw-1rem))] gap-3 p-4", className)}
          {...props}
        >
          <div className="flex gap-2.5">
            {destructive ? <TriangleAlertIcon className="mt-0.5 size-4 shrink-0 text-destructive" /> : null}
            <div className="grid gap-1">
              <p id={`${id}-title`} data-slot="popconfirm-title" className="text-label text-balance">
                {title}
              </p>
              {description ? (
                <p id={`${id}-desc`} data-slot="popconfirm-description" className="text-body-sm text-muted-foreground">
                  {description}
                </p>
              ) : null}
              {failed ? (
                <p role="alert" data-slot="popconfirm-error" className="text-body-sm text-destructive">
                  {errorLabel}
                </p>
              ) : null}
            </div>
          </div>
          <div data-slot="popconfirm-actions" className="flex justify-end gap-2">
            <Button ref={cancelRef} type="button" variant="ghost" size="sm" disabled={pending} onClick={() => { onCancel?.(); setOpen(false); }}>
              {cancelLabel}
            </Button>
            <Button type="button" variant={destructive ? "destructive" : "primary"} size="sm" pending={pending} onClick={() => void confirm()}>
              {confirmLabel}
            </Button>
          </div>
          <PopoverPrimitive.Arrow className="fill-popover" width={12} height={6} />
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
