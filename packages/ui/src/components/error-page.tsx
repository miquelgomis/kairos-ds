import * as React from "react";
import { cn } from "../lib/cn.ts";

type KnownCode = 400 | 401 | 403 | 404 | 410 | 429 | 500 | 502 | 503;

export interface ErrorPageLabels {
  /** Plain-language title and description per known HTTP status. */
  codes: Record<KnownCode, { title: string; description: string }>;
  /** For codes without their own words. */
  title: string;
  description: string;
}

/** Plain-language defaults: say what happened and what the person can do. */
export const defaultErrorPageLabels: ErrorPageLabels = {
  codes: {
    400: { title: "That request could not be read", description: "Something in the link or form was malformed. Go back and try again." },
    401: { title: "Sign in to continue", description: "This page is only available to signed-in accounts." },
    403: { title: "You do not have access to this page", description: "Ask the owner for access, or sign in with a different account." },
    404: { title: "This page does not exist", description: "The link may be broken, or the page may have moved. Check the address or start from the home page." },
    410: { title: "This page has been removed", description: "It is not coming back. The home page has everything that is still here." },
    429: { title: "Too many requests", description: "You have made a lot of requests in a short time. Wait a minute, then try again." },
    500: { title: "Something went wrong on our side", description: "It is not something you did. Try again in a moment; if it keeps happening, contact support with the reference below." },
    502: { title: "A service we depend on did not answer", description: "Try again in a moment. If it keeps happening, check the status page." },
    503: { title: "We are briefly unavailable", description: "The site is under maintenance or under heavy load. Try again in a few minutes." },
  },
  title: "Something went wrong",
  description: "Try again, or go back to the home page.",
};

/** Plain-language defaults per code (same as defaultErrorPageLabels.codes). */
export const errorPageCopy: Record<KnownCode, { title: string; description: string }> = defaultErrorPageLabels.codes;

export type ErrorPageLabelsInput = Partial<Omit<ErrorPageLabels, "codes">> & {
  codes?: Partial<Record<KnownCode, { title: string; description: string }>>;
};

export interface ErrorPageProps extends React.ComponentProps<"main"> {
  /** HTTP status. Known codes get default title and description. */
  code?: number;
  /** Render as a section instead of a main landmark, when the layout already has one. */
  as?: "main" | "section" | "div";
  /** Every string, for translation. Defaults in defaultErrorPageLabels. */
  labels?: ErrorPageLabelsInput;
}

/**
 * The 404 / 500 template. The code is set in the machine voice; the
 * explanation is plain and says what to do next. No illustrations of broken
 * robots, no jokes at the visitor's expense.
 */
export function ErrorPage({ code, as = "main", labels, className, children, ...props }: ErrorPageProps) {
  const Comp = as;
  const l = { ...defaultErrorPageLabels, ...labels, codes: { ...defaultErrorPageLabels.codes, ...labels?.codes } };
  const copy = code !== undefined ? (l.codes[code as KnownCode] as { title: string; description: string } | undefined) : undefined;
  return (
    <Comp
      data-slot="error-page"
      data-code={code}
      className={cn("@container/error grid min-h-[60dvh] w-full place-items-center px-4 py-16 text-foreground", className)}
      {...(props as React.ComponentProps<"div">)}
    >
      <div className="grid w-full max-w-xl justify-items-start gap-5">
        {children ?? (
          <>
            {code !== undefined ? <ErrorPageCode>{code}</ErrorPageCode> : null}
            <ErrorPageTitle>{copy?.title ?? l.title}</ErrorPageTitle>
            <ErrorPageDescription>{copy?.description ?? l.description}</ErrorPageDescription>
          </>
        )}
      </div>
    </Comp>
  );
}

/** The status code, large and in mono, with a hairline beneath: a timestamped fact, not a joke. */
export function ErrorPageCode({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="error-page-code"
      className={cn("w-full border-b-2 border-foreground pb-4 font-display text-[5rem] leading-[0.85] font-bold tracking-[-0.06em] tabular-nums text-foreground @md/error:text-[8rem]", className)}
      {...props}
    />
  );
}

export function ErrorPageTitle({ as: Tag = "h1", className, ...props }: React.ComponentProps<"h1"> & {
  /** Heading level. h1 on a real error page; h2 or lower when it sits inside another page. */
  as?: "h1" | "h2" | "h3";
}) {
  return <Tag data-slot="error-page-title" className={cn("font-display text-heading-2 tracking-[-0.04em] text-balance", className)} {...props} />;
}

export function ErrorPageDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="error-page-description" className={cn("text-pretty text-body text-muted-foreground", className)} {...props} />;
}

/** Home, back, contact support. Stacks on narrow widths. */
export function ErrorPageActions({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="error-page-actions"
      className={cn("mt-2 flex w-full flex-col gap-3 @sm/error:w-auto @sm/error:flex-row @sm/error:flex-wrap", className)}
      {...props}
    />
  );
}

/** A reference to quote to support: request id, time. Selectable, in mono. */
export function ErrorPageDetails({ className, ...props }: React.ComponentProps<"dl">) {
  return (
    <dl
      data-slot="error-page-details"
      className={cn(
        "grid w-full grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-lg border border-border bg-background px-3 py-2.5 text-caption",
        "[&_dd]:font-mono",
        "[&_dt]:text-muted-foreground [&_dd]:select-all [&_dd]:break-all",
        className,
      )}
      {...props}
    />
  );
}
