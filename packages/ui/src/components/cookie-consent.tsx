"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { Button } from "./button.tsx";
import { Switch } from "./switch.tsx";

export interface CookieCategory {
  id: string;
  label: string;
  description?: React.ReactNode;
  /** Strictly necessary: always on, cannot be switched off. */
  required?: boolean;
}

export type CookiePreferences = Record<string, boolean>;
export type CookieDecision = "accept-all" | "reject-all" | "custom";

export interface StoredCookieConsent {
  preferences: CookiePreferences;
  decision: CookieDecision;
  decidedAt: string;
  version?: string;
}

/** Read a decision saved by CookieConsent's storageKey, or null. Safe on the server. */
export function readCookieConsent(storageKey: string): StoredCookieConsent | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(storageKey);
    return raw ? (JSON.parse(raw) as StoredCookieConsent) : null;
  } catch {
    return null;
  }
}

const noopSubscribe = () => () => {};

function allTo(categories: readonly CookieCategory[], value: boolean): CookiePreferences {
  return Object.fromEntries(categories.map((c) => [c.id, c.required ? true : value]));
}

export interface CookieConsentProps extends Omit<React.ComponentProps<"section">, "title"> {
  categories: readonly CookieCategory[];
  /** Called once per decision with the full set of preferences. */
  onDecision?: (preferences: CookiePreferences, decision: CookieDecision) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Persist the decision in localStorage under this key and stay closed once decided. */
  storageKey?: string;
  /** Bump to ask again after the policy changes. */
  version?: string;
  /** bottom: a full-width bar. corner: a card in the bottom-left. inline: in the flow (previews, settings pages). */
  position?: "bottom" | "corner" | "inline";
  title?: React.ReactNode;
  /** What is collected and why, with a link to the policy. */
  description?: React.ReactNode;
  acceptLabel?: string;
  rejectLabel?: string;
  customiseLabel?: string;
  saveLabel?: string;
  /** Every string, for translation. title, description and the *Label props win. Defaults in defaultCookieConsentLabels. */
  labels?: Partial<CookieConsentLabels>;
}

export interface CookieConsentLabels {
  title: string;
  description: string;
  accept: string;
  reject: string;
  customise: string;
  save: string;
  /** Name of the category switches. */
  categories: string;
  alwaysOn: string;
}

export const defaultCookieConsentLabels: CookieConsentLabels = {
  title: "Cookies on this site",
  description:
    "We use necessary cookies to make the site work. With your permission we also use cookies to understand how it is used and to improve it. Nothing optional is on until you say so.",
  accept: "Accept all",
  reject: "Reject all",
  customise: "Customise",
  save: "Save choices",
  categories: "Cookie categories",
  alwaysOn: "Always on",
};

/**
 * A consent banner that treats no as an answer: Reject all is exactly as
 * prominent as Accept all, nothing optional is pre-ticked, and every category
 * can be chosen on its own. It does not block the page or steal focus.
 */
