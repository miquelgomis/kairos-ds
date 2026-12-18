"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { CloseIcon, EyeOffIcon, PhoneIcon, PlusIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { Field, FieldDescription, FieldError, FieldLabel, Label } from "./field.tsx";
import {
  callHumanLanguages,
  hasUnbalancedConfidential,
  isE164,
  normalizePhone,
  optionIds,
  spokenLength,
  wrapConfidential,
  type CallHumanCallRequest,
  type CallHumanOption,
} from "../lib/callhuman.ts";
import { Input } from "./input.tsx";
import { InputGroup, InputGroupAddon, InputGroupInput } from "./input-group.tsx";
import { Kbd } from "./kbd.tsx";
import { NumberField } from "./number-field.tsx";
import { SegmentedControl, SegmentedControlItem } from "./segmented-control.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.tsx";
import { ReorderItem, ReorderItemActions, ReorderItemContent, ReorderItemMoveButtons, ReorderList } from "./sortable-list.tsx";
import { Switch } from "./switch.tsx";
import { Textarea } from "./textarea.tsx";
import { formatNumber } from "../lib/format.ts";
import { useLocale } from "./locale-provider.tsx";

/* ------------------------------------------------------------------ */
/* Pure helpers live in lib/callhuman.ts (server-safe).                  */
/* ------------------------------------------------------------------ */

export { callHumanLanguages, hasUnbalancedConfidential, isE164, normalizePhone, optionIds, spokenLength, wrapConfidential } from "../lib/callhuman.ts";

/* ------------------------------------------------------------------ */
/* Component                                                            */
/* ------------------------------------------------------------------ */

type AnswerMode = NonNullable<CallHumanCallRequest["answer_mode"]>;

/** Functions that show numbers take `fmt`, which formats a number in the locale. */
export interface HumanCallComposerLabels {
  phoneNumber: string;
  phonePlaceholder: string;
  phoneRequired: string;
  phoneFormat: string;
  message: string;
  markConfidential: string;
  messagePlaceholder: string;
  confidentialHint: string;
  messageRequired: string;
  /** A [[ without its ]] (or the reverse), in the message or an option. */
  unbalancedConfidential: string;
  overLimit: (used: number, limit: number, fmt: (n: number) => string) => string;
  count: (used: number, limit: number | undefined, fmt: (n: number) => string) => string;
  noOptions: string;
  optionWithoutLabel: string;
  justNotify: string;
  justNotifyHint: string;
  options: string;
  optionCount: (count: number, limit: number, fmt: (n: number) => string) => string;
  optionsList: string;
  /** Name of an unlabelled option in the reorder list. */
  option: (key: number, fmt: (n: number) => string) => string;
  keyLabel: (key: number, fmt: (n: number) => string) => string;
  keyReply: (key: number, fmt: (n: number) => string) => string;
  /** Placeholders of the first, second and later option labels. */
  approve: string;
  decline: string;
  label: string;
  replyPlaceholder: string;
  removeKey: (key: number, label: string, fmt: (n: number) => string) => string;
  addOption: string;
  maxOptions: (limit: number, fmt: (n: number) => string) => string;
  answerMode: string;
  keypad: string;
  keypadVoice: string;
  voice: string;
  language: string;
  retries: string;
  retryDelay: string;
  sendMessage: string;
  placeCall: string;
}

