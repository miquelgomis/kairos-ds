"use client";

import * as React from "react";
import { logicalKey } from "../lib/direction.ts";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { ChevronLeftIcon, ChevronRightIcon } from "../lib/icons.tsx";
import { useLocale } from "./locale-provider.tsx";

type Fmt = (n: number) => string;

/** Every string of the picker. `label` is what a branch is called ("Response"). */
export interface MessageBranchLabels {
  /** Default of the label prop. */
  label: string;
  /** Name of the picker group: "Responses". */
  group: (label: string) => string;
  previous: (label: string) => string;
  next: (label: string) => string;
  /** Spoken position, also announced on change: "Response 2 of 3". */
  position: (label: string, position: number, count: number, fmt: Fmt) => string;
}

export const defaultMessageBranchLabels: MessageBranchLabels = {
  label: "Response",
  group: (label) => `${label}s`,
  previous: (label) => `Previous ${label.toLowerCase()}`,
  next: (label) => `Next ${label.toLowerCase()}`,
  position: (label, i, n, f) => `${label} ${f(i)} of ${f(n)}`,
};

interface MessageBranchContextValue {
  index: number;
  /** The requested index before clamping, so Content can clamp it to its own branches in the first render. */
  requested: number;
  count: number;
  setIndex: (index: number) => void;
  setCount: (count: number) => void;
  label: string;
  labels: MessageBranchLabels;
}

const MessageBranchContext = React.createContext<MessageBranchContextValue | null>(null);

function useBranch(part: string) {
  const ctx = React.useContext(MessageBranchContext);
  if (!ctx) throw new Error(`<${part}> must be used inside <MessageBranch>`);
  return ctx;
}

export interface MessageBranchProps extends React.ComponentProps<"div"> {
  /** Zero-based index of the shown branch (controlled). */
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  /** What a branch is called: "Response", "Version", "Draft". Default "Response". */
  label?: string;
  /** Every string of the picker, for translation. Defaults in defaultMessageBranchLabels. */
  labels?: Partial<MessageBranchLabels>;
}

/**
 * Alternatives for one turn: regenerated answers or edited prompts. Only
 * one shows at a time; the picker reads "2 / 3" and moves between them.
 * New branches open on the latest by passing `index`.
 */
export function MessageBranch({ index: indexProp, defaultIndex = 0, onIndexChange, label: labelProp, labels: labelsProp, className, ...props }: MessageBranchProps) {
  const labels = React.useMemo(() => ({ ...defaultMessageBranchLabels, ...labelsProp }), [labelsProp]);
  const label = labelProp ?? labels.label;
  const [uncontrolled, setUncontrolled] = React.useState(defaultIndex);
  const [count, setCount] = React.useState(0);
  const requested = indexProp ?? uncontrolled;
  // Before Content reports the count (server render, first client render) only the lower bound is known.
  const index = clampIndex(requested, count || Infinity);
  const setIndex = React.useCallback(
    (next: number) => {
      setUncontrolled(next);
      onIndexChange?.(next);
    },
    [onIndexChange],
  );
  const ctx = React.useMemo(() => ({ index, requested, count, setIndex, setCount, label, labels }), [index, requested, count, setIndex, label, labels]);
  return (
    <MessageBranchContext value={ctx}>
      <div data-slot="message-branch" data-index={index} data-count={count} className={cn("group/branch grid gap-2", className)} {...props} />
    </MessageBranchContext>
  );
}

/** A whole index within 0…count-1; NaN and negatives read as 0. */
function clampIndex(index: number, count: number): number {
  const whole = Number.isFinite(index) ? Math.trunc(index) : 0;
  return Math.max(0, Math.min(whole, count - 1));
}

/** Holds every branch as a child; renders the current one. */
export function MessageBranchContent({ className, children, ...props }: React.ComponentProps<"div">) {
  const { requested, setCount } = useBranch("MessageBranchContent");
  const branches = React.Children.toArray(children).filter(React.isValidElement);
  // Clamped against the branches here, not the count state, so the server HTML shows the right one.
  const index = clampIndex(requested, branches.length);
  React.useLayoutEffect(() => setCount(branches.length), [branches.length, setCount]);
  return (
    <div data-slot="message-branch-content" className={cn("grid", className)} {...props}>
      <React.Fragment key={index}>{branches[index]}</React.Fragment>
    </div>
  );
}

/** Previous, position, next. Hidden when there is only one branch. */
export function MessageBranchPicker({ className, ...props }: React.ComponentProps<"div">) {
  const { index, count, setIndex, label, labels } = useBranch("MessageBranchPicker");
  const { locale } = useLocale();
  const fmt: Fmt = (n) => formatNumber(n, locale);
  if (count < 2) return null;
  const go = (next: number) => {
    if (next < 0 || next >= count) return;
    setIndex(next);
    announce(labels.position(label, next + 1, count, fmt));
  };
  const atStart = index === 0;
  const atEnd = index === count - 1;
  return (
    <div
      role="group"
      aria-label={labels.group(label)}
      data-slot="message-branch-picker"
      className={cn("inline-flex w-fit items-center gap-0.5 text-caption font-medium text-muted-foreground", className)}
      onKeyDown={(event) => {
        const key = logicalKey(event);
        if (key === "ArrowLeft") go(index - 1);
        else if (key === "ArrowRight") go(index + 1);
        else return;
        event.preventDefault();
      }}
      {...props}
    >
      <BranchButton label={labels.previous(label)} disabled={atStart} onClick={() => go(index - 1)}>
        <ChevronLeftIcon aria-hidden="true" className="rtl:rotate-180" />
      </BranchButton>
      <span data-slot="message-branch-position" className="min-w-10 text-center tabular-nums">
        <span aria-hidden="true">
          {fmt(index + 1)} / {fmt(count)}
        </span>
        <span className="sr-only">{labels.position(label, index + 1, count, fmt)}</span>
      </span>
      <BranchButton label={labels.next(label)} disabled={atEnd} onClick={() => go(index + 1)}>
        <ChevronRightIcon aria-hidden="true" className="rtl:rotate-180" />
      </BranchButton>
    </div>
  );
}

function BranchButton({ label, disabled, onClick, children }: { label: string; disabled: boolean; onClick: () => void; children: React.ReactNode }) {
  // aria-disabled keeps focus on the button at either end.
  return (
    <button
      type="button"
      data-slot="message-branch-button"
      aria-label={label}
      aria-disabled={disabled || undefined}
      onClick={disabled ? undefined : onClick}
      className={cn(
        "grid size-7 place-content-center rounded-full pressable hover:bg-accent hover:text-foreground focus-ring",
        "aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:hover:bg-transparent aria-disabled:hover:text-muted-foreground",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5",
      )}
    >
      {children}
    </button>
  );
}
