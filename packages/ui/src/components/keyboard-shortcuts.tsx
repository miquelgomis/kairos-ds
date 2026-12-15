"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { SearchIcon } from "../lib/icons.tsx";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./dialog.tsx";
import { Input } from "./input.tsx";
import { Kbd, KbdGroup } from "./kbd.tsx";

export interface Shortcut {
  /**
   * Keys as written: "mod+k" (⌘ on Apple, Ctrl elsewhere), "shift+?", "g i"
   * (a sequence: G then I), "alt+arrowup".
   */
  keys: string;
  description: React.ReactNode;
}

export interface ShortcutGroup {
  title: string;
  shortcuts: readonly Shortcut[];
}

const noopSubscribe = () => () => {};
const isApple = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);

const KEY_NAMES: Record<string, { apple: string; other: string; spoken: string }> = {
  mod: { apple: "⌘", other: "Ctrl", spoken: "Command" },
  meta: { apple: "⌘", other: "Win", spoken: "Command" },
  ctrl: { apple: "⌃", other: "Ctrl", spoken: "Control" },
  alt: { apple: "⌥", other: "Alt", spoken: "Option" },
  shift: { apple: "⇧", other: "Shift", spoken: "Shift" },
  enter: { apple: "↵", other: "Enter", spoken: "Enter" },
  escape: { apple: "Esc", other: "Esc", spoken: "Escape" },
  esc: { apple: "Esc", other: "Esc", spoken: "Escape" },
  arrowup: { apple: "↑", other: "↑", spoken: "Up arrow" },
  arrowdown: { apple: "↓", other: "↓", spoken: "Down arrow" },
  arrowleft: { apple: "←", other: "←", spoken: "Left arrow" },
  arrowright: { apple: "→", other: "→", spoken: "Right arrow" },
  backspace: { apple: "⌫", other: "Backspace", spoken: "Backspace" },
  space: { apple: "Space", other: "Space", spoken: "Space" },
  tab: { apple: "Tab", other: "Tab", spoken: "Tab" },
};

/** Display and spoken forms of a key, platform-correct. */
export function keyLabel(key: string, apple = isApple()): { text: string; spoken: string } {
  const k = key.toLowerCase();
  const known = KEY_NAMES[k];
  if (known) return { text: apple ? known.apple : known.other, spoken: k === "mod" && !apple ? "Control" : known.spoken };
  const text = key.length === 1 ? key.toUpperCase() : key.charAt(0).toUpperCase() + key.slice(1);
  return { text, spoken: text };
}

/** Every string of KeyboardShortcuts and ShortcutKeys. */
export interface KeyboardShortcutsLabels {
  title: string;
  /** Between the steps of a sequence: "G then I". */
  then: string;
  /**
   * Spoken names of keys, by lower-case key: { mod: "Comando", arrowup: "Flecha arriba" }.
   * `mod` is read as `ctrl` off Apple. Keys left out keep their English names.
   */
  keyNames: Partial<Record<string, string>>;
  filter: string;
  filterPlaceholder: string;
  noMatch: (query: string) => string;
}

export const defaultKeyboardShortcutsLabels: KeyboardShortcutsLabels = {
  title: "Keyboard shortcuts",
  then: "then",
  keyNames: {},
  filter: "Filter shortcuts",
  filterPlaceholder: "Filter, e.g. search",
  noMatch: (query) => `No shortcut matches “${query}”.`,
};

const ShortcutLabelsContext = React.createContext<KeyboardShortcutsLabels>(defaultKeyboardShortcutsLabels);