export const defaultHumanCallComposerLabels: HumanCallComposerLabels = {
  phoneNumber: "Phone number",
  phonePlaceholder: "+34600111222",
  phoneRequired: "Enter the number to call.",
  phoneFormat: "Use the international format with + and the country code, e.g. +34600111222.",
  message: "What they hear",
  markConfidential: "Mark as confidential",
  messagePlaceholder: "Hi Marta, the office order from Paperline is €212.40. Should I place it?",
  confidentialHint: "Select a code or PIN and mark it as confidential: it is spoken, never stored.",
  messageRequired: "Write what the person will hear.",
  unbalancedConfidential: "Close every [[ with ]], so the confidential value is spoken but never stored.",
  overLimit: (used, limit, f) => `The call is ${f(used)} characters; the limit is ${f(limit)}.`,
  count: (used, limit, f) => (limit !== undefined ? `${f(used)} / ${f(limit)}` : `${f(used)} characters`),
  noOptions: "Add at least one option, or switch on Just notify.",
  optionWithoutLabel: "Every option needs a label.",
  justNotify: "Just notify (no options)",
  justNotifyHint: "Read the message once and hang up.",
  options: "Options",
  optionCount: (count, limit, f) => `${f(count)} of ${f(limit)}`,
  optionsList: "Options, in key order",
  option: (key, f) => `option ${f(key)}`,
  keyLabel: (key, f) => `Key ${f(key)} label`,
  keyReply: (key, f) => `Key ${f(key)} reply, optional`,
  approve: "Approve",
  decline: "Decline",
  label: "Label",
  replyPlaceholder: "Reply read back (optional)",
  removeKey: (key, label, f) => `Remove key ${f(key)}${label ? `, ${label}` : ""}`,
  addOption: "Add option",
  maxOptions: (limit, f) => `${f(limit)} options is the most`,
  answerMode: "How they answer",
  keypad: "Keypad",
  keypadVoice: "Keypad or voice",
  voice: "Voice",
  language: "Language",
  retries: "Retries if no answer",
  retryDelay: "Minutes between tries",
  sendMessage: "Send message",
  placeCall: "Place call",
};

/** A whole number within the bounds the controls declare, or the fallback when it is not a number. */
function clampWhole<T>(value: number | null | undefined, min: number, max: number, fallback: T): number | T {
  return typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback;
}

interface DraftOption {
  key: string;
  label: string;
  reply: string;
}

export interface HumanCallComposerProps extends Omit<React.ComponentProps<"form">, "onSubmit" | "defaultValue"> {
  /** Called with a body shaped like CallHuman's POST /v1/calls. The composer never calls an API itself. */
  onSubmit: (payload: CallHumanCallRequest) => void;
  /** Starting values, in the same shape. */
  defaultValue?: Partial<CallHumanCallRequest>;
  /** Passed through untouched into the payload, e.g. your own record id. */
  metadata?: Record<string, unknown>;
  /** Spoken characters the plan allows (message + labels + replies). Shows a limit when set. */
  maxCharacters?: number;
  /** Languages offered. Default: CallHuman's 19. */
  languages?: readonly { value: string; label: string }[];
  /** Up to 9 (keys 1–9). */
  maxOptions?: number;
  /** Busy state for the submit button while your server places the call. */
  pending?: boolean;
  /** Default "Place call", or "Send message" when only notifying. */
  submitLabel?: string;
  /** Extra controls in the footer, before the submit button. */
  children?: React.ReactNode;
  /** Every string, for translation. Defaults in defaultHumanCallComposerLabels. */
  labels?: Partial<HumanCallComposerLabels>;
}

/**
 * A form to phone a person: who, what they hear, the options they answer
 * from, and how to retry. It returns a CallHuman-shaped body and leaves
 * placing the call to your server.
 */
