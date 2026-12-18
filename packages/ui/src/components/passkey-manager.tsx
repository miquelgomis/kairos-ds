"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatDate, formatRelativeTime } from "../lib/format.ts";
import { KeyIcon, PasskeyIcon, PlusIcon } from "../lib/icons.tsx";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "./alert-dialog.tsx";
import { Button } from "./button.tsx";
import { Input } from "./input.tsx";
import { useLocale } from "./locale-provider.tsx";
import { formatHydrationSafeDate, useHydratedNow, useHydrationSafeTimeZone } from "./relative-time.tsx";

export interface Passkey {
  id: string;
  /** "iCloud Keychain", "YubiKey 5C", or the name the person gave it. */
  name: string;
  kind?: "passkey" | "security-key";
  createdAt: Date;
  lastUsedAt?: Date | null;
  /** Where it syncs: "Synced with iCloud Keychain". */
  syncedVia?: string;
  icon?: React.ReactNode;
}

export interface PasskeyManagerProps extends Omit<React.ComponentProps<"div">, "children"> {
  passkeys: readonly Passkey[];
  /** Run navigator.credentials.create (or your library). Return a string to show an error. */
  onAdd?: () => void | string | Promise<void | string>;
  onRename?: (id: string, name: string) => void | Promise<void>;
  /** Asks first. */
  onRemove?: (id: string) => void | Promise<void>;
  /** Removing the last passkey would leave no way in: pass false to block it. Default true. */
  canRemoveLast?: boolean;
  /** Every string, for translation. Defaults in defaultPasskeyManagerLabels. */
  labels?: Partial<PasskeyManagerLabels>;
}

export interface PasskeyManagerLabels {
  emptyTitle: string;
  emptyBody: string;
  addFailed: string;
  renamed: (name: string) => string;
  nameField: string;
  save: string;
  cancel: string;
  /** Dates arrive formatted in the locale; `when` is relative ("2 days ago") or a date. */
  added: (date: string) => string;
  lastUsed: (when: string) => string;
  neverUsed: string;
  rename: string;
  renameKey: (name: string) => string;
  remove: string;
  removeKey: (name: string) => string;
  lastKey: string;
  add: string;
  confirmTitle: (name: string) => string;
  confirmBody: string;
  confirm: string;
  removed: (name: string) => string;
  /** Shown when onRename or onRemove throws without a message. */
  error: string;
}

export const defaultPasskeyManagerLabels: PasskeyManagerLabels = {
  emptyTitle: "No passkeys yet",
  emptyBody: "Sign in with your fingerprint, face or screen lock instead of a password. Passkeys can't be phished.",
  addFailed: "Couldn't add the passkey. Try again.",
  renamed: (name) => `Renamed to ${name}.`,
  nameField: "Passkey name",
  save: "Save",
  cancel: "Cancel",
  added: (date) => `Added ${date}`,
  lastUsed: (when) => `last used ${when}`,
  neverUsed: "never used",
  rename: "Rename",
  renameKey: (name) => `Rename ${name}`,
  remove: "Remove",
  removeKey: (name) => `Remove ${name}`,
  lastKey: "Add another passkey or a password before removing this one.",
  add: "Add a passkey",
  confirmTitle: (name) => `Remove ${name}?`,
  confirmBody: "You won't be able to sign in with it. The passkey stays on the device until you delete it there too.",
  confirm: "Remove passkey",
  removed: (name) => `${name} removed.`,
  error: "Something went wrong. Try again.",
};

