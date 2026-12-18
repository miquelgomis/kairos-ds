"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { KeyIcon, MailIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";

type MarkProps = React.ComponentProps<"svg">;

function Mark({ children, ...props }: MarkProps) {
  return (
    <svg viewBox="0 0 24 24" width={16} height={16} fill="currentColor" aria-hidden="true" focusable="false" {...props}>
      {children}
    </svg>
  );
}

/**
 * Monochrome provider marks, drawn to sit next to text in currentColor.
 * Teams bound by a provider's colour rules (Google, Apple) can pass the
 * official asset through `icon`.
 */
const marks: Record<string, (props: MarkProps) => React.ReactElement> = {
  google: (p) => (
    <Mark {...p}>
      <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z" />
    </Mark>
  ),
  apple: (p) => (
    <Mark {...p}>
      <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
    </Mark>
  ),
  github: (p) => (
    <Mark {...p}>
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </Mark>
  ),
  microsoft: (p) => (
    <Mark {...p}>
      <path d="M1.5 1.5h9.75v9.75H1.5zM12.75 1.5h9.75v9.75h-9.75zM1.5 12.75h9.75v9.75H1.5zM12.75 12.75h9.75v9.75h-9.75z" />
    </Mark>
  ),
  facebook: (p) => (
    <Mark {...p}>
      <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z" />
    </Mark>
  ),
  linkedin: (p) => (
    <Mark {...p}>
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </Mark>
  ),
  x: (p) => (
    <Mark {...p}>
      <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
    </Mark>
  ),
  sso: (p) => <KeyIcon {...p} />,
  email: (p) => <MailIcon {...p} />,
};

/** Provider ids with a built-in mark. Any other id falls back to its first letter. */
export const providerMarkIds = Object.keys(marks);

export interface ProviderMarkProps extends React.ComponentProps<"span"> {
  /** "google", "apple", "github", "microsoft", "facebook", "linkedin", "x", "sso", "email", or your own id. */
  provider: string;
  /** Used for the letter fallback when the provider has no built-in mark. */
  name?: string;
}

/** A provider's mark in currentColor, or its initial in a small rounded square. */
export function ProviderMark({ provider, name, className, ...props }: ProviderMarkProps) {
  const draw = marks[provider.toLowerCase()];
  return (
    <span
      data-slot="provider-mark"
      data-provider={provider}
      data-icon=""
      aria-hidden="true"
      className={cn("inline-grid size-4 shrink-0 place-items-center [&_svg]:size-full", className)}
      {...props}
    >
      {draw ? (
        draw({})
      ) : (
        <span className="grid size-full place-items-center rounded-xs bg-foreground text-[0.625rem] leading-none font-bold text-background">
          {(name ?? provider).slice(0, 1).toUpperCase()}
        </span>
      )}
    </span>
  );
}

export interface SocialProvider {
  /** "google", "apple", "github"… or any id you handle in onSelect. */
  id: string;
  /** Shown in the button: "Continue with Google". */
  name: string;
  /** Your own mark: any icon library, an <img>, an inline SVG. */
  icon?: React.ReactNode;
  /** Mark the provider this person used last time. */
  lastUsed?: boolean;
  disabled?: boolean;
}

export interface SocialLoginButtonsProps extends Omit<React.ComponentProps<"div">, "onSelect"> {
  providers: readonly SocialProvider[];
  /** Start the provider's flow. Return a promise to keep that button busy until it settles. */
  onSelect?: (id: string) => void | Promise<unknown>;
  /** Busy provider, when you track it yourself. */
  pendingId?: string | null;
  /** "stack": full-width rows. "grid": two columns from `sm`. "row": icon-only buttons in one row. */
  layout?: "stack" | "grid" | "row";
  /** The button text. Default labels.continueWith, "Continue with {name}". Wins over labels. */
  label?: (provider: SocialProvider) => string;
  size?: "md" | "lg";
  /** Every string, for translation. Defaults in defaultSocialLoginButtonsLabels. */
  labels?: Partial<SocialLoginButtonsLabels>;
}

export interface SocialLoginButtonsLabels {
  /** Name of the group, unless aria-label is given. */
  group: string;
  continueWith: (name: string) => string;
  lastUsed: string;
  /** Name of an icon-only button for the last-used provider. */
  withLastUsed: (text: string) => string;
  /** Shown when onSelect throws without a message. */
  error: string;
}