export function HumanCallComposer({
  onSubmit,
  defaultValue,
  metadata,
  maxCharacters,
  languages = callHumanLanguages,
  maxOptions = 9,
  pending = false,
  submitLabel,
  labels: labelsProp,
  className,
  children,
  ...props
}: HumanCallComposerProps) {
  const t = { ...defaultHumanCallComposerLabels, ...labelsProp };
  const { locale } = useLocale();
  const fmt = (n: number) => formatNumber(n, locale);
  const limit = Math.min(9, Math.max(1, maxOptions));
  // Keys from useId match between server and client render, so hydration stays clean.
  const id = React.useId();
  const counter = React.useRef(100);
  const nextKey = () => `${id}-opt-${++counter.current}`;
  const [to, setTo] = React.useState(defaultValue?.to ?? "");
  const [message, setMessage] = React.useState(defaultValue?.message ?? "");
  const [notify, setNotify] = React.useState(defaultValue ? !defaultValue.options?.length : false);
  const [options, setOptions] = React.useState<DraftOption[]>(() =>
    (defaultValue?.options?.length ? defaultValue.options : [{ label: "" }, { label: "" }]).slice(0, limit).map((o: CallHumanOption, i) => ({
      key: `${id}-opt-${i}`,
      label: o.label,
      reply: o.reply ?? "",
    })),
  );
  const [answerMode, setAnswerMode] = React.useState<AnswerMode>(defaultValue?.answer_mode ?? "keypad");
  // Only a language from the list is sent: an unknown one falls back to English, or the first offered.
  const offered = (value: string | undefined) =>
    value !== undefined && languages.some((l) => l.value === value) ? value : languages.some((l) => l.value === "en") ? "en" : (languages[0]?.value ?? "en");
  const [language, setLanguage] = React.useState(() => offered(defaultValue?.language));
  // Starting values are held to what the controls allow: 0–5 retries, 1–60 minutes apart.
  const [retries, setRetries] = React.useState<number | null>(() => clampWhole(defaultValue?.retries, 0, 5, null));
  const [delayMinutes, setDelayMinutes] = React.useState<number | null>(() =>
    clampWhole(defaultValue?.retry_delay_seconds === undefined ? 5 : defaultValue.retry_delay_seconds / 60, 1, 60, 5),
  );
  const [errors, setErrors] = React.useState<{ to?: string; message?: string; options?: string }>({});
  const [focusKey, setFocusKey] = React.useState<string | null>(null);

  const messageRef = React.useRef<HTMLTextAreaElement>(null);
  const formRef = React.useRef<HTMLFormElement>(null);

  // Retries default to 2 with options and 0 for a one-way message, as CallHuman does.
  const effectiveRetries = retries ?? (notify ? 0 : 2);
  const used = spokenLength(message, ...(notify ? [] : options.flatMap((o) => [o.label, o.reply])));
  const over = maxCharacters !== undefined && used > maxCharacters;

  React.useEffect(() => {
    if (!focusKey) return;
    // Keys are never reused, so the last one can stay set.
    formRef.current?.querySelector<HTMLInputElement>(`[data-option-label="${CSS.escape(focusKey)}"]`)?.focus();
  }, [focusKey]);

  const validateTo = (value: string) =>
    !value.trim() ? t.phoneRequired : isE164(value) ? undefined : t.phoneFormat;

  const markConfidential = () => {
    const el = messageRef.current;
    if (!el) return;
    const result = wrapConfidential(message, el.selectionStart, el.selectionEnd);
    setMessage(result.text);
    // The person pressed the button to act on the textarea: hand the caret back to it.
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(result.start, result.end);
    });
  };

  const updateOption = (key: string, patch: Partial<DraftOption>) =>
    setOptions((list) => list.map((o) => (o.key === key ? { ...o, ...patch } : o)));

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // While your server places the call, a second submit (Enter in a field) would place a second one.
    if (pending) return;
    const next: typeof errors = {
      to: validateTo(to),
      message: !message.trim()
        ? t.messageRequired
        : over
          ? t.overLimit(used, maxCharacters!, fmt)
          : hasUnbalancedConfidential(message)
            ? t.unbalancedConfidential
            : undefined,
      options: notify
        ? undefined
        : options.length === 0
          ? t.noOptions
          : options.some((o) => !o.label.trim())
            ? t.optionWithoutLabel
            : options.some((o) => hasUnbalancedConfidential(o.label) || hasUnbalancedConfidential(o.reply))
              ? t.unbalancedConfidential
              : undefined,
    };
    setErrors(next);
    if (next.to || next.message || next.options) {
      const target = next.to ? "to" : next.message ? "message" : "options";
      formRef.current?.querySelector<HTMLElement>(`[data-composer-field="${target}"] input, [data-composer-field="${target}"] textarea`)?.focus();
      return;
    }
    const optionLabels = options.map((o) => o.label.trim());
    const ids = optionIds(optionLabels);
    const payload: CallHumanCallRequest = {
      to: normalizePhone(to),
      message: message.trim(),
      ...(notify
        ? {}
        : {
            options: options.map((o, i) => ({ id: ids[i]!, label: optionLabels[i]!, ...(o.reply.trim() ? { reply: o.reply.trim() } : {}) })),
            answer_mode: answerMode,
          }),
      language: offered(language),
      retries: clampWhole(effectiveRetries, 0, 5, 0),
      retry_delay_seconds: clampWhole(delayMinutes, 1, 60, 5) * 60,
      ...(metadata ? { metadata } : {}),
    };
    onSubmit(payload);
  };

  return (
    <form
      ref={formRef}
      data-slot="human-call-composer"
      data-mode={notify ? "notification" : "question"}
      noValidate
      onSubmit={handleSubmit}
      className={cn("grid gap-6 rounded-2xl border border-border bg-card p-5 text-card-foreground", className)}
      {...props}
    >
      <Field invalid={!!errors.to} data-composer-field="to">
        <FieldLabel>{t.phoneNumber}</FieldLabel>
        <InputGroup>
          <InputGroupAddon className="pe-2">
            <PhoneIcon />
          </InputGroupAddon>
          <InputGroupInput
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder={t.phonePlaceholder}
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              if (errors.to) setErrors((x) => ({ ...x, to: validateTo(e.target.value) }));
            }}
            onBlur={() => to && setErrors((x) => ({ ...x, to: validateTo(to) }))}
            className="font-mono tabular-nums"
          />
        </InputGroup>
        <FieldError>{errors.to}</FieldError>
      </Field>

      <Field invalid={!!errors.message || over} data-composer-field="message">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <FieldLabel>{t.message}</FieldLabel>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            data-slot="human-call-composer-confidential"
            className="-me-2 h-7 px-2.5"
            onMouseDown={(e) => e.preventDefault()}
            onClick={markConfidential}
          >
            <EyeOffIcon />
            {t.markConfidential}
          </Button>
        </div>
        <Textarea
          ref={messageRef}
          rows={4}
          value={message}
          placeholder={t.messagePlaceholder}
          onChange={(e) => {
            setMessage(e.target.value);
            if (errors.message) setErrors((x) => ({ ...x, message: undefined }));
          }}
        />
        <FieldDescription className="flex flex-wrap justify-between gap-x-4 gap-y-1">
          <span>{t.confidentialHint}</span>
          <span data-slot="human-call-composer-count" className={cn("font-mono tabular-nums", over && "text-destructive")}>
            {t.count(used, maxCharacters, fmt)}
          </span>
        </FieldDescription>
        <FieldError>{errors.message}</FieldError>
      </Field>

      <div className="flex items-center justify-between gap-4">
        <Label htmlFor={`${id}-notify`} className="grid gap-0.5">
          {t.justNotify}
          <span className="text-caption font-normal text-muted-foreground">{t.justNotifyHint}</span>
        </Label>
        <Switch id={`${id}-notify`} checked={notify} onCheckedChange={setNotify} />
      </div>

      {!notify ? (
        <fieldset data-slot="human-call-composer-options" data-composer-field="options" className="grid gap-2">
          <legend className="mb-2 flex w-full items-baseline justify-between gap-2 text-label">
            {t.options}
            <span className="text-caption font-normal text-muted-foreground tabular-nums">{t.optionCount(options.length, limit, fmt)}</span>
          </legend>
          {options.length > 0 ? (
            <ReorderList aria-label={t.optionsList} items={options.map((o) => ({ id: o.key }))} onReorder={(items) => setOptions(items.map((item) => options.find((o) => o.key === item.id)!))}>
              {options.map((option, index) => (
                <ReorderItem key={option.key} id={option.key} label={option.label || t.option(index + 1, fmt)} className="items-start">
                  <Kbd aria-hidden="true" className="mt-2">
                    {fmt(index + 1)}
                  </Kbd>
                  <ReorderItemContent className="gap-1.5">
                    <Input
                      data-option-label={option.key}
                      aria-label={t.keyLabel(index + 1, fmt)}
                      aria-invalid={(!!errors.options && !option.label.trim()) || undefined}
                      placeholder={index === 0 ? t.approve : index === 1 ? t.decline : t.label}
                      value={option.label}
                      onChange={(e) => updateOption(option.key, { label: e.target.value })}
                      className="h-8"
                    />
                    <Input
                      aria-label={t.keyReply(index + 1, fmt)}
                      placeholder={t.replyPlaceholder}
                      value={option.reply}
                      onChange={(e) => updateOption(option.key, { reply: e.target.value })}
                      className="h-8 text-caption"
                    />
                  </ReorderItemContent>
                  <ReorderItemActions className="self-center">
                    <ReorderItemMoveButtons className="max-sm:hidden" />
                    <button
                      type="button"
                      aria-label={t.removeKey(index + 1, option.label, fmt)}
                      onClick={() => setOptions((list) => list.filter((o) => o.key !== option.key))}
                      className="grid size-7 place-content-center rounded-full text-muted-foreground pressable focus-ring hover:bg-accent hover:text-foreground [&_svg]:size-3.5"
                    >
                      <CloseIcon />
                    </button>
                  </ReorderItemActions>
                </ReorderItem>
              ))}
            </ReorderList>
          ) : null}
          {errors.options ? (
            <p role="alert" className="text-body-sm font-medium text-destructive">
              {errors.options}
            </p>
          ) : null}
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="w-fit"
            disabled={options.length >= limit}
            onClick={() => {
              const key = nextKey();
              setOptions((list) => [...list, { key, label: "", reply: "" }]);
              setFocusKey(key);
              if (errors.options) setErrors((x) => ({ ...x, options: undefined }));
            }}
          >
            <PlusIcon />
            {options.length >= limit ? t.maxOptions(limit, fmt) : t.addOption}
          </Button>
        </fieldset>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2">
        {!notify ? (
          <Field className="sm:col-span-2">
            <FieldLabel>{t.answerMode}</FieldLabel>
            <SegmentedControl value={answerMode} onValueChange={(v) => setAnswerMode(v as AnswerMode)} fullWidth>
              <SegmentedControlItem value="keypad">{t.keypad}</SegmentedControlItem>
              <SegmentedControlItem value="keypad_voice">{t.keypadVoice}</SegmentedControlItem>
              <SegmentedControlItem value="voice">{t.voice}</SegmentedControlItem>
            </SegmentedControl>
          </Field>
        ) : null}
        <Field>
          <FieldLabel>{t.language}</FieldLabel>
          <Select value={language} onValueChange={setLanguage}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {languages.map((l) => (
                <SelectItem key={l.value} value={l.value}>
                  {l.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel>{t.retries}</FieldLabel>
          <NumberField value={effectiveRetries} onValueChange={(v) => setRetries(v ?? 0)} min={0} max={5} />
        </Field>
        {effectiveRetries > 0 ? (
          <Field>
            <FieldLabel>{t.retryDelay}</FieldLabel>
            <NumberField value={delayMinutes} onValueChange={setDelayMinutes} min={1} max={60} />
          </Field>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        {children}
        <Button type="submit" pending={pending}>
          <PhoneIcon />
          {submitLabel ?? (notify ? t.sendMessage : t.placeCall)}
        </Button>
      </div>
    </form>
  );
}