/** Render a shortcut as keycaps: "mod+k" → ⌘ K; "g i" → G then I. */
export function ShortcutKeys({
  keys,
  className,
  labels,
}: {
  keys: string;
  className?: string;
  /** Defaults to the surrounding KeyboardShortcuts' labels. */
  labels?: Partial<Pick<KeyboardShortcutsLabels, "then" | "keyNames">>;
}) {
  const inherited = React.useContext(ShortcutLabelsContext);
  const then = labels?.then ?? inherited.then;
  const keyNames = { ...inherited.keyNames, ...labels?.keyNames };
  // The platform is read after hydration, so server and client agree.
  const apple = React.useSyncExternalStore(noopSubscribe, isApple, () => false);
  const steps = keys.trim().split(/\s+/);
  return (
    <span data-slot="shortcut-keys" className={cn("inline-flex flex-wrap items-center gap-1.5", className)}>
      {steps.map((step, i) => (
        <React.Fragment key={i}>
          {i > 0 ? <span className="text-caption text-muted-foreground">{then}</span> : null}
          <KbdGroup>
            {step.split("+").map((k, j) => {
              const label = keyLabel(k, apple);
              const lower = k.toLowerCase();
              const spoken = keyNames[lower === "mod" && !apple ? "ctrl" : lower] ?? label.spoken;
              return (
                <Kbd key={j} aria-label={spoken !== label.text ? spoken : undefined}>
                  {label.text}
                </Kbd>
              );
            })}
          </KbdGroup>
        </React.Fragment>
      ))}
    </span>
  );
}

function matchesCombo(event: KeyboardEvent, combo: string): boolean {
  const parts = combo.toLowerCase().split("+");
  const key = parts.pop()!;
  const want = { mod: parts.includes("mod"), ctrl: parts.includes("ctrl"), alt: parts.includes("alt"), shift: parts.includes("shift"), meta: parts.includes("meta") };
  const apple = isApple();
  const metaOk = (want.mod && apple) || want.meta ? event.metaKey : !event.metaKey;
  const ctrlOk = (want.mod && !apple) || want.ctrl ? event.ctrlKey : !event.ctrlKey;
  const pressed = event.key.toLowerCase();
  // "?" and other shifted symbols: match the produced character and ignore shift.
  const symbol = key.length === 1 && !/[a-z0-9]/.test(key);
  const shiftOk = symbol || want.shift === event.shiftKey;
  return metaOk && ctrlOk && event.altKey === want.alt && shiftOk && (pressed === key || (key === "space" && pressed === " ") || (key === "esc" && pressed === "escape"));
}

/** True when a key press lands in a text field, select or contenteditable, where plain keys are typing. */
export function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el || typeof el.tagName !== "string") return false;
  return el.isContentEditable || /^(input|textarea|select)$/i.test(el.tagName);
}

/** True for a press of a modifier key on its own (Shift, Control, Alt, Meta…). */
export function isModifierKey(key: string): boolean {
  return ["shift", "control", "alt", "meta", "altgraph", "capslock", "fn", "os"].includes(key.toLowerCase());
}

export interface SequenceMatcher<I> {
  /** Steps matched so far, 0 to the sequence length. */
  readonly progress: number;
  /**
   * Feed one input (a key event, a key name, a swipe…). On a match progress
   * restarts at 0 and `matched` is true. A wrong input does not always start
   * over: ↑ ↑ ↑ still counts as the first two steps of ↑ ↑ ↓.
   */
  push(input: I, at?: number): { progress: number; matched: boolean };
  reset(): void;
}

/**
 * A sequence matcher with no DOM: steps of any type, an equality test, and a
 * timeout between inputs (0 for none). On a wrong input it keeps the longest
 * tail of what was typed that is still a start of the sequence.
 */
export function createSequenceMatcher<S, I>(
  steps: readonly S[],
  matches: (input: I, step: S) => boolean,
  { timeout = 1000 }: { timeout?: number } = {},
): SequenceMatcher<I> {
  let buffer: I[] = [];
  let last = -Infinity;
  const longestStart = () => {
    for (let k = Math.min(buffer.length, steps.length); k > 0; k--) {
      const offset = buffer.length - k;
      let ok = true;
      for (let j = 0; j < k && ok; j++) ok = matches(buffer[offset + j]!, steps[j]!);
      if (ok) return k;
    }
    return 0;
  };
  return {
    get progress() {
      return buffer.length;
    },
    push(input, at = Date.now()) {
      if (timeout > 0 && at - last > timeout) buffer = [];
      last = at;
      buffer.push(input);
      const progress = longestStart();
      if (steps.length > 0 && progress === steps.length) {
        buffer = [];
        return { progress, matched: true };
      }
      // Only the tail that still starts the sequence matters from here on.
      buffer = progress ? buffer.slice(-progress) : [];
      return { progress, matched: false };
    },
    reset() {
      buffer = [];
      last = -Infinity;
    },
  };
}

/**
 * Listen for a shortcut: "mod+k", "shift+?", or a sequence "g i". Ignored
 * while typing in a field unless the combo has a modifier.
 */