export const defaultSocialLoginButtonsLabels: SocialLoginButtonsLabels = {
  group: "Sign in with a provider",
  continueWith: (name) => `Continue with ${name}`,
  lastUsed: "Last used",
  withLastUsed: (text) => `${text} (last used)`,
  error: "Something went wrong. Try again.",
};

/**
 * Sign-in provider buttons from a list of data. Each shows its mark, a
 * "Last used" note when it applies, and its own busy state.
 */
export function SocialLoginButtons({
  providers,
  onSelect,
  pendingId: pendingProp,
  layout = "stack",
  label: labelProp,
  size = "lg",
  labels: labelsProp,
  className,
  ...props
}: SocialLoginButtonsProps) {
  const l = { ...defaultSocialLoginButtonsLabels, ...labelsProp };
  const label = labelProp ?? ((p: SocialProvider) => l.continueWith(p.name));
  const [pendingState, setPendingState] = React.useState<string | null>(null);
  const baseId = React.useId();
  const pendingId = pendingProp !== undefined ? pendingProp : pendingState;
  const [error, setError] = React.useState<string | null>(null);

  const select = async (id: string) => {
    setError(null);
    try {
      const result = onSelect?.(id);
      if (result && typeof (result as Promise<unknown>).then === "function") {
        setPendingState(id);
        try {
          await result;
        } finally {
          setPendingState((current) => (current === id ? null : current));
        }
      }
    } catch (cause) {
      // A provider flow that fails to start says so under the buttons.
      setError(cause instanceof Error && cause.message ? cause.message : l.error);
    }
  };

  return (
    <div
      data-slot="social-login-buttons"
      data-layout={layout}
      role="group"
      aria-label={props["aria-label"] ?? l.group}
      className={cn(
        layout === "stack" && "grid gap-2.5",
        layout === "grid" && "grid gap-2.5 sm:grid-cols-2",
        layout === "row" && "flex flex-wrap justify-center gap-2.5",
        className,
      )}
      {...props}
    >
      {providers.map((provider) => {
        const text = label(provider);
        const busy = pendingId === provider.id;
        const mark = provider.icon ?? <ProviderMark provider={provider.id} name={provider.name} />;
        if (layout === "row") {
          return (
            <Button
              key={provider.id}
              type="button"
              variant="outline"
              size="icon"
              data-slot="social-login-button"
              data-provider={provider.id}
              data-last-used={provider.lastUsed || undefined}
              aria-label={provider.lastUsed ? l.withLastUsed(text) : text}
              title={text}
              pending={busy}
              disabled={provider.disabled || (pendingId != null && !busy)}
              onClick={() => void select(provider.id)}
              className={cn(
                size === "lg" ? "size-11" : "size-9",
                "[&_[data-icon]]:size-4.5 [&_svg:not([class*='size-'])]:size-4.5",
                provider.lastUsed && "border-foreground",
              )}
            >
              {mark}
            </Button>
          );
        }
        return (
          <div key={provider.id} className="relative">
            <Button
              type="button"
              variant="outline"
              size={size}
              data-slot="social-login-button"
              data-provider={provider.id}
              data-last-used={provider.lastUsed || undefined}
              aria-describedby={provider.lastUsed ? `${baseId}-last` : undefined}
              pending={busy}
              disabled={provider.disabled || (pendingId != null && !busy)}
              onClick={() => void select(provider.id)}
              className={cn("w-full px-4 text-body-sm [&_[data-icon]]:size-4.5", provider.lastUsed && "border-foreground")}
            >
              {mark}
              <span className="min-w-0 truncate">{text}</span>
            </Button>
            {provider.lastUsed ? (
              <span
                id={`${baseId}-last`}
                data-slot="social-login-last-used"
                className="pointer-events-none absolute -top-2.5 end-4 animate-snap-in rounded-full bg-highlight px-2 text-caption leading-5 font-semibold text-highlight-foreground"
              >
                {l.lastUsed}
              </span>
            ) : null}
          </div>
        );
      })}
      {error ? (
        <p role="alert" data-slot="social-login-error" className="basis-full text-center text-body-sm text-destructive sm:col-span-2">
          {error}
        </p>
      ) : null}
    </div>
  );
}