/** Passkeys and security keys on an account: add, rename, remove, with created and last-used dates. */
export function PasskeyManager({ passkeys, onAdd, onRename, onRemove, canRemoveLast = true, labels: labelsProp, className, ...props }: PasskeyManagerProps) {
  const { locale } = useLocale();
  const l = { ...defaultPasskeyManagerLabels, ...labelsProp };
  const timeZone = useHydrationSafeTimeZone();
  // "last used 2 days ago" needs the clock: the date until hydration, so the server render reads none.
  const now = useHydratedNow();
  const [adding, setAdding] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [editing, setEditing] = React.useState<string | null>(null);
  const [draft, setDraft] = React.useState("");
  const [removing, setRemoving] = React.useState<Passkey | null>(null);
  const renameRefs = React.useRef(new Map<string, HTMLButtonElement | null>());

  const add = async () => {
    setAdding(true);
    setError(null);
    try {
      const result = await onAdd?.();
      if (typeof result === "string" && result) {
        setError(result);
        announce(result, "assertive");
      }
    } catch (cause) {
      if (!(cause instanceof DOMException && cause.name === "NotAllowedError")) setError(l.addFailed);
    } finally {
      setAdding(false);
    }
  };

  const finishRename = async (key: Passkey, save: boolean) => {
    const name = draft.trim();
    setEditing(null);
    if (save && name && name !== key.name) {
      setError(null);
      try {
        await onRename?.(key.id, name);
        announce(l.renamed(name));
      } catch (cause) {
        setError(cause instanceof Error && cause.message ? cause.message : l.error);
      }
    }
    requestAnimationFrame(() => renameRefs.current.get(key.id)?.focus());
  };

  return (
    <div data-slot="passkey-manager" className={cn("grid gap-3", className)} {...props}>
      {passkeys.length === 0 ? (
        <div className="grid justify-items-center gap-2 rounded-2xl border-2 border-dashed border-border p-6 text-center">
          <PasskeyIcon className="size-6 text-muted-foreground" />
          <p className="text-label">{l.emptyTitle}</p>
          <p className="max-w-sm text-body-sm text-pretty text-muted-foreground">
            {l.emptyBody}
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
          {passkeys.map((key) => {
            const last = passkeys.length === 1 && !canRemoveLast;
            return (
              <li key={key.id} data-slot="passkey" data-state={editing === key.id ? "editing" : "idle"} className="flex flex-wrap items-center gap-3 p-4">
                <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-foreground/10 [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5">
                  {key.icon ?? (key.kind === "security-key" ? <KeyIcon /> : <PasskeyIcon />)}
                </span>
                {editing === key.id ? (
                  <form
                    className="flex min-w-0 flex-1 flex-wrap items-center gap-2"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void finishRename(key, true);
                    }}
                  >
                    <Input
                      aria-label={l.nameField}
                      autoFocus
                      value={draft}
                      maxLength={64}
                      onChange={(e) => setDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          e.preventDefault();
                          void finishRename(key, false);
                        }
                      }}
                      className="min-w-40 flex-1"
                    />
                    <Button type="submit" size="sm">{l.save}</Button>
                    <Button type="button" size="sm" variant="ghost" onClick={() => void finishRename(key, false)}>{l.cancel}</Button>
                  </form>
                ) : (
                  <>
                    <div className="grid min-w-0 flex-1 gap-0.5">
                      <span className="truncate text-label">{key.name}</span>
                      <span className="text-caption text-muted-foreground" suppressHydrationWarning>
                        {[
                          key.syncedVia,
                          l.added(formatDate(key.createdAt, locale, { timeZone })),
                          key.lastUsedAt ? l.lastUsed(now === null ? formatHydrationSafeDate(key.lastUsedAt, locale, timeZone) : formatRelativeTime(key.lastUsedAt, locale, { now })) : l.neverUsed,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </div>
                    <div className="flex gap-1">
                      {onRename ? (
                        <Button
                          ref={(el: HTMLButtonElement | null) => {
                            renameRefs.current.set(key.id, el);
                          }}
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-label={l.renameKey(key.name)}
                          onClick={() => {
                            setDraft(key.name);
                            setEditing(key.id);
                          }}
                        >
                          {l.rename}
                        </Button>
                      ) : null}
                      {onRemove ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={last}
                          title={last ? l.lastKey : undefined}
                          aria-label={l.removeKey(key.name)}
                          onClick={() => setRemoving(key)}
                        >
                          {l.remove}
                        </Button>
                      ) : null}
                    </div>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {error ? <p role="alert" className="text-body-sm text-destructive">{error}</p> : null}
      {onAdd ? (
        <div>
          <Button type="button" variant="secondary" pending={adding} onClick={() => void add()}>
            <PlusIcon />
            {l.add}
          </Button>
        </div>
      ) : null}
      <AlertDialog open={removing !== null} onOpenChange={(open) => !open && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{l.confirmTitle(removing?.name ?? "")}</AlertDialogTitle>
            <AlertDialogDescription>
              {l.confirmBody}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{l.cancel}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={async () => {
                if (!removing) return;
                setError(null);
                try {
                  await onRemove?.(removing.id);
                  announce(l.removed(removing.name));
                } catch (cause) {
                  setError(cause instanceof Error && cause.message ? cause.message : l.error);
                }
              }}
            >
              {l.confirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
