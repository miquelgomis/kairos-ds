"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";

interface CompareSliderContextValue {
  value: number;
  orientation: "horizontal" | "vertical";
}

const CompareSliderContext = React.createContext<CompareSliderContextValue>({ value: 50, orientation: "horizontal" });

export interface CompareSliderProps extends Omit<React.ComponentProps<"div">, "onChange" | "defaultValue"> {
  /** Name of the range input. Default "Before and after". */
  label?: string;
  /** Share of the "before" layer shown, 0–100. */
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  /** "horizontal": the divider moves sideways. "vertical": up and down. Default "horizontal". */
  orientation?: "horizontal" | "vertical";
  /** Keyboard step in percent. Default 1 (Page Up/Down move 10). */
  step?: number;
  /** Spoken value. Default `${n}% before`. */
  getValueText?: (value: number) => string;
}

/**
 * Two pictures in one frame with a divider you drag: a photo edit, a redesign,
 * a repair. The divider is a native range input underneath, so arrow keys,
 * Home, End, Page Up and Page Down work and screen readers hear "62% before".
 * Click or drag anywhere on the picture to move it.
 */
export function CompareSlider({
  label = "Before and after",
  value: valueProp,
  defaultValue = 50,
  onValueChange,
  orientation = "horizontal",
  step = 1,
  getValueText = (v) => `${v}% before`,
  className,
  children,
  ...props
}: CompareSliderProps) {
  const [internal, setInternal] = React.useState(defaultValue);
  const raw = valueProp ?? internal;
  // NaN or out of range never reaches the picture or the screen reader: both read the same clamped value.
  const value = Number.isFinite(raw) ? Math.max(0, Math.min(100, raw)) : 50;
  const frame = React.useRef<HTMLDivElement>(null);
  const input = React.useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = React.useState(false);

  const set = React.useCallback(
    (next: number) => {
      const clamped = Math.round(Math.max(0, Math.min(100, next)) * 10) / 10;
      if (valueProp === undefined) setInternal(clamped);
      onValueChange?.(clamped);
    },
    [valueProp, onValueChange],
  );

  const fromPointer = (event: { clientX: number; clientY: number }) => {
    const el = frame.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (orientation === "vertical") {
      set(((event.clientY - rect.top) / (rect.height || 1)) * 100);
      return;
    }
    const rtl = getComputedStyle(el).direction === "rtl";
    const ratio = (event.clientX - rect.left) / (rect.width || 1);
    set((rtl ? 1 - ratio : ratio) * 100);
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    if ((event.target as Element).closest("a, button:not([data-slot=compare-slider-handle])")) return;
    event.preventDefault();
    input.current?.focus({ preventScroll: true });
    fromPointer(event);
    setDragging(true);
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  return (
    <CompareSliderContext value={{ value, orientation }}>
      <div
        ref={frame}
        data-slot="compare-slider"
        data-orientation={orientation}
        data-state={dragging ? "dragging" : "idle"}
        onPointerDown={onPointerDown}
        onPointerMove={(e) => dragging && fromPointer(e)}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
        style={{ "--compare": `${value}%` } as React.CSSProperties}
        className={cn(
          "group/compare relative isolate grid overflow-hidden rounded-2xl bg-foreground/10 select-none",
          orientation === "horizontal" ? "cursor-ew-resize touch-pan-y" : "cursor-ns-resize touch-pan-x",
          className,
        )}
        {...props}
      >
        {children}
        <CompareSliderDivider />
        <input
          ref={input}
          type="range"
          min={0}
          max={100}
          step={step}
          value={value}
          aria-label={label}
          aria-valuetext={getValueText(Math.round(value))}
          aria-orientation={orientation}
          data-slot="compare-slider-input"
          onChange={(e) => set(Number(e.currentTarget.value))}
          onKeyDown={(e) => {
            // vertical: Down moves the divider down, matching what the eye sees
            if (orientation !== "vertical") return;
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              set(value + (e.key === "ArrowDown" ? step : -step));
            }
          }}
          className="peer sr-only"
        />
      </div>
    </CompareSliderContext>
  );
}

