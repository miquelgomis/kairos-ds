"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { ChevronRightIcon } from "../lib/icons.tsx";

type TreeContextValue = {
  expanded: ReadonlySet<string>;
  toggle: (value: string, open?: boolean) => void;
  selected: string | undefined;
  select: (value: string) => void;
  focused: string | undefined;
  setFocused: (value: string) => void;
};
const TreeContext = React.createContext<TreeContextValue | null>(null);
const LevelContext = React.createContext(1);

function useTree() {
  const ctx = React.useContext(TreeContext);
  if (!ctx) throw new Error("TreeItem must be used inside <TreeView>.");
  return ctx;
}

export interface TreeViewProps extends Omit<React.ComponentProps<"ul">, "onSelect"> {
  /** Values of expanded branches, controlled. */
  expanded?: readonly string[];
  defaultExpanded?: readonly string[];
  onExpandedChange?: (expanded: string[]) => void;
  /** Selected item value, controlled. */
  selected?: string;
  defaultSelected?: string;
  onSelectedChange?: (value: string) => void;
}

const itemSelector = '[role="treeitem"]';

/**
 * A hierarchical list (files, folders, outlines) following the WAI-ARIA tree
 * pattern: one tab stop, arrows to move, Right/Left to open and close.
 */
export function TreeView({
  expanded: expandedProp,
  defaultExpanded = [],
  onExpandedChange,
  selected: selectedProp,
  defaultSelected,
  onSelectedChange,
  className,
  onKeyDown,
  children,
  ...props
}: TreeViewProps) {
  const [expandedState, setExpandedState] = React.useState<readonly string[]>(defaultExpanded);
  const expandedList = expandedProp ?? expandedState;
  const expanded = React.useMemo(() => new Set(expandedList), [expandedList]);
  const [selectedState, setSelectedState] = React.useState(defaultSelected);
  const selected = selectedProp ?? selectedState;
  const [focused, setFocused] = React.useState<string | undefined>(selected);
  const ref = React.useRef<HTMLUListElement>(null);

  const setOpen = React.useCallback(
    (values: string[], open: boolean | undefined) => {
      const next = new Set(expandedList);
      let changed = false;
      for (const value of values) {
        const willOpen = open ?? !next.has(value);
        if (willOpen === next.has(value)) continue;
        if (willOpen) next.add(value);
        else next.delete(value);
        changed = true;
      }
      if (!changed) return;
      const list = [...next];
      if (expandedProp === undefined) setExpandedState(list);
      onExpandedChange?.(list);
    },
    [expandedList, expandedProp, onExpandedChange],
  );
  const toggle = React.useCallback((value: string, open?: boolean) => setOpen([value], open), [setOpen]);

  const select = React.useCallback(
    (value: string) => {
      if (selectedProp === undefined) setSelectedState(value);
      onSelectedChange?.(value);
    },
    [selectedProp, onSelectedChange],
  );

  // Make sure exactly one item is in the tab order, even before anything is focused. Items come
  // and go with the children and with branches opening and closing.
  React.useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const current = focused ? root.querySelector(`${itemSelector}[data-value="${CSS.escape(focused)}"]`) : null;
    if (!current) {
      const first = root.querySelector<HTMLElement>(itemSelector);
      if (first?.dataset.value) setFocused(first.dataset.value);
    }
  }, [focused, expanded, children]);

  const ctx = React.useMemo(
    () => ({ expanded, toggle, selected, select, focused, setFocused }),
    [expanded, toggle, selected, select, focused],
  );

  const handleKeyDown = (event: React.KeyboardEvent<HTMLUListElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const root = ref.current;
    const current = (event.target as HTMLElement).closest<HTMLElement>(itemSelector);
    if (!root || !current) return;
    const items = Array.from(root.querySelectorAll<HTMLElement>(itemSelector)).filter(
      (el) => el.getAttribute("aria-disabled") !== "true",
    );
    const index = items.indexOf(current);
    const value = current.dataset.value ?? "";
    const isBranch = current.hasAttribute("aria-expanded");
    const isOpen = current.getAttribute("aria-expanded") === "true";
    const move = (el: HTMLElement | undefined) => {
      if (!el?.dataset.value) return;
      event.preventDefault();
      setFocused(el.dataset.value);
      el.focus();
    };
    // In right-to-left text the arrow that points to the start (opens) is ArrowLeft.
    const rtl = getComputedStyle(root).direction === "rtl";
    const key =
      rtl && event.key === "ArrowRight" ? "ArrowLeft" : rtl && event.key === "ArrowLeft" ? "ArrowRight" : event.key;
    switch (key) {
      case "ArrowDown":
        move(items[index + 1]);
        break;
      case "ArrowUp":
        move(items[index - 1]);
        break;
      case "Home":
        move(items[0]);
        break;
      case "End":
        move(items[items.length - 1]);
        break;
      case "ArrowRight":
        event.preventDefault();
        if (isBranch && !isOpen) toggle(value, true);
        else if (isBranch) move(items[index + 1]);
        break;
      case "ArrowLeft": {
        event.preventDefault();
        if (isBranch && isOpen) toggle(value, false);
        else move(current.parentElement?.closest<HTMLElement>(itemSelector) ?? undefined);
        break;
      }
      case "Enter":
        event.preventDefault();
        if (current.getAttribute("aria-disabled") === "true") break;
        select(value);
        if (isBranch) toggle(value);
        break;
      case " ":
        event.preventDefault();
        if (current.getAttribute("aria-disabled") !== "true") select(value);
        break;
      case "*": {
        // Expand every sibling branch at this level.
        event.preventDefault();
        const siblings = Array.from(current.parentElement?.children ?? []).filter(
          (el): el is HTMLElement => el instanceof HTMLElement && el.getAttribute("aria-expanded") === "false",
        );
        // one update: toggling each in turn would start every time from the same expanded list
        setOpen(siblings.flatMap((el) => (el.dataset.value ? [el.dataset.value] : [])), true);
        break;
      }
      default:
        if (event.key.length === 1 && /\S/.test(event.key)) {
          // Type-ahead: next item whose label starts with the typed character.
          const char = event.key.toLowerCase();
          const ordered = [...items.slice(index + 1), ...items.slice(0, index)];
          move(ordered.find((el) => (el.dataset.label ?? "").toLowerCase().startsWith(char)));
        }
    }
  };

  return (
    <TreeContext.Provider value={ctx}>
      <LevelContext.Provider value={1}>
        <ul
          ref={ref}
          role="tree"
          data-slot="tree-view"
          className={cn("grid gap-px text-body-sm", className)}
          onKeyDown={handleKeyDown}
          {...props}
        >
          {children}
        </ul>
      </LevelContext.Provider>
    </TreeContext.Provider>
  );
}

