"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { MoreHorizontalIcon, PlusIcon, TriangleAlertIcon } from "../lib/icons.tsx";
import { sanitizeImgElementSrc } from "../lib/url.ts";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "./dropdown-menu.tsx";
import { SortableGrid, SortableGridHandle, SortableGridItem, SortableGridItemActions } from "./sortable-grid.tsx";

export interface ManagedPhoto {
  id: string;
  src: string;
  caption?: string;
  /** Natural size, for the quality check. */
  width?: number;
  height?: number;
  /** 0–1 while uploading. */
  progress?: number;
  /** Upload or processing failed. */
  error?: string;
  /** Degrees, applied on display; persist it and rotate on the server. */
  rotation?: 0 | 90 | 180 | 270;
}

export interface PhotoGroup {
  id: string;
  /** "Bedroom 1", "Kitchen", "Exterior". */
  title: string;
  photos: ManagedPhoto[];
}

export interface PhotoManagerLabels {
  cover: string;
  makeCover: string;
  moveTo: string;
  rotate: string;
  remove: string;
  addPhotos: string;
  dropHere: string;
  caption: string;
  captionPlaceholder: string;
  lowResolution: (min: number) => string;
  uploading: (pct: number) => string;
  actions: (name: string) => string;
  reorder: (name: string, position: number, total: number) => string;
  count: (n: number) => string;
  coverChanged: string;
  moved: (group: string) => string;
}

export const defaultPhotoManagerLabels: PhotoManagerLabels = {
  cover: "Cover photo",
  makeCover: "Make cover photo",
  moveTo: "Move to",
  rotate: "Rotate",
  remove: "Delete",
  addPhotos: "Add photos",
  dropHere: "Drop photos or browse",
  caption: "Caption",
  captionPlaceholder: "Add a caption",
  lowResolution: (min) => `Low res, under ${min}px`,
  uploading: (p) => `Uploading ${p}%`,
  actions: (n) => `Photo options for ${n}`,
  reorder: (n, p, t) => `Reorder ${n}, position ${p} of ${t}`,
  count: (n) => `${n} ${n === 1 ? "photo" : "photos"}`,
  coverChanged: "Cover photo changed.",
  moved: (g) => `Moved to ${g}.`,
};

export interface PhotoManagerProps extends Omit<React.ComponentProps<"div">, "onChange"> {
  groups: readonly PhotoGroup[];
  onGroupsChange: (groups: PhotoGroup[]) => void;
  /** Files picked or dropped into a group. Add them to `groups` (with progress) yourself. */
  onUpload?: (files: File[], groupId: string) => void;
  /** Id of the cover photo. Default: the first photo of the first group. */
  coverId?: string;
  onCoverChange?: (id: string) => void;
  /** Width under which a photo gets a quality warning. Default 1024. */
  minWidth?: number;
  /** Accepted types for the file picker. Default "image/*". */
  accept?: string;
  labels?: Partial<PhotoManagerLabels>;
}

/**
 * Photos grouped by room: drag (or use the keyboard) to reorder, pick the
 * cover, caption each one, move them between rooms, upload with progress
 * and see quality warnings before guests do.
 */
