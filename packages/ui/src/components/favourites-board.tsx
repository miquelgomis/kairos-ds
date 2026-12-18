"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { CheckIcon, MoreHorizontalIcon, PlusIcon } from "../lib/icons.tsx";
import { sanitizeImgElementSrc, sanitizeUrl } from "../lib/url.ts";
import { Button } from "./button.tsx";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "./dialog.tsx";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "./dropdown-menu.tsx";

export interface Wishlist {
  id: string;
  name: string;
  /** Up to four cover photos for the mosaic. */
  photos: readonly string[];
  count: number;
  /** "Saved 2 days ago", "12–17 May". */
  meta?: React.ReactNode;
  href?: string;
}

export interface FavouritesBoardLabels {
  create: string;
  createTitle: string;
  rename: string;
  renameTitle: string;
  share: string;
  remove: string;
  removeTitle: (name: string) => string;
  removeDescription: string;
  name: string;
  namePlaceholder: string;
  save: string;
  cancel: string;
  saved: (n: number) => string;
  options: (name: string) => string;
  maxLength: (n: number) => string;
  saveTo: string;
  savedTo: (name: string) => string;
  removedFrom: (name: string) => string;
}

export const defaultFavouritesLabels: FavouritesBoardLabels = {
  create: "Create wishlist",
  createTitle: "Create a wishlist",
  rename: "Rename",
  renameTitle: "Rename wishlist",
  share: "Share",
  remove: "Delete",
  removeTitle: (n) => `Delete ${n}?`,
  removeDescription: "The saved places go with it. This can't be undone.",
  name: "Name",
  namePlaceholder: "Summer in Mallorca",
  save: "Save",
  cancel: "Cancel",
  saved: (n) => `${n} saved`,
  options: (n) => `Options for ${n}`,
  maxLength: (n) => `${n} ${n === 1 ? "character" : "characters"} maximum`,
  saveTo: "Save to wishlist",
  savedTo: (n) => `Saved to ${n}.`,
  removedFrom: (n) => `Removed from ${n}.`,
};

/** One photo, one big and two small, or four in a square. */
function Mosaic({ photos: photosProp, className }: { photos: readonly string[]; className?: string }) {
  // Only photos a browser can safely load: javascript: or data:text/html never reach an src.
  const photos = photosProp.flatMap((p) => sanitizeImgElementSrc(p) ?? []);
  const n = photos.length >= 4 ? 4 : photos.length >= 3 ? 3 : Math.min(photos.length, 1);
  const shown = photos.slice(0, n);
  return (
    <div aria-hidden="true" className={cn("grid aspect-square grid-cols-2 grid-rows-2 gap-0.5 overflow-hidden rounded-2xl bg-raised", className)}>
      {shown.map((src, i) => (
        <img key={`${src}-${i}`} src={src} alt="" className={cn("size-full object-cover", n === 1 && "col-span-2 row-span-2", n === 3 && i === 0 && "row-span-2")} />
      ))}
    </div>
  );
}

function NameDialog({
  open,
  onOpenChange,
  title,
  initial,
  labels,
  onSubmit,
  maxLength = 50,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  initial: string;
  labels: FavouritesBoardLabels;
  onSubmit: (name: string) => void;
  maxLength?: number;
}) {
  const [name, setName] = React.useState(initial);
  const id = React.useId();
  // Each opening (or a new initial name while open) starts from the initial name.
  const [synced, setSynced] = React.useState({ open, initial });
  if (synced.open !== open || synced.initial !== initial) {
    setSynced({ open, initial });
    if (open) setName(initial);
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            onSubmit(name.trim());
            onOpenChange(false);
          }}
          className="flex flex-col gap-5"
        >
          <DialogHeader>
            <DialogTitle className="font-display text-heading-3">{title}</DialogTitle>
            <DialogDescription className="sr-only">{labels.maxLength(maxLength)}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={id} className="text-label">
              {labels.name}
            </label>
            <input
              id={id}
              value={name}
              maxLength={maxLength}
              onChange={(e) => setName(e.target.value)}
              placeholder={labels.namePlaceholder}
              className="h-11 rounded-lg border border-input bg-card px-3 text-body shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
            <p className="text-caption text-muted-foreground tabular-nums">
              {name.length}/{maxLength}
            </p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {labels.cancel}
            </Button>
            <Button type="submit" disabled={!name.trim()}>
              {labels.save}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** A real number of saved items: NaN, Infinity or a negative count prints nothing rather than "NaN saved". */
function isCount(n: number): boolean {
  return Number.isFinite(n) && n >= 0;
}

export interface FavouritesBoardProps extends React.ComponentProps<"div"> {
  lists: readonly Wishlist[];
  onCreate?: (name: string) => void;
  onRename?: (id: string, name: string) => void;
  onDelete?: (id: string) => void;
  /** Copy a share link, open the share sheet… */
  onShare?: (id: string) => void;
  labels?: Partial<FavouritesBoardLabels>;
}

/**
 * Wishlists as named collections: a mosaic of the first photos, the count,
 * and create, rename, share and delete. Pair with SaveToListDialog when a
 * heart is pressed.
 */