export function useHotkey(keys: string, handler: (event: KeyboardEvent) => void, { enabled = true }: { enabled?: boolean } = {}) {
  const handlerRef = React.useRef(handler);
  React.useLayoutEffect(() => {
    handlerRef.current = handler;
  });
  React.useEffect(() => {
    if (!enabled) return;
    const steps = keys.trim().toLowerCase().split(/\s+/);
    const matcher = createSequenceMatcher<string, KeyboardEvent>(steps, matchesCombo, { timeout: 1000 });
    const onKey = (event: KeyboardEvent) => {
      if (isModifierKey(event.key)) return;
      const step = steps[matcher.progress]!;
      const hasModifier = /(mod|ctrl|alt|meta)\+/.test(step);
      if (!hasModifier && isTypingTarget(event.target)) return;
      if (matcher.push(event).matched) {
        event.preventDefault();
        handlerRef.current(event);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [keys, enabled]);
}

export interface KeyboardShortcutsProps {
  groups: readonly ShortcutGroup[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The shortcut that opens the help. Default "shift+?"; pass null to open it only from your own button. */
  hotkey?: string | null;
  title?: string;
  description?: React.ReactNode;
  /** Show a filter field. Default true when there are more than 8 shortcuts. */
  searchable?: boolean;
  /** Every string, for translation. Defaults in defaultKeyboardShortcutsLabels. */
  labels?: Partial<KeyboardShortcutsLabels>;
}

function plain(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(plain).join(" ");
  if (React.isValidElement(node)) return plain((node.props as { children?: React.ReactNode }).children);
  return "";
}

/** The "?" help: every shortcut, grouped by area, searchable, with platform-correct keys. */
export function KeyboardShortcuts({
  groups,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  hotkey = "shift+?",
  title: titleProp,
  description,
  searchable,
  labels: labelsProp,
}: KeyboardShortcutsProps) {
  const labels = React.useMemo(() => ({ ...defaultKeyboardShortcutsLabels, ...labelsProp }), [labelsProp]);
  const title = titleProp ?? labels.title;
  const [openState, setOpenState] = React.useState(defaultOpen);
  const open = openProp ?? openState;
  const setOpen = (v: boolean) => {
    if (openProp === undefined) setOpenState(v);
    onOpenChange?.(v);
  };
  useHotkey(hotkey ?? "", () => setOpen(!open), { enabled: Boolean(hotkey) });
  const [query, setQuery] = React.useState("");
  const uid = React.useId();
  const total = groups.reduce((n, g) => n + g.shortcuts.length, 0);
  const showSearch = searchable ?? total > 8;
  const q = query.trim().toLowerCase();
  const filtered = groups
    .map((g) => ({ ...g, shortcuts: q ? g.shortcuts.filter((s) => `${plain(s.description)} ${s.keys} ${g.title}`.toLowerCase().includes(q)) : g.shortcuts }))
    .filter((g) => g.shortcuts.length > 0);

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) setQuery("");
      }}
    >
      <DialogContent data-slot="keyboard-shortcuts" className="max-w-2xl">
        <ShortcutLabelsContext value={labels}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        {showSearch ? (
          <Input
            type="search"
            aria-label={labels.filter}
            placeholder={labels.filterPlaceholder}
            startIcon={<SearchIcon />}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        ) : null}
        <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
          {filtered.map((group, gi) => (
            <section key={group.title} data-slot="keyboard-shortcuts-group" aria-labelledby={`${uid}-g${gi}`} className="grid content-start gap-1">
              <h3 id={`${uid}-g${gi}`} className="mb-1 font-display text-heading-4">
                {group.title}
              </h3>
              <dl className="grid">
                {group.shortcuts.map((s) => (
                  <div key={s.keys} data-slot="keyboard-shortcut" className="flex items-center justify-between gap-4 border-b border-border py-2 last:border-b-0">
                    <dt className="text-body-sm">{s.description}</dt>
                    <dd className="shrink-0">
                      <ShortcutKeys keys={s.keys} />
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
          {filtered.length === 0 ? <p className="text-body-sm text-muted-foreground sm:col-span-2">{labels.noMatch(query)}</p> : null}
        </div>
        </ShortcutLabelsContext>
      </DialogContent>
    </Dialog>
  );
}
