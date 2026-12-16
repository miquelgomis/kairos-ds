"use client";

import * as React from "react";
import { TagIcon } from "lucide-react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { CloseIcon } from "../lib/icons.tsx";
import { raisedSurface } from "../lib/surface.ts";
import { Button } from "./button.tsx";
import { Field, FieldError, FieldLabel } from "./field.tsx";
import { Input } from "./input.tsx";
import { useLocale } from "./locale-provider.tsx";
import { formatPrice, type PriceFormatOptions } from "./price.tsx";

export interface OrderSummaryLabels {
  /** Accessible name when there is no OrderSummaryTitle or aria-label. */
  summary: string;
  /** Read before an item's quantity badge. */
  quantity: string;
  /** A zero amount on a row with free set. */
  free: string;
  /** Read before a discount: "minus €12.00". */
  minus: string;
}

export const defaultOrderSummaryLabels: OrderSummaryLabels = {
  summary: "Order summary",
  quantity: "Quantity ",
  free: "Free",
  minus: "minus ",
};

const SummaryContext = React.createContext<PriceFormatOptions & { labels: OrderSummaryLabels }>({ labels: defaultOrderSummaryLabels });
const TitleContext = React.createContext<{ id: string; setHasTitle: (v: boolean) => void } | null>(null);

export interface OrderSummaryProps extends React.ComponentProps<"section">, PriceFormatOptions {
  /** "card" frames it (checkout sidebar); "plain" sits in an existing surface. Default "card". */
  variant?: "card" | "plain";
  /** Strings of the summary and its rows, for translation. */
  labels?: Partial<OrderSummaryLabels>;
}

/**
 * What the order costs, line by line, down to the total. Rows are a
 * description list joined by dotted leaders, read as "Shipping: Free".
 */
export function OrderSummary({
  variant = "card",
  currency,
  locale: localeProp,
  currencyDisplay,
  trimZeros,
  labels: labelsProp,
  className,
  ...props
}: OrderSummaryProps) {
  const { summary, quantity, free, minus } = { ...defaultOrderSummaryLabels, ...labelsProp };
  const locale = useLocale(localeProp).locale;
  const titleId = React.useId();
  const [hasTitle, setHasTitle] = React.useState(false);
  const ctx = React.useMemo(
    () => ({ currency, locale, currencyDisplay, trimZeros, labels: { summary, quantity, free, minus } }),
    [currency, locale, currencyDisplay, trimZeros, summary, quantity, free, minus],
  );
  const title = React.useMemo(() => ({ id: titleId, setHasTitle }), [titleId]);
  return (
    <SummaryContext value={ctx}>
      <TitleContext value={title}>
        <section
          data-slot="order-summary"
          data-variant={variant}
          aria-labelledby={hasTitle ? titleId : undefined}
          aria-label={hasTitle ? undefined : (props["aria-label"] ?? summary)}
          className={cn("grid gap-5", variant === "card" && cn(raisedSurface, "p-5 sm:p-6"), className)}
          {...props}
        />
      </TitleContext>
    </SummaryContext>
  );
}

export function OrderSummaryTitle({ className, ...props }: React.ComponentProps<"h2">) {
  const title = React.useContext(TitleContext);
  const setHasTitle = title?.setHasTitle;
  React.useLayoutEffect(() => {
    setHasTitle?.(true);
    return () => setHasTitle?.(false);
  }, [setHasTitle]);
  return <h2 data-slot="order-summary-title" id={title?.id} className={cn("font-display text-heading-3 text-balance", className)} {...props} />;
}

/** A compact list of what is being bought, above the money rows. */
export function OrderSummaryItems({ className, ...props }: React.ComponentProps<"ul">) {
  return <ul data-slot="order-summary-items" role="list" className={cn("grid gap-3", className)} {...props} />;
}

export interface OrderSummaryItemProps extends Omit<React.ComponentProps<"li">, "title"> {
  image?: string;
  title: React.ReactNode;
  meta?: React.ReactNode;
  quantity?: number;
  amount: number;
}

