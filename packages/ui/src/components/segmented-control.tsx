"use client";

import * as React from "react";
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { useFieldControl } from "./field.tsx";

export interface SegmentedControlProps extends React.ComponentProps<typeof RadioGroupPrimitive.Root> {
  size?: "sm" | "md" | "lg";
  /** Stretch segments to fill the width. */
  fullWidth?: boolean;
}

const SizeContext = React.createContext<"sm" | "md" | "lg">("md");

/** Radio groups are not labelable: find a Field's label and point aria-labelledby at it. */
function useLabelledBy(id: string | undefined, enabled: boolean) {
  const [labelId, setLabelId] = React.useState<string>();
  React.useEffect(() => {
    if (!id || !enabled) return;
    const label = document.querySelector<HTMLLabelElement>(`label[for="${id.replace(/["\\]/g, "\\$&")}"]`);
    if (!label) return;
    if (!label.id) label.id = `${id}-label`;
    setLabelId(label.id);
  }, [id, enabled]);
  return labelId;
}

const useIsomorphicLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

/**
 * Two to five mutually exclusive options shown side by side, like a radio
 * group dressed as a switch: view modes, time windows, autonomy levels.
 * The indicator slides to the choice, so the change is felt, not just seen.
 */
export function SegmentedControl({
  className,
  size = "md",
  fullWidth = false,
  value,
  defaultValue,
  onValueChange,
  children,
  ...props
}: SegmentedControlProps) {
  const field = useFieldControl(props);
  const { id: _id, "aria-describedby": _d, "aria-invalid": _i, ...rest } = props;
  const labelId = useLabelledBy(field.id, !props["aria-label"] && !props["aria-labelledby"]);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const [internal, setInternal] = React.useState(defaultValue);
  const current = value ?? internal;
  const [box, setBox] = React.useState<{ x: number; w: number; ready: boolean } | null>(null);

  useIsomorphicLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const measure = () => {
      const item = root.querySelector<HTMLElement>("[data-slot=segmented-control-item][data-state=checked]");
      if (!item) return setBox(null);
      setBox((prev) => ({ x: item.offsetLeft, w: item.offsetWidth, ready: prev !== null }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    return () => observer.disconnect();
  }, [current]);

  return (
    <SizeContext value={size}>
      <RadioGroupPrimitive.Root
        ref={rootRef}
        data-slot="segmented-control"
        data-size={size}
        orientation="horizontal"
        value={value}
        defaultValue={defaultValue}
        onValueChange={(next) => {
          setInternal(next);
          onValueChange?.(next);
        }}
        aria-labelledby={labelId}
        aria-describedby={field["aria-describedby"]}
        className={cn(
          "relative isolate inline-flex max-w-full items-center gap-0.5 rounded-full bg-foreground/10 p-1",
          "data-disabled:opacity-50",
          fullWidth && "flex w-full *:data-[slot=segmented-control-item]:flex-1",
          className,
        )}
        {...rest}
      >
        {box && (
          <span
            aria-hidden="true"
            data-slot="segmented-control-indicator"
            className={cn(
              "absolute inset-y-1 left-0 -z-10 rounded-full bg-card shadow-sm",
              box.ready && "transition-[translate,width] motion-layout",
            )}
            style={{ width: box.w, translate: `${box.x}px 0` }}
          />
        )}
        {children}
      </RadioGroupPrimitive.Root>
    </SizeContext>
  );
}

const itemSizes = {
  sm: "h-6 px-3 text-caption",
  md: "h-7 px-3.5 text-label",
  lg: "h-9 px-5 text-label",
} as const;

export function SegmentedControlItem({ className, ...props }: React.ComponentProps<typeof RadioGroupPrimitive.Item>) {
  const size = React.useContext(SizeContext);
  return (
    <RadioGroupPrimitive.Item
      data-slot="segmented-control-item"
      className={cn(
        "relative inline-flex min-w-0 items-center justify-center gap-1.5 rounded-full font-semibold whitespace-nowrap text-muted-foreground select-none",
        "pressable hover:text-foreground",
        "data-[state=checked]:text-foreground",
        "focus-ring",
        "disabled:pointer-events-none disabled:opacity-50",
        // icons from any source: svg, or an icon font / img wrapped in [data-icon]
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        "[&_[data-icon]]:pointer-events-none [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4",
        itemSizes[size],
        className,
      )}
      {...props}
    />
  );
}
