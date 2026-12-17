import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../lib/cn.ts";
import { Slot as RadixSlot } from "radix-ui";
import { Slot } from "../lib/slot.tsx";
import { ActivationGuard } from "../lib/activation-guard.tsx";
import { iconHost, iconHostLg, iconHostSm, warnIfUnnamed } from "./icon.tsx";

export const buttonVariants = cva(
  [
    "relative isolate inline-flex shrink-0 items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-full font-semibold select-none",
    // colour eases on hover; scale dips on press and springs back (motion-release)
    "pressable focus-ring",
    "disabled:pointer-events-none disabled:opacity-50 aria-busy:cursor-progress",
    // asChild + disabled: a link has no disabled state of its own
    "data-disabled:pointer-events-none data-disabled:opacity-50",
    // forced colours drop the fills: a system-coloured border keeps it a button
    "forced-colors:border forced-colors:border-[ButtonText]",
    // pending: a hairline crosses the foot of the button for as long as the work runs
    "aria-busy:after:absolute aria-busy:after:bottom-0 aria-busy:after:left-0 aria-busy:after:h-px aria-busy:after:w-1/3 aria-busy:after:bg-current aria-busy:after:opacity-70 aria-busy:after:animate-progress aria-busy:after:content-['']",
    // icons from any source: svg, or anything wrapped in <Icon> / marked data-icon
    iconHost,
  ],
  {
    variants: {
      variant: {
        // pink is the human's action: one primary per view
        primary: "bg-primary text-primary-foreground hover:bg-primary-hover",
        secondary: "bg-secondary text-secondary-foreground hover:bg-raised",
        outline: "border border-input bg-transparent hover:border-foreground hover:bg-accent hover:text-accent-foreground",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        // a fat highlight underline that fills in on hover
        link: "forced-colors:border-0 h-auto overflow-visible rounded-xs px-0 text-foreground underline decoration-primary decoration-2 underline-offset-4 hover:decoration-[3px]",
      },
      size: {
        sm: cn("h-8 px-3.5 text-body-sm", iconHostSm),
        md: "h-9 px-4 text-body-sm",
        lg: cn("h-11 px-6 text-body", iconHostLg),
        // icon-only: name them with aria-label (warned in development)
        "icon-sm": cn("size-8", iconHostSm),
        icon: "size-9",
        "icon-lg": cn("size-11", iconHostLg),
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps
  extends React.ComponentProps<"button">,
    VariantProps<typeof buttonVariants> {
  /** Render the child element (e.g. a link) with button styles. */
  asChild?: boolean;
  /**
   * Shows a busy state and blocks repeat clicks without removing the button
   * from the tab order, so focus is never lost while work is in flight.
   * Server-safe: a Server Component can render <Button pending>.
   */
  pending?: boolean;
  /** Icon before the label, from any source (lucide, an inline SVG, <Icon name font />…). Decorative. */
  startIcon?: React.ReactNode;
  /** Icon after the label (a chevron, an external-link mark). Decorative. */
  endIcon?: React.ReactNode;
}

function ButtonIcon({ position, children }: { position: "start" | "end"; children: React.ReactNode }) {
  return (
    <span data-slot="button-icon" data-position={position} aria-hidden="true" className="-mx-0.5 inline-flex shrink-0 items-center justify-center">
      {children}
    </span>
  );
}

export function Button({
  className,
  variant,
  size,
  asChild = false,
  pending: pendingProp,
  disabled,
  onClick,
  children,
  startIcon,
  endIcon,
  ...props
}: ButtonProps) {
  const pending = pendingProp ?? false;
  const Comp = asChild ? Slot : "button";
  const iconOnly = size === "icon" || size === "icon-sm" || size === "icon-lg";
  if (iconOnly) warnIfUnnamed("Button size=\"icon\"", { children, ...props });
  const decorated = startIcon != null || endIcon != null;
  const start = startIcon != null ? <ButtonIcon key="start" position="start">{startIcon}</ButtonIcon> : null;
  const end = endIcon != null ? <ButtonIcon key="end" position="end">{endIcon}</ButtonIcon> : null;
  // asChild: the icons go inside the slotted child (Slottable marks where its own children land).
  const content = !decorated
    ? children
    : asChild
      ? [start, <RadixSlot.Slottable key="label">{children}</RadixSlot.Slottable>, end]
      : [start, <React.Fragment key="label">{children}</React.Fragment>, end];
  // asChild has no native disabled: the slotted element is marked and taken out of the tab order.
  const slotDisabled = asChild && !!disabled;
  const element = (
    <Comp
      data-slot="button"
      data-variant={variant ?? "primary"}
      data-size={size ?? "md"}
      data-disabled={slotDisabled || undefined}
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={disabled}
      aria-busy={pending || undefined}
      aria-disabled={pending || slotDisabled || undefined}
      // No handler is created here, so a Server Component can render any Button (pending included):
      // blocking lives in ActivationGuard, a client module, and onClick is only passed through.
      onClick={pending || slotDisabled ? undefined : onClick}
      {...props}
      {...(slotDisabled ? { tabIndex: -1 } : null)}
    >
      {content}
    </Comp>
  );
  // The guard is mounted whenever pending (or asChild + disabled) is passed at all, even as false, so flipping
  // it never changes the tree and the element keeps its focus. A plain <Button> gets no guard and no client code.
  // asChild: the child's own onClick and href would still run, so the guard stops the click in the capture phase.
  const guarded = pendingProp !== undefined || (asChild && disabled !== undefined);
  return guarded ? (
    <ActivationGuard blocked={pending || slotDisabled} capture={asChild}>
      {element}
    </ActivationGuard>
  ) : (
    element
  );
}