export function OrderSummaryItem({ image, title, meta, quantity = 1, amount, className, ...props }: OrderSummaryItemProps) {
  const { labels, ...format } = React.useContext(SummaryContext);
  return (
    <li data-slot="order-summary-item" className={cn("grid grid-cols-[3rem_1fr_auto] items-center gap-3", className)} {...props}>
      <span className="relative size-12">
        <span className="block size-full overflow-hidden rounded-lg bg-foreground/10">
          {image ? <img src={image} alt="" className="size-full object-cover" /> : null}
        </span>
        {quantity > 1 ? (
          <span className="absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-content-center rounded-full bg-foreground px-1.5 text-caption font-semibold text-background tabular-nums">
            <span className="sr-only">{labels.quantity}</span>
            {quantity}
          </span>
        ) : null}
      </span>
      <span className="grid min-w-0">
        <span className="truncate text-label">{title}</span>
        {meta ? <span className="truncate text-caption text-muted-foreground">{meta}</span> : null}
      </span>
      <span className="text-body-sm font-semibold tabular-nums">{formatPrice(amount, format)}</span>
    </li>
  );
}

export function OrderSummaryRows({ className, ...props }: React.ComponentProps<"dl">) {
  return <dl data-slot="order-summary-rows" className={cn("grid gap-2.5", className)} {...props} />;
}

export interface OrderSummaryRowProps extends Omit<React.ComponentProps<"div">, "children"> {
  label: React.ReactNode;
  /** A number is formatted with the summary's currency; 0 reads "Free" when `free` is set. */
  amount?: number;
  /** Anything else on the value side: "Calculated at next step". */
  value?: React.ReactNode;
  /** "discount" prints the amount as a reduction (−€12.00). "total" sets the final line. */
  kind?: "default" | "discount" | "total";
  /** Show 0 as "Free". Default true for rows, false for totals. */
  free?: boolean;
  /** Small print under the label: "Standard, 2–4 days". */
  hint?: React.ReactNode;
}

export function OrderSummaryRow({ label, amount, value, kind = "default", free = kind !== "total", hint, className, ...props }: OrderSummaryRowProps) {
  const { labels, ...format } = React.useContext(SummaryContext);
  const total = kind === "total";
  let shown: React.ReactNode = value;
  if (amount !== undefined) {
    if (free && amount === 0) shown = labels.free;
    else if (kind === "discount")
      shown = (
        <>
          <span aria-hidden="true">−</span>
          <span className="sr-only">{labels.minus}</span>
          {formatPrice(Math.abs(amount), format)}
        </>
      );
    else shown = formatPrice(amount, format);
  }
  return (
    <div
      data-slot="order-summary-row"
      data-kind={kind}
      className={cn(
        "grid grid-cols-[1fr_auto] items-baseline gap-x-3",
        total ? "mt-1 border-t border-border pt-4" : "text-body-sm",
        className,
      )}
      {...props}
    >
      <dt className={cn("flex items-baseline gap-3", total ? "text-label" : "text-muted-foreground", kind === "discount" && "text-foreground")}>
        <span>{label}</span>
        {total ? null : <span aria-hidden="true" className="leader" />}
      </dt>
      <dd className={cn("text-right tabular-nums text-foreground", total && "font-display text-heading-3")}>{shown}</dd>
      {hint ? <dd className="col-span-2 text-caption text-muted-foreground">{hint}</dd> : null}
    </div>
  );
}

export interface PromoCodeFieldLabels {
  label: string;
  /** The link that unfolds the field. */
  toggle: string;
  apply: string;
  applied: (code: string) => string;
  removed: (code: string) => string;
  /** Name of the remove button. */
  remove: (code: string) => string;
  /** When onApply fails without a message. */
  error: string;
}

export const defaultPromoCodeFieldLabels: PromoCodeFieldLabels = {
  label: "Promo code",
  toggle: "Have a promo code?",
  apply: "Apply",
  applied: (code) => `Code ${code} applied.`,
  removed: (code) => `Code ${code} removed.`,
  remove: (code) => `Remove code ${code}`,
  error: "This code could not be applied.",
};

export interface PromoCodeFieldProps extends Omit<React.ComponentProps<"div">, "onChange"> {
  /** Check and apply the code. Throw (or reject) with a message to show it as the error. */
  onApply: (code: string) => void | Promise<unknown>;
  /** The code currently applied. Shows it as a removable chip instead of the input. */
  appliedCode?: string;
  /** What the applied code does: "−10% on notebooks". */
  appliedDescription?: React.ReactNode;
  onRemove?: () => void;
  /** Controlled error message. */
  error?: string;
  /** Start folded behind a "Have a promo code?" link, so the field doesn't send people hunting for codes. Default true. */
  collapsible?: boolean;
  label?: string;
  /** Replace the tag icon on the applied chip with any icon (lucide, inline SVG, a [data-icon] span, an <img>). */
  icon?: React.ReactNode;
  /** Every string, for translation. label wins over labels.label. */
  labels?: Partial<PromoCodeFieldLabels>;
}