export function PhotoManager({
  groups,
  onGroupsChange,
  onUpload,
  coverId: coverProp,
  onCoverChange,
  minWidth = 1024,
  accept = "image/*",
  labels: labelsProp,
  className,
  ...props
}: PhotoManagerProps) {
  const labels = { ...defaultPhotoManagerLabels, ...labelsProp };
  const coverId = coverProp ?? groups[0]?.photos[0]?.id;

  const patchPhoto = (id: string, patch: Partial<ManagedPhoto>) =>
    onGroupsChange(groups.map((g) => ({ ...g, photos: g.photos.map((p) => (p.id === id ? { ...p, ...patch } : p)) })));
  const remove = (id: string) => onGroupsChange(groups.map((g) => ({ ...g, photos: g.photos.filter((p) => p.id !== id) })));
  const move = (id: string, to: string) => {
    const photo = groups.flatMap((g) => g.photos).find((p) => p.id === id);
    if (!photo) return;
    onGroupsChange(groups.map((g) => ({ ...g, photos: g.id === to ? [...g.photos.filter((p) => p.id !== id), photo] : g.photos.filter((p) => p.id !== id) })));
    announce(labels.moved(groups.find((g) => g.id === to)?.title ?? ""));
  };

  return (
    <div data-slot="photo-manager" className={cn("flex flex-col gap-8", className)} {...props}>
      {groups.map((group) => (
        <section key={group.id} data-slot="photo-manager-group" aria-labelledby={`${group.id}-title`} className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-3">
            <h3 id={`${group.id}-title`} className="font-display text-heading-4">
              {group.title}
            </h3>
            <span className="text-caption text-muted-foreground tabular-nums">{labels.count(group.photos.length)}</span>
          </div>
          <SortableGrid
            aria-label={group.title}
            items={group.photos}
            onReorder={(photos) => onGroupsChange(groups.map((g) => (g.id === group.id ? { ...g, photos } : g)))}
            minItemWidth="11rem"
          >
            {group.photos.map((photo, i) => {
              const name = photo.caption || `${group.title} ${i + 1}`;
              const low = photo.width !== undefined && photo.width < minWidth;
              const uploading = photo.progress !== undefined && photo.progress < 1;
              const isCover = photo.id === coverId;
              // A javascript: or other unsafe src from data never reaches the <img>: the tile stays empty.
              const src = sanitizeImgElementSrc(photo.src);
              return (
                <SortableGridItem
                  key={photo.id}
                  id={photo.id}
                  label={name}
                  ratio={null}
                  data-cover={isCover || undefined}
                  data-state={photo.error ? "error" : uploading ? "uploading" : low ? "warning" : "ready"}
                  className="flex flex-col rounded-xl"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-raised">
                    <SortableGridHandle label={labels.reorder(name, i + 1, group.photos.length)}>
                      {src ? (
                        <img
                          src={src}
                          alt=""
                          className={cn("pointer-events-none size-full object-cover transition-transform motion-layout", uploading && "opacity-60")}
                          style={photo.rotation ? { rotate: `${photo.rotation}deg` } : undefined}
                        />
                      ) : (
                        <span aria-hidden="true" data-slot="photo-manager-missing" className="block size-full" />
                      )}
                    </SortableGridHandle>
                    {isCover ? (
                      <span className="pointer-events-none absolute start-2 bottom-2 z-[1] inline-flex h-6 items-center rounded-full bg-card px-2.5 text-caption font-semibold shadow-sm">
                        {labels.cover}
                      </span>
                    ) : null}
                    {low || photo.error ? (
                      <span
                        className={cn(
                          "pointer-events-none absolute end-2 bottom-2 z-[1] inline-flex h-6 max-w-[calc(100%-1rem)] items-center gap-1 rounded-full px-2 text-caption font-semibold",
                          photo.error ? "bg-destructive text-destructive-foreground" : "bg-warning text-warning-foreground",
                        )}
                      >
                        <TriangleAlertIcon className="size-3.5 shrink-0" />
                        <span className="truncate">{photo.error ?? labels.lowResolution(minWidth)}</span>
                      </span>
                    ) : null}
                    {uploading ? (
                      <div className="pointer-events-none absolute inset-x-3 top-1/2 z-[1] flex flex-col gap-1.5">
                        <div
                          role="progressbar"
                          aria-label={labels.uploading(Math.round((photo.progress ?? 0) * 100))}
                          aria-valuenow={Math.round((photo.progress ?? 0) * 100)}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          className="h-1.5 overflow-hidden rounded-full bg-foreground/25"
                        >
                          <div className="h-full rounded-full bg-foreground transition-[width] motion-layout" style={{ width: `${(photo.progress ?? 0) * 100}%` }} />
                        </div>
                        <span className="self-center rounded-full bg-card px-2 text-caption tabular-nums">{labels.uploading(Math.round((photo.progress ?? 0) * 100))}</span>
                      </div>
                    ) : null}
                    <SortableGridItemActions>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            aria-label={labels.actions(name)}
                            className="pressable focus-ring grid size-8 place-content-center rounded-full bg-card/95 text-foreground shadow-sm"
                          >
                            <MoreHorizontalIcon className="size-4" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {!isCover ? (
                            <DropdownMenuItem
                              onSelect={() => {
                                onCoverChange?.(photo.id);
                                announce(labels.coverChanged);
                              }}
                            >
                              {labels.makeCover}
                            </DropdownMenuItem>
                          ) : null}
                          {groups.length > 1 ? (
                            <DropdownMenuSub>
                              <DropdownMenuSubTrigger>{labels.moveTo}</DropdownMenuSubTrigger>
                              <DropdownMenuSubContent>
                                {groups
                                  .filter((g) => g.id !== group.id)
                                  .map((g) => (
                                    <DropdownMenuItem key={g.id} onSelect={() => move(photo.id, g.id)}>
                                      {g.title}
                                    </DropdownMenuItem>
                                  ))}
                              </DropdownMenuSubContent>
                            </DropdownMenuSub>
                          ) : null}
                          <DropdownMenuItem onSelect={() => patchPhoto(photo.id, { rotation: (((photo.rotation ?? 0) + 90) % 360) as ManagedPhoto["rotation"] })}>
                            {labels.rotate}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem variant="destructive" onSelect={() => remove(photo.id)}>
                            {labels.remove}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </SortableGridItemActions>
                  </div>
                  <input
                    type="text"
                    value={photo.caption ?? ""}
                    onChange={(e) => patchPhoto(photo.id, { caption: e.target.value })}
                    placeholder={labels.captionPlaceholder}
                    aria-label={`${labels.caption}, ${group.title} ${i + 1}`}
                    className="h-10 w-full min-w-0 border-t border-border bg-transparent px-3 text-body-sm outline-none placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring"
                  />
                </SortableGridItem>
              );
            })}
          </SortableGrid>
          {onUpload ? <UploadTile accept={accept} label={`${labels.addPhotos}: ${group.title}`} hint={labels.dropHere} onFiles={(files) => onUpload(files, group.id)} /> : null}
        </section>
      ))}
    </div>
  );
}

function UploadTile({ accept, label, hint, onFiles }: { accept: string; label: string; hint: string; onFiles: (files: File[]) => void }) {
  const input = React.useRef<HTMLInputElement>(null);
  const [over, setOver] = React.useState(false);
  return (
    <div
      data-slot="photo-manager-upload"
      data-state={over ? "over" : "idle"}
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const files = [...e.dataTransfer.files].filter((f) => f.type.startsWith("image/"));
        if (files.length) onFiles(files);
      }}
      className={cn(
        "flex items-center justify-center rounded-xl border-2 border-dashed border-input transition-colors motion-hover",
        over && "border-foreground bg-accent",
      )}
    >
      <button type="button" onClick={() => input.current?.click()} className="pressable focus-ring flex h-14 w-full items-center justify-center gap-2 rounded-xl text-label">
        <PlusIcon className="size-4" />
        <span>{label}</span>
        <span className="hidden text-caption font-normal text-muted-foreground sm:inline">· {hint}</span>
      </button>
      <input
        ref={input}
        type="file"
        accept={accept}
        multiple
        hidden
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          if (files.length) onFiles(files);
          e.target.value = "";
        }}
      />
    </div>
  );
}
