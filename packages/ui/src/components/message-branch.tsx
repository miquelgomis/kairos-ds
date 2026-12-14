"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { ChevronLeftIcon, ChevronRightIcon } from "../lib/icons.tsx";

interface MessageBranchContextValue {
  index: number;
  count: number;
  setIndex: (index: number) => void;
  setCount: (count: number) => void;
  label: string;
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
}

/**
 * Alternatives for one turn: regenerated answers or edited prompts. Only
 * one shows at a time; the picker reads "2 / 3" and moves between them.
 * New branches open on the latest by passing `index`.
 */
export function MessageBranch({ index: indexProp, defaultIndex = 0, onIndexChange, label = "Response", className, ...props }: MessageBranchProps) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultIndex);
  const [count, setCount] = React.useState(0);
  const index = Math.min(indexProp ?? uncontrolled, Math.max(0, count - 1));
  const setIndex = React.useCallback(
    (next: number) => {
      setUncontrolled(next);
      onIndexChange?.(next);
    },
    [onIndexChange],
  );
  const ctx = React.useMemo(() => ({ index, count, setIndex, setCount, label }), [index, count, setIndex, label]);
  return (
    <MessageBranchContext value={ctx}>
      <div data-slot="message-branch" data-index={index} data-count={count} className={cn("group/branch grid gap-2", className)} {...props} />
    </MessageBranchContext>
  );
}

/** Holds every branch as a child; renders the current one. */
export function MessageBranchContent({ className, children, ...props }: React.ComponentProps<"div">) {
  const { index, setCount } = useBranch("MessageBranchContent");
  const branches = React.Children.toArray(children).filter(React.isValidElement);
  React.useLayoutEffect(() => setCount(branches.length), [branches.length, setCount]);
  return (
    <div data-slot="message-branch-content" className={cn("grid", className)} {...props}>
      <React.Fragment key={index}>{branches[index]}</React.Fragment>
    </div>
  );
}

/** Previous, position, next. Hidden when there is only one branch. */
export function MessageBranchPicker({ className, ...props }: React.ComponentProps<"div">) {
  const { index, count, setIndex, label } = useBranch("MessageBranchPicker");
  if (count < 2) return null;
  const go = (next: number) => {
    if (next < 0 || next >= count) return;
    setIndex(next);
    announce(`${label} ${next + 1} of ${count}`);
  };
  const atStart = index === 0;
  const atEnd = index === count - 1;
  return (
    <div
      role="group"
      aria-label={`${label}s`}
      data-slot="message-branch-picker"
      className={cn("inline-flex w-fit items-center gap-0.5 text-caption font-medium text-muted-foreground", className)}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") go(index - 1);
        else if (event.key === "ArrowRight") go(index + 1);
        else return;
        event.preventDefault();
      }}
      {...props}
    >
      <BranchButton label={`Previous ${label.toLowerCase()}`} disabled={atStart} onClick={() => go(index - 1)}>
        <ChevronLeftIcon aria-hidden="true" className="rtl:rotate-180" />
      </BranchButton>
      <span data-slot="message-branch-position" className="min-w-10 text-center tabular-nums">
        <span aria-hidden="true">
          {index + 1} / {count}
        </span>
        <span className="sr-only">
          {label} {index + 1} of {count}
        </span>
      </span>
      <BranchButton label={`Next ${label.toLowerCase()}`} disabled={atEnd} onClick={() => go(index + 1)}>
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