/**
 * Enter a discount code, see whether it worked, take it off again. Errors are
 * spoken and stay next to the field until the code changes.
 */
export function PromoCodeField({
  onApply,
  appliedCode,
  appliedDescription,
  onRemove,
  error: errorProp,
  collapsible = true,
  label: labelProp,
  icon,
  labels: labelsProp,
  className,
  ...props
}: PromoCodeFieldProps) {
  const labels = { ...defaultPromoCodeFieldLabels, ...labelsProp };
  const label = labelProp ?? labels.label;
  const [open, setOpen] = React.useState(!collapsible);
  const [code, setCode] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const [localError, setLocalError] = React.useState<string>();
  const error = errorProp ?? localError;
  const inputRef = React.useRef<HTMLInputElement>(null);
  // Set when the applied code is removed from here: its button unmounts, so the keyboard lands in the code input instead.
  const focusInputAfterRemove = React.useRef(false);
  const status = appliedCode ? "applied" : pending ? "applying" : error ? "error" : "idle";

  const apply = async () => {
    const trimmed = code.trim();
    if (!trimmed || pending) return;
    setPending(true);
    setLocalError(undefined);
    try {
      await onApply(trimmed);
      setCode("");
      announce(labels.applied(trimmed.toUpperCase()));
    } catch (err) {
      const message = err instanceof Error ? err.message : typeof err === "string" ? err : labels.error;
      setLocalError(message);
      announce(message, "assertive");
    } finally {
      setPending(false);
    }
  };

  React.useEffect(() => {
    if (appliedCode || !focusInputAfterRemove.current) return;
    focusInputAfterRemove.current = false;
    inputRef.current?.focus();
  }, [appliedCode]);

  if (appliedCode) {
    return (
      <div data-slot="promo-code-field" data-status={status} className={cn("flex items-center justify-between gap-3", className)} {...props}>
        <span className="flex min-w-0 items-center gap-2 text-body-sm">
          <span className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border border-dashed border-foreground/50 px-3 font-mono text-caption [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-3.5 [&_[data-icon]]:text-[0.875rem] [&_[data-icon]]:leading-none [&_img]:size-3.5">
            {icon ?? <TagIcon aria-hidden="true" strokeWidth={1.75} />}
            {appliedCode}
          </span>
          {appliedDescription ? <span className="truncate text-muted-foreground">{appliedDescription}</span> : null}
        </span>
        {onRemove ? (
          <button
            type="button"
            onClick={() => {
              focusInputAfterRemove.current = true;
              onRemove();
              announce(labels.removed(appliedCode));
              setOpen(true);
            }}
            aria-label={labels.remove(appliedCode)}
            className="pressable focus-ring grid size-8 shrink-0 place-content-center rounded-full text-muted-foreground transition-colors motion-hover hover:bg-accent hover:text-accent-foreground"
          >
            <CloseIcon className="size-4" />
          </button>
        ) : null}
      </div>
    );
  }

  if (!open) {
    return (
      <div data-slot="promo-code-field" data-status="collapsed" className={className} {...props}>
        <button
          type="button"
          aria-expanded={false}
          onClick={() => {
            setOpen(true);
            requestAnimationFrame(() => inputRef.current?.focus());
          }}
          className="focus-ring rounded-xs text-body-sm text-foreground underline decoration-border underline-offset-4 transition-colors motion-hover hover:decoration-foreground"
        >
          {labels.toggle}
        </button>
      </div>
    );
  }

  return (
    <div data-slot="promo-code-field" data-status={status} className={cn("animate-fade-in", className)} {...props}>
      <Field invalid={Boolean(error)}>
        <FieldLabel>{label}</FieldLabel>
        <div className="flex gap-2">
          <Input
            ref={inputRef}
            value={code}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            onChange={(event) => {
              setCode(event.target.value);
              if (localError) setLocalError(undefined);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void apply();
              }
            }}
            className="font-mono placeholder:font-sans"
          />
          <Button type="button" variant="outline" pending={pending} onClick={() => void apply()} disabled={!code.trim()}>
            {labels.apply}
          </Button>
        </div>
        <FieldError>{error}</FieldError>
      </Field>
    </div>
  );
}