export interface TreeItemProps extends Omit<React.ComponentProps<"li">, "value"> {
  value: string;
  /** The visible name. Also used for type-ahead when it is a string. */
  label: React.ReactNode;
  /** Leading icon. Pass a pair via a function to swap on open: (open) => icon. */
  icon?: React.ReactNode | ((open: boolean) => React.ReactNode);
  /** Right-aligned detail: size, status letter, count. */
  trailing?: React.ReactNode;
  /** Plain-text name for type-ahead when `label` is not a string. */
  textValue?: string;
  disabled?: boolean;
  /** Treat as a branch even with no children yet (e.g. lazily loaded). */
  isBranch?: boolean;
}

export function TreeItem({
  value,
  label,
  icon,
  trailing,
  textValue,
  disabled = false,
  isBranch,
  children,
  className,
  onClick,
  onFocus,
  ...props
}: TreeItemProps) {
  const tree = useTree();
  const level = React.useContext(LevelContext);
  const branch = isBranch ?? React.Children.count(children) > 0;
  const open = branch && tree.expanded.has(value);
  const isSelected = tree.selected === value;
  const glyph = typeof icon === "function" ? icon(open) : icon;
  return (
    <li
      role="treeitem"
      data-slot="tree-item"
      data-value={value}
      data-label={textValue ?? (typeof label === "string" ? label : "")}
      data-state={branch ? (open ? "open" : "closed") : undefined}
      data-selected={isSelected || undefined}
      aria-level={level}
      aria-expanded={branch ? open : undefined}
      aria-selected={isSelected}
      aria-disabled={disabled || undefined}
      tabIndex={tree.focused === value ? 0 : -1}
      className={cn(
        "group/tree-item outline-none",
        // ring the row of this item only (descendant rows are not affected)
        "[&:focus-visible>[data-slot=tree-item-row]]:outline-2 [&:focus-visible>[data-slot=tree-item-row]]:-outline-offset-2 [&:focus-visible>[data-slot=tree-item-row]]:outline-ring",
        className,
      )}
      onFocus={(event) => {
        onFocus?.(event);
        if (event.target === event.currentTarget) tree.setFocused(value);
      }}
      onClick={(event) => {
        onClick?.(event);
        event.stopPropagation();
        if (event.defaultPrevented || disabled) return;
        tree.setFocused(value);
        tree.select(value);
        if (branch) tree.toggle(value);
      }}
      {...props}
    >
      <div
        data-slot="tree-item-row"
        data-selected={isSelected || undefined}
        data-disabled={disabled || undefined}
        className={cn(
          "flex h-8 cursor-default items-center gap-2 rounded-md ps-1.5 pe-2.5 select-none",
          "transition-colors motion-hover hover:bg-accent hover:text-accent-foreground",
          // the selected item: the pink selected fill
          "data-selected:bg-highlight data-selected:font-semibold data-selected:text-highlight-foreground",
          "forced-colors:data-selected:forced-color-adjust-none forced-colors:data-selected:bg-[Highlight] forced-colors:data-selected:text-[HighlightText]",
          "data-disabled:pointer-events-none data-disabled:opacity-50",
          // icons from any source: svg, or an icon font / img wrapped in [data-icon]
          "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
          "[&_[data-icon]]:pointer-events-none [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4",
        )}
      >
        {branch ? (
          <ChevronRightIcon
            data-slot="tree-item-chevron"
            aria-hidden
            className={cn(
              "size-3.5 opacity-70 transition-[rotate] motion-release rtl:-scale-x-100",
              open && "rotate-90 rtl:-rotate-90",
            )}
          />
        ) : (
          <span aria-hidden="true" className="size-3.5 shrink-0" />
        )}
        {glyph ? (
          <span data-slot="tree-item-icon" aria-hidden className={cn("flex shrink-0", !isSelected && "text-muted-foreground")}>
            {glyph}
          </span>
        ) : null}
        <span data-slot="tree-item-label" className="min-w-0 flex-1 truncate">
          {label}
        </span>
        {trailing ? (
          <span data-slot="tree-item-trailing" className={cn("ms-2 shrink-0 text-caption tabular-nums", !isSelected && "text-muted-foreground")}>
            {trailing}
          </span>
        ) : null}
      </div>
      {open && React.Children.count(children) > 0 ? (
        <LevelContext.Provider value={level + 1}>
          <ul
            role="group"
            data-slot="tree-item-group"
            className="ms-[0.8125rem] grid gap-px border-s-2 border-foreground/15 ps-1.5 animate-fade-in"
          >
            {children}
          </ul>
        </LevelContext.Provider>
      ) : null}
    </li>
  );
}
