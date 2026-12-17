"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { EyeOffIcon, ReloadIcon, TriangleAlertIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { CopyButton } from "./copy-button.tsx";
import { iconHost } from "./icon.tsx";

const EyeIcon = (p: React.ComponentProps<"svg">) => (
  <svg viewBox="0 0 16 16" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M1.75 8C2.75 5.25 5.15 3.5 8 3.5s5.25 1.75 6.25 4.5c-1 2.75-3.4 4.5-6.25 4.5S2.75 10.75 1.75 8z" />
    <circle cx="8" cy="8" r="2" />
  </svg>
);

/** Masks a secret, keeping a recognisable prefix and the last characters: "sk_live_••••••••3f9a". */
export function maskSecret(value: string, { prefix, visibleEnd = 4, dots = 12 }: { prefix?: string | number; visibleEnd?: number; dots?: number } = {}): string {
  const head = typeof prefix === "number" ? value.slice(0, prefix) : prefix && value.startsWith(prefix) ? prefix : "";
  const tail = visibleEnd > 0 && value.length > head.length + visibleEnd * 2 ? value.slice(-visibleEnd) : "";
  return `${head}${"•".repeat(dots)}${tail}`;
}

export interface SecretFieldProps extends Omit<React.ComponentProps<"div">, "onCopy" | "prefix"> {
  /** The secret. Never rendered in the DOM while masked. */
  value: string;
  /** Visible label ("Secret key"). Also names the controls. */
  label: string;
  /** Kept visible when masked: a known prefix string ("sk_live_") or a count of leading characters. */
  prefix?: string | number;
  /** Trailing characters kept visible when masked. Default 4. */
  visibleEnd?: number;
  /** Controlled reveal state. */
  revealed?: boolean;
  defaultRevealed?: boolean;
  onRevealedChange?: (revealed: boolean) => void;
  /** Allow revealing. Default true. */
  revealable?: boolean;
  /** Show a copy button. Default true. Copies the full value even while masked. */
  copyable?: boolean;
  /** "Shown only once" state: revealed, with a warning to store it now. */
  once?: boolean;
  /** Message for the once state. Wins over labels.once. */
  onceMessage?: React.ReactNode;
  /** Regenerate (roll) the secret. The button is labelled with regenerateLabel. */
  onRegenerate?: () => void;
  /** Wins over labels.regenerate. */
  regenerateLabel?: string;
  /** Helper text under the field. */
  description?: React.ReactNode;
  onCopy?: (value: string) => void;
  /** Every string, for translation; most take the field's label. Defaults in defaultSecretFieldLabels. */
  labels?: Partial<SecretFieldLabels>;
}

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

export interface SecretFieldLabels {
  /** Name of the masked value. */
  hidden: (label: string) => string;
  show: (label: string) => string;
  hide: (label: string) => string;
  copy: (label: string) => string;
  once: string;
  regenerate: string;
}

export const defaultSecretFieldLabels: SecretFieldLabels = {
  hidden: (label) => `${label}, hidden`,
  show: (label) => `Show ${lowerFirst(label)}`,
  hide: (label) => `Hide ${lowerFirst(label)}`,
  copy: (label) => `Copy ${lowerFirst(label)}`,
  once: "Copy this key now. For your security it will not be shown again.",
  regenerate: "Regenerate",
};

/** A masked API key, token or signing secret with reveal, copy, a "shown only once" state and regenerate. */
export function SecretField({
  value,
  label,
  prefix,
  visibleEnd = 4,
  revealed: revealedProp,
  defaultRevealed = false,
  onRevealedChange,
  revealable = true,
  copyable = true,
  once = false,
  onceMessage: onceMessageProp,
  onRegenerate,
  regenerateLabel: regenerateLabelProp,
  description,
  onCopy,
  labels: labelsProp,
  className,
  ...props
}: SecretFieldProps) {
  const l = { ...defaultSecretFieldLabels, ...labelsProp };
  const onceMessage = onceMessageProp ?? l.once;
  const regenerateLabel = regenerateLabelProp ?? l.regenerate;
  const id = React.useId();
  const [uncontrolled, setUncontrolled] = React.useState(defaultRevealed || once);
  // "Shown only once" has no reveal toggle, so it is always revealed, whenever `once` turns on.
  const revealed = once || (revealedProp ?? uncontrolled);
  const setRevealed = (next: boolean) => {
    if (revealedProp === undefined) setUncontrolled(next);
    onRevealedChange?.(next);
  };
  const shown = revealed ? value : maskSecret(value, { prefix, visibleEnd });
  return (
    <div data-slot="secret-field" data-state={revealed ? "revealed" : "masked"} data-once={once || undefined} className={cn("grid w-full min-w-0 gap-1.5", className)} {...props}>
      <div className="flex items-center justify-between gap-2">
        <span id={`${id}-label`} data-slot="secret-field-label" className="text-label">
          {label}
        </span>
        {onRegenerate ? (
          <Button type="button" variant="link" size="sm" className="h-auto text-body-sm" startIcon={<ReloadIcon />} onClick={onRegenerate}>
            {regenerateLabel}
          </Button>
        ) : null}
      </div>
      <div
        data-slot="secret-field-control"
        className={cn(
          "flex h-10 w-full min-w-0 items-center gap-1 rounded-lg border border-input bg-card ps-3 pe-1 shadow-xs",
          once && "border-2 border-foreground",
          iconHost,
        )}
      >
        <output
          id={`${id}-value`}
          data-slot="secret-field-value"
          aria-labelledby={`${id}-label`}
          aria-describedby={description || once ? `${id}-help` : undefined}
          className={cn("min-w-0 flex-1 truncate font-mono text-code select-all", !revealed && "text-muted-foreground select-none")}
          translate="no"
        >
          {revealed ? shown : <span aria-label={l.hidden(label)}>{shown}</span>}
        </output>
        {revealable && !once ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-pressed={revealed}
            aria-label={revealed ? l.hide(label) : l.show(label)}
            aria-controls={`${id}-value`}
            onClick={() => setRevealed(!revealed)}
          >
            {revealed ? <EyeOffIcon /> : <EyeIcon />}
          </Button>
        ) : null}
        {copyable ? <CopyButton value={value} label={l.copy(label)} onCopy={onCopy} /> : null}
      </div>
      {once ? (
        <p id={`${id}-help`} data-slot="secret-field-once" className={cn("flex items-start gap-1.5 text-body-sm text-foreground", iconHost)}>
          <TriangleAlertIcon className="mt-0.5 size-4 shrink-0" />
          <span>{onceMessage}</span>
        </p>
      ) : description ? (
        <p id={`${id}-help`} data-slot="secret-field-description" className="text-body-sm text-muted-foreground">
          {description}
        </p>
      ) : null}
    </div>
  );
}