export function CookieConsent({
  categories,
  onDecision,
  open: openProp,
  defaultOpen = true,
  onOpenChange,
  storageKey,
  version,
  position = "bottom",
  title: titleProp,
  description: descriptionProp,
  acceptLabel: acceptLabelProp,
  rejectLabel: rejectLabelProp,
  customiseLabel: customiseLabelProp,
  saveLabel: saveLabelProp,
  labels: labelsProp,
  className,
  ...props
}: CookieConsentProps) {
  const l = { ...defaultCookieConsentLabels, ...labelsProp };
  const title = titleProp ?? l.title;
  const description = descriptionProp ?? l.description;
  const acceptLabel = acceptLabelProp ?? l.accept;
  const rejectLabel = rejectLabelProp ?? l.reject;
  const customiseLabel = customiseLabelProp ?? l.customise;
  const saveLabel = saveLabelProp ?? l.save;
  const id = React.useId();
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(storageKey ? false : defaultOpen);
  const open = openProp ?? uncontrolledOpen;
  const setOpen = (next: boolean) => {
    if (openProp === undefined) setUncontrolledOpen(next);
    onOpenChange?.(next);
  };
  const [customising, setCustomising] = React.useState(false);
  const [preferences, setPreferences] = React.useState<CookiePreferences>(() => allTo(categories, false));
  const panelRef = React.useRef<HTMLDivElement>(null);

  // Stored decisions are read after hydration so server and client agree, once per key and version.
  const hydrated = React.useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [readFor, setReadFor] = React.useState<string | null>(null);
  const readKey = hydrated && storageKey ? `${storageKey}@${version}` : null;
  if (storageKey && readKey !== null && readKey !== readFor) {
    setReadFor(readKey);
    const stored = readCookieConsent(storageKey);
    if (stored && stored.version === version) {
      setPreferences({ ...allTo(categories, false), ...stored.preferences });
      if (openProp === undefined) setUncontrolledOpen(false);
    } else if (openProp === undefined) {
      setUncontrolledOpen(defaultOpen);
    }
  }

  React.useEffect(() => {
    if (customising) panelRef.current?.querySelector<HTMLElement>("button[role=switch]:not(:disabled)")?.focus();
  }, [customising]);

  const decide = (next: CookiePreferences, decision: CookieDecision) => {
    setPreferences(next);
    if (storageKey) {
      try {
        const record: StoredCookieConsent = { preferences: next, decision, decidedAt: new Date().toISOString(), version };
        window.localStorage.setItem(storageKey, JSON.stringify(record));
      } catch {
        // storage may be unavailable (private mode); the decision still applies for this visit
      }
    }
    onDecision?.(next, decision);
    setCustomising(false);
    setOpen(false);
  };

  if (!open) return null;

  return (
    <section
      data-slot="cookie-consent"
      data-position={position}
      data-state={customising ? "customising" : "asking"}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
      className={cn(
        "@container/cookies text-popover-foreground",
        // Over page chrome (header, floating buttons) but under any dialog, which portals later on the same step.
        position !== "inline" && "z-overlay",
        position === "bottom" && "fixed inset-x-0 bottom-0 border-t border-border bg-popover pb-[env(safe-area-inset-bottom)] shadow-lg",
        position === "corner" &&
          "fixed bottom-4 left-4 w-[min(28rem,calc(100%-2rem))] rounded-2xl border border-border bg-popover shadow-lg",
        position === "inline" && "w-full rounded-2xl border border-border bg-popover",
        position !== "inline" && "animate-enter-content",
        className,
      )}
      {...props}
    >
      <div
        className={cn(
          "grid max-h-[80dvh] gap-4 overflow-y-auto p-4 @3xl/cookies:p-5",
          position === "bottom" && "mx-auto max-w-7xl @4xl/cookies:grid-cols-[1fr_auto] @4xl/cookies:items-end @4xl/cookies:gap-8",
          customising && "@4xl/cookies:grid-cols-1",
        )}
      >
        <div className="grid gap-1.5">
          <h2 id={`${id}-title`} className="font-display text-heading-4">
            {title}
          </h2>
          <div id={`${id}-description`} className="max-w-[72ch] text-body-sm text-muted-foreground [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-2">
            {description}
          </div>
        </div>

        {customising ? (
          <div ref={panelRef} data-slot="cookie-consent-categories" role="group" aria-label={l.categories} className="grid divide-y divide-border rounded-xl border border-border">
            {categories.map((category) => {
              const switchId = `${id}-${category.id}`;
              return (
                <div key={category.id} className="flex items-start justify-between gap-4 p-3">
                  <div className="grid gap-0.5">
                    <label htmlFor={switchId} className="text-label">
                      {category.label}
                    </label>
                    {category.description ? (
                      <p id={`${switchId}-description`} className="text-caption text-muted-foreground">
                        {category.description}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-2 pt-0.5">
                    {category.required ? <span className="text-caption font-semibold text-muted-foreground">{l.alwaysOn}</span> : null}
                    <Switch
                      id={switchId}
                      checked={category.required ? true : !!preferences[category.id]}
                      disabled={category.required}
                      aria-describedby={category.description ? `${switchId}-description` : undefined}
                      onCheckedChange={(checked) => setPreferences((p) => ({ ...p, [category.id]: checked }))}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}

        <div data-slot="cookie-consent-actions" className="flex flex-col-reverse gap-2 @md/cookies:flex-row @md/cookies:flex-wrap @md/cookies:items-center">
          {customising ? (
            <Button variant="outline" onClick={() => decide({ ...allTo(categories, false), ...preferences }, "custom")}>
              {saveLabel}
            </Button>
          ) : (
            <Button variant="ghost" onClick={() => setCustomising(true)}>
              {customiseLabel}
            </Button>
          )}
          {/* Equal weight, by design: same variant, same size, side by side. */}
          <Button variant="secondary" onClick={() => decide(allTo(categories, false), "reject-all")}>
            {rejectLabel}
          </Button>
          <Button variant="secondary" onClick={() => decide(allTo(categories, true), "accept-all")}>
            {acceptLabel}
          </Button>
        </div>
      </div>
    </section>
  );
}