export interface CompareSliderLayerProps extends React.ComponentProps<"div"> {
  /** "before" is clipped to the divider; "after" fills the frame underneath. */
  side: "before" | "after";
}

/** One picture. Put an img (or anything) inside; both layers share the frame's size, so nothing shifts. */
export function CompareSliderLayer({ side, className, style, ...props }: CompareSliderLayerProps) {
  const { orientation } = React.use(CompareSliderContext);
  const clip =
    side === "before"
      ? orientation === "horizontal"
        ? "[clip-path:inset(0_calc(100%-var(--compare))_0_0)] rtl:[clip-path:inset(0_0_0_calc(100%-var(--compare)))]"
        : "[clip-path:inset(0_0_calc(100%-var(--compare))_0)]"
      : "";
  return (
    <div
      data-slot="compare-slider-layer"
      data-side={side}
      className={cn(
        "relative [grid-area:1/1] [&>img]:size-full [&>img]:object-cover [&>img]:pointer-events-none",
        side === "before" && "z-10",
        clip,
        className,
      )}
      style={style}
      {...props}
    />
  );
}

export interface CompareSliderLabelProps extends React.ComponentProps<"span"> {
  side: "before" | "after";
}

/** "Before" / "After" tag in the layer's corner. It fades when the divider covers it. */
export function CompareSliderLabel({ side, className, ...props }: CompareSliderLabelProps) {
  const { value, orientation } = React.use(CompareSliderContext);
  const hidden = side === "before" ? value < 18 : value > 82;
  return (
    <span
      aria-hidden="true"
      data-slot="compare-slider-label"
      data-side={side}
      data-state={hidden ? "hidden" : "visible"}
      className={cn(
        "pointer-events-none absolute z-20 inline-flex h-6 items-center rounded-full border border-border bg-card px-2.5 text-caption font-semibold text-foreground",
        "transition-opacity motion-hover data-[state=hidden]:opacity-0",
        orientation === "horizontal"
          ? cn("bottom-3", side === "before" ? "start-3" : "end-3")
          : cn("end-3", side === "before" ? "top-3" : "bottom-3"),
        className,
      )}
      {...props}
    />
  );
}

/** The divider line and its handle. Rendered for you; the handle shows the input's focus ring. */
function CompareSliderDivider() {
  const { orientation } = React.use(CompareSliderContext);
  const horizontal = orientation === "horizontal";
  return (
    <div
      aria-hidden="true"
      data-slot="compare-slider-divider"
      className={cn(
        "pointer-events-none absolute z-20",
        horizontal
          ? "inset-y-0 start-(--compare) w-0.5 -ms-px bg-card ring-1 ring-border"
          : "inset-x-0 top-(--compare) h-0.5 -mt-px bg-card ring-1 ring-border",
      )}
    >
      <span
        data-slot="compare-slider-handle"
        className={cn(
          "absolute grid size-9 place-items-center rounded-full border border-border bg-card text-foreground shadow-md",
          horizontal ? "top-1/2 -mt-4.5 -ms-4.5 start-0" : "left-1/2 -ml-4.5 -mt-4.5 top-0",
          "transition-[scale] motion-release group-data-[state=dragging]/compare:scale-110",
          // the input is visually hidden; its focus is drawn here
          "group-has-[input:focus-visible]/compare:outline-2 group-has-[input:focus-visible]/compare:outline-offset-2 group-has-[input:focus-visible]/compare:outline-ring",
        )}
      >
        <svg viewBox="0 0 16 16" className={cn("size-4", !horizontal && "rotate-90")} fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 4.5L2.5 8 6 11.5M10 4.5l3.5 3.5-3.5 3.5" />
        </svg>
      </span>
    </div>
  );
}
