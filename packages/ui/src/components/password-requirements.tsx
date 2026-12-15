"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { CheckIcon, CloseIcon } from "../lib/icons.tsx";

export interface PasswordRule {
  id: string;
  /** "At least 12 characters". */
  label: string;
  test: (password: string) => boolean;
}

export interface PasswordRequirementsLabels {
  /** Accessible name of the list. */
  title: string;
  /** Text of a rule. Default: the words in `rules` for the default rules, otherwise rule.label. */
  rule: (rule: PasswordRule) => string;
  /** Words of the default rules, by id. */
  rules: Record<"length" | "case" | "number", string>;
  /** Announced when rules become met: "At least 12 characters: done." */
  done: (rules: string[]) => string;
  met: string;
  unmet: string;
  breached: string;
  notBreached: string;
  checking: string;
}

export const defaultPasswordRequirementsLabels: PasswordRequirementsLabels = {
  title: "Password requirements",
  rule: (rule) => rule.label,
  rules: { length: "At least 12 characters", case: "Upper and lower case letters", number: "A number or a symbol" },
  done: (rules) => `${rules.join(", ")}: done.`,
  met: " (met)",
  unmet: " (not met yet)",
  breached: "Found in a known data breach: choose another",
  notBreached: "Not found in known data breaches",
  checking: "Checking known data breaches…",
};

const ruleWords = defaultPasswordRequirementsLabels.rules;

/**
 * Length first, as NIST 800-63B advises, then a little variety. Replace
 * them with your own policy; keep the list short. Their words follow labels.rules.
 */
export const defaultPasswordRules: readonly PasswordRule[] = [
  { id: "length", label: ruleWords.length, test: (p) => [...p].length >= 12 },
  { id: "case", label: ruleWords.case, test: (p) => /\p{Ll}/u.test(p) && /\p{Lu}/u.test(p) },
  { id: "number", label: ruleWords.number, test: (p) => /[\d\p{P}\p{S}]/u.test(p) },
];

/** Which rules a password meets, and whether it meets them all. */
export function checkPassword(password: string, rules: readonly PasswordRule[] = defaultPasswordRules) {
  const met = rules.map((rule) => rule.test(password));
  return { met, valid: met.every(Boolean) };
}

export interface PasswordRequirementsProps extends React.ComponentProps<"ul"> {
  password: string;
  rules?: readonly PasswordRule[];
  /**
   * Result of a breach check (Have I Been Pwned's range API, your backend):
   * true = found in a breach, false = not found, "checking" while it runs.
   * Leave undefined to hide the row.
   */
  breached?: boolean | "checking";
  /** Speak each rule as it becomes met. Default true. */
  announceChanges?: boolean;
  labels?: Partial<Omit<PasswordRequirementsLabels, "rules">> & { rules?: Partial<PasswordRequirementsLabels["rules"]> };
}

/**
 * A live checklist of password rules that ticks as the person types. Each
 * rule reads as "met" or "not met" in text too, never by colour alone.
 */
export function PasswordRequirements({
  password,
  rules = defaultPasswordRules,
  breached,
  announceChanges = true,
  labels: labelsProp,
  className,
  ...props
}: PasswordRequirementsProps) {
  const rulesText = { ...defaultPasswordRequirementsLabels.rules, ...labelsProp?.rules };
  const labels = {
    ...defaultPasswordRequirementsLabels,
    ...labelsProp,
    rules: rulesText,
    rule:
      labelsProp?.rule ??
      ((rule: PasswordRule) => (defaultPasswordRules.includes(rule) ? rulesText[rule.id as keyof typeof rulesText] : rule.label)),
  };
  const { met } = checkPassword(password, rules);
  const previous = React.useRef<boolean[]>(met);
  const key = met.join();

  // Runs when the set of met rules changes; everything else is read live.
  const live = React.useRef({ met, password, rules, labels, announceChanges });
  React.useLayoutEffect(() => {
    live.current = { met, password, rules, labels, announceChanges };
  });
  React.useEffect(() => {
    const { met, password, rules, labels, announceChanges } = live.current;
    const before = previous.current;
    previous.current = met;
    if (!announceChanges || !password) return;
    const newly = rules.filter((_, i) => met[i] && !before[i]).map(labels.rule);
    if (newly.length) announce(labels.done(newly));
  }, [key]);

  const items: { id: string; label: string; state: "met" | "unmet" | "failed" | "checking" }[] = rules.map((rule, i) => ({
    id: rule.id,
    label: labels.rule(rule),
    state: met[i] ? "met" : "unmet",
  }));
  if (breached !== undefined) {
    items.push({
      id: "breach",
      label: breached === true ? labels.breached : labels.notBreached,
      state: breached === "checking" ? "checking" : breached ? "failed" : "met",
    });
  }

  return (
    <ul data-slot="password-requirements" aria-label={labels.title} className={cn("grid gap-1.5 text-body-sm", className)} {...props}>
      {items.map((item) => (
        <li
          key={item.id}
          data-slot="password-requirement"
          data-state={item.state}
          className={cn(
            "flex items-start gap-2 transition-colors motion-hover",
            item.state === "met" ? "text-foreground" : "text-muted-foreground",
            item.state === "failed" && "text-destructive",
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "mt-0.5 grid size-4 shrink-0 place-items-center rounded-full transition-colors motion-hover",
              item.state === "met" && "animate-snap-in bg-success text-success-foreground",
              item.state === "unmet" && "border border-foreground/25",
              item.state === "checking" && "border border-dashed border-foreground/40",
              item.state === "failed" && "bg-destructive text-destructive-foreground",
            )}
          >
            {item.state === "met" ? <CheckIcon className="size-3" strokeWidth={2.25} /> : null}
            {item.state === "failed" ? <CloseIcon className="size-2.5" strokeWidth={2.25} /> : null}
          </span>
          <span>
            {item.state === "checking" ? labels.checking : item.label}
            <span className="sr-only">{item.state === "met" ? labels.met : item.state === "unmet" ? labels.unmet : ""}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