export function FavouritesBoard({ lists, onCreate, onRename, onDelete, onShare, labels: labelsProp, className, ...props }: FavouritesBoardProps) {
  const labels = { ...defaultFavouritesLabels, ...labelsProp };
  const [dialog, setDialog] = React.useState<{ kind: "create" | "rename" | "delete"; list?: Wishlist } | null>(null);
  return (
    <div data-slot="favourites-board" className={cn("grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4", className)} {...props}>
      {lists.map((list) => {
        const href = sanitizeUrl(list.href) ?? undefined;
        return (
          <article key={list.id} data-slot="favourites-board-list" className="group/list relative flex flex-col gap-2">
            <Mosaic photos={list.photos} className="transition-[translate,box-shadow] motion-hover group-hover/list:-translate-y-0.5 group-hover/list:shadow-md" />
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="truncate text-label">
                  {href ? (
                    <a href={href} className="outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-ring">
                      {list.name}
                    </a>
                  ) : (
                    list.name
                  )}
                </h3>
                <p className="truncate text-caption text-muted-foreground">{list.meta ?? (isCount(list.count) ? labels.saved(list.count) : null)}</p>
              </div>
              {onRename || onDelete || onShare ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button type="button" aria-label={labels.options(list.name)} className="pressable focus-ring relative z-[1] grid size-8 shrink-0 place-content-center rounded-full transition-colors motion-hover hover:bg-accent">
                      <MoreHorizontalIcon className="size-4" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {onShare ? <DropdownMenuItem onSelect={() => onShare(list.id)}>{labels.share}</DropdownMenuItem> : null}
                    {onRename ? <DropdownMenuItem onSelect={() => setDialog({ kind: "rename", list })}>{labels.rename}</DropdownMenuItem> : null}
                    {onDelete ? (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant="destructive" onSelect={() => setDialog({ kind: "delete", list })}>
                          {labels.remove}
                        </DropdownMenuItem>
                      </>
                    ) : null}
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : null}
            </div>
          </article>
        );
      })}
      {onCreate ? (
        <button
          type="button"
          data-slot="favourites-board-create"
          onClick={() => setDialog({ kind: "create" })}
          className="pressable focus-ring flex aspect-square flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-input text-label transition-colors motion-hover hover:border-foreground hover:bg-accent"
        >
          <PlusIcon className="size-6" />
          {labels.create}
        </button>
      ) : null}

      <NameDialog
        open={dialog?.kind === "create" || dialog?.kind === "rename"}
        onOpenChange={(o) => !o && setDialog(null)}
        title={dialog?.kind === "rename" ? labels.renameTitle : labels.createTitle}
        initial={dialog?.kind === "rename" ? (dialog.list?.name ?? "") : ""}
        labels={labels}
        onSubmit={(name) => (dialog?.kind === "rename" && dialog.list ? onRename?.(dialog.list.id, name) : onCreate?.(name))}
      />
      <Dialog open={dialog?.kind === "delete"} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-heading-3">{labels.removeTitle(dialog?.list?.name ?? "")}</DialogTitle>
            <DialogDescription>{labels.removeDescription}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(null)}>
              {labels.cancel}
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (dialog?.list) onDelete?.(dialog.list.id);
                setDialog(null);
              }}
            >
              {labels.remove}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export interface SaveToListDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lists: readonly Wishlist[];
  /** Lists that already hold the item. */
  savedIn?: readonly string[];
  onToggle: (listId: string, saved: boolean) => void;
  onCreate?: (name: string) => void;
  labels?: Partial<FavouritesBoardLabels>;
}

/** "Save to…": the dialog that opens when a heart is pressed and there is more than one list. */
export function SaveToListDialog({ open, onOpenChange, lists, savedIn = [], onToggle, onCreate, labels: labelsProp }: SaveToListDialogProps) {
  const labels = { ...defaultFavouritesLabels, ...labelsProp };
  const [creating, setCreating] = React.useState(false);
  return (
    <>
      <Dialog open={open && !creating} onOpenChange={onOpenChange}>
        <DialogContent data-slot="save-to-list-dialog" className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-heading-3">{labels.saveTo}</DialogTitle>
            <DialogDescription className="sr-only">{labels.saveTo}</DialogDescription>
          </DialogHeader>
          <ul className="grid max-h-[60dvh] grid-cols-2 gap-4 overflow-y-auto p-1 sm:grid-cols-3">
            {lists.map((l) => {
              const on = savedIn.includes(l.id);
              return (
                <li key={l.id}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => {
                      onToggle(l.id, !on);
                      announce(on ? labels.removedFrom(l.name) : labels.savedTo(l.name));
                    }}
                    className="group/pick focus-ring flex w-full flex-col gap-1.5 rounded-2xl text-start"
                  >
                    <span className="relative block">
                      <Mosaic photos={l.photos} className={cn("transition-shadow motion-hover", on && "outline-2 outline-offset-2 outline-foreground")} />
                      {on ? (
                        <span className="absolute end-2 top-2 grid size-7 place-content-center rounded-full bg-foreground text-background shadow-sm animate-snap-in">
                          <CheckIcon className="size-4" />
                        </span>
                      ) : null}
                    </span>
                    <span className="truncate text-label">{l.name}</span>
                    {isCount(l.count) ? <span className="text-caption text-muted-foreground">{labels.saved(l.count)}</span> : null}
                  </button>
                </li>
              );
            })}
          </ul>
          {onCreate ? (
            <DialogFooter>
              <Button variant="outline" onClick={() => setCreating(true)}>
                <PlusIcon />
                {labels.create}
              </Button>
            </DialogFooter>
          ) : null}
        </DialogContent>
      </Dialog>
      <NameDialog
        open={creating}
        onOpenChange={(o) => {
          setCreating(o);
        }}
        title={labels.createTitle}
        initial=""
        labels={labels}
        onSubmit={(name) => onCreate?.(name)}
      />
    </>
  );
}
