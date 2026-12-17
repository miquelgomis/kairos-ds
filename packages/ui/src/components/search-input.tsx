"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { useFormReset } from "../lib/form-reset.ts";
import { CloseIcon, SearchIcon } from "../lib/icons.tsx";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "./input-group.tsx";
import { Kbd } from "./kbd.tsx";

export interface SearchInputProps
  extends Omit<React.ComponentProps<"input">, "value" | "defaultValue" | "onChange" | "size" | "type"> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Called on Enter with the current text. */
  onSearch?: (value: string) => void;
  /** A key that focuses the field from anywhere with ⌘ (macOS) or Ctrl, e.g. "k". Shown as a hint. */
  shortcut?: string;
  /** Results are on their way: a thin bar runs under the field and aria-busy is set. */
  loading?: boolean;
  size?: "sm" | "md" | "lg";
  /** Class for the outer group (the input gets `className`). */
  groupClassName?: string;
  /** Accessible name of the clear button. */
  clearLabel?: string;
  /** Replace the leading search glyph (any source: svg, icon font in a data-icon span, img). Pass null to hide it. */
  icon?: React.ReactNode;
  /** Every string, for translation (placeholder and clearLabel win). Defaults in defaultSearchInputLabels. */
  labels?: Partial<SearchInputLabels>;
}

export interface SearchInputLabels {
  placeholder: string;
  clear: string;
  /** The modifier in the shortcut hint outside macOS, with its trailing space ("Strg " in German). */
  ctrl: string;
}

export const defaultSearchInputLabels: SearchInputLabels = {
  placeholder: "Search",
  clear: "Clear search",
  ctrl: "Ctrl ",
};

const noopSubscribe = () => () => {};

/** The platform, read after hydration; the server and the hydrating render say Mac. */
function useIsMac() {
  return React.useSyncExternalStore(noopSubscribe, () => /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent), () => true);
}

/**
 * A search field: leading glyph, clear button, optional ⌘K shortcut and a
 * quiet loading line. Escape clears; a second Escape leaves the field.
 */
export function SearchInput({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  onSearch,
  shortcut,
  loading = false,
  size = "md",
  className,
  groupClassName,
  clearLabel: clearLabelProp,
  icon,
  placeholder: placeholderProp,
  labels: labelsProp,
  onKeyDown,
  disabled,
  readOnly,
  ...props
}: SearchInputProps) {
  const labels = { ...defaultSearchInputLabels, ...labelsProp };
  const clearLabel = clearLabelProp ?? labels.clear;
  const placeholder = placeholderProp ?? labels.placeholder;
  const [internal, setInternal] = React.useState(defaultValue);
  const value = valueProp ?? internal;
  const inputRef = React.useRef<HTMLInputElement>(null);
  const mac = useIsMac();
  // A form reset brings an uncontrolled field back to defaultValue, as native inputs do.
  const resetRef = useFormReset(() => {
    if (valueProp === undefined) setInternal(defaultValue);
  });

  const set = (next: string) => {
    if (valueProp === undefined) setInternal(next);
    onValueChange?.(next);
  };

  React.useEffect(() => {
    if (!shortcut) return;
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === shortcut.toLowerCase()) {
        event.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shortcut]);

  return (
    <InputGroup
      ref={resetRef}
      data-slot="search-input"
      data-state={loading ? "loading" : value ? "filled" : "empty"}
      size={size}
      role="search"
      className={cn("overflow-hidden", groupClassName)}
    >
      {icon !== null && (
        <InputGroupAddon align="inline-start" aria-hidden="true">
          {icon ?? <SearchIcon />}
        </InputGroupAddon>
      )}
      <InputGroupInput
        ref={inputRef}
        data-slot="input-group-control"
        type="search"
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        readOnly={readOnly}
        aria-busy={loading || undefined}
        aria-keyshortcuts={shortcut ? `${mac ? "Meta" : "Control"}+${shortcut.toUpperCase()}` : undefined}
        autoComplete="off"
        spellCheck={false}
        onChange={(event) => set(event.target.value)}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented) return;
          if (event.key === "Enter") onSearch?.(value);
          if (event.key === "Escape") {
            // Read-only text is not cleared.
            if (value && !readOnly) {
              event.preventDefault();
              set("");
            } else if (!value) event.currentTarget.blur();
          }
        }}
        className={cn("[&::-webkit-search-cancel-button]:appearance-none", className)}
        {...props}
      />
      {(value || shortcut) && (
      <InputGroupAddon align="inline-end">
        {value ? (
          <InputGroupButton
            size="icon-xs"
            aria-label={clearLabel}
            data-slot="search-input-clear"
            disabled={disabled || readOnly}
            onClick={() => {
              set("");
              inputRef.current?.focus();
            }}
          >
            <CloseIcon aria-hidden className="size-3.5" />
          </InputGroupButton>
        ) : shortcut ? (
          <Kbd data-slot="search-input-shortcut" aria-hidden="true">
            {mac ? "⌘" : labels.ctrl}
            {shortcut.toUpperCase()}
          </Kbd>
        ) : null}
      </InputGroupAddon>
      )}
      {loading && (
        <span
          aria-hidden="true"
          data-slot="search-input-progress"
          className="pointer-events-none absolute inset-x-3 bottom-0 h-0.5 overflow-hidden rounded-full"
        >
          <span className="block h-full w-1/3 rounded-full animate-progress bg-foreground" />
        </span>
      )}
    </InputGroup>
  );
}
