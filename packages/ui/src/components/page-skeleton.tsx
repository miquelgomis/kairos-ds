"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import {
  Skeleton,
  SkeletonArticle,
  SkeletonButton,
  SkeletonCircle,
  SkeletonComments,
  SkeletonForm,
  SkeletonImage,
  SkeletonList,
  SkeletonMessage,
  SkeletonRegion,
  SkeletonStat,
  SkeletonTable,
  SkeletonText,
} from "./skeleton.tsx";

export type PageSkeletonLayout = "dashboard" | "list" | "detail" | "article" | "settings" | "chat";

export interface PageSkeletonProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** Which page shape to draw. */
  layout: PageSkeletonLayout;
  /** Spoken once if loading is slow, and the region's name. Default "Loading page". */
  label?: string;
}

function PageHeader({ actions = true }: { actions?: boolean }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="grid min-w-0 flex-[1_1_14rem] gap-1">
        <SkeletonText size="body-sm" lines={1} width="6rem" />
        <SkeletonText size="h2" width="14rem" className="max-w-full" />
      </div>
      {actions ? (
        <div className="flex gap-2">
          <SkeletonButton className="w-24" />
          <SkeletonButton className="w-28" />
        </div>
      ) : null}
    </div>
  );
}

function Dashboard() {
  return (
    <>
      <PageHeader />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <SkeletonStat key={i} />
        ))}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-3">
        <div className="grid min-w-0 gap-4 rounded-2xl border border-border bg-card p-5 lg:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <SkeletonText size="h4" width="9rem" className="min-w-0 shrink" />
            <Skeleton className="h-8 w-20 shrink-0 rounded-full sm:w-28" />
          </div>
          {/* chart: bars along a baseline */}
          <div className="flex h-48 items-end gap-2 border-b border-border">
            {[45, 62, 38, 70, 55, 80, 66, 90, 58, 74, 49, 85].map((h, i) => (
              <Skeleton key={i} className="flex-1 rounded-b-none rounded-t-md" style={{ height: `${h}%` }} />
            ))}
          </div>
        </div>
        <div className="min-w-0 rounded-2xl border border-border bg-card px-5 py-2">
          <SkeletonList rows={4} />
        </div>
      </div>
      <SkeletonTable rows={5} columns={5} />
    </>
  );
}

function List() {
  return (
    <>
      <PageHeader />
      <div className="flex flex-wrap items-center gap-2">
        <Skeleton className="h-9 w-full rounded-lg sm:w-64" />
        <Skeleton className="h-8 w-20 rounded-full" />
        <Skeleton className="h-8 w-24 rounded-full" />
        <Skeleton className="h-8 w-16 rounded-full" />
      </div>
      <SkeletonTable rows={8} columns={5} />
      <div className="flex items-center justify-between">
        <Skeleton className="h-3.5 w-28 rounded-full" />
        <div className="flex gap-2">
          <SkeletonButton size="icon" />
          <SkeletonButton size="icon" />
        </div>
      </div>
    </>
  );
}

function Detail() {
  return (
    <>
      <PageHeader />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="grid content-start gap-6">
          <div className="grid gap-4 rounded-2xl border border-border bg-card p-5">
            <SkeletonText size="h4" width="8rem" />
            <SkeletonText size="body" lines={4} />
          </div>
          <div className="grid gap-4 rounded-2xl border border-border bg-card p-5">
            <SkeletonText size="h4" width="7rem" />
            <SkeletonComments count={2} />
          </div>
        </div>
        <div className="grid content-start gap-4 rounded-2xl border border-border bg-card p-5">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="grid gap-1">
              <Skeleton className="h-3 w-16 rounded-full" />
              <Skeleton className={cn("h-4 rounded-full", i % 2 ? "w-28" : "w-36")} />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function Settings() {
  return (
    <>
      <PageHeader actions={false} />
      <div className="grid gap-6 md:grid-cols-[12rem_minmax(0,1fr)]">
        <div className="flex gap-2 overflow-hidden md:grid md:content-start md:gap-1">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className={cn("h-8 shrink-0 rounded-full", i === 0 ? "w-24 md:w-full" : "w-20 md:w-3/4")} />
          ))}
        </div>
        <div className="grid gap-6">
          <div className="grid gap-5 rounded-2xl border border-border bg-card p-5">
            <div className="grid gap-1">
              <SkeletonText size="h4" width="9rem" />
              <SkeletonText size="body-sm" lines={1} width="60%" />
            </div>
            <div className="flex items-center gap-4">
              <SkeletonCircle size="xl" />
              <SkeletonButton size="sm" className="w-28" />
            </div>
            <SkeletonForm fields={3} />
          </div>
          <div className="grid gap-4 rounded-2xl border border-border bg-card p-5">
            <SkeletonText size="h4" width="8rem" />
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="flex items-center justify-between gap-6">
                <div className="grid flex-1">
                  <SkeletonText size="body-sm" lines={1} width="40%" />
                  <SkeletonText size="caption" lines={1} width="65%" />
                </div>
                <Skeleton className="h-6 w-11 shrink-0 rounded-full" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

function Chat() {
  return (
    <div className="grid min-h-[28rem] grid-rows-[1fr_auto] gap-4">
      <div className="grid content-end gap-6">
        <SkeletonMessage from="user" lines={1} />
        <SkeletonMessage from="agent" lines={4} />
        <SkeletonMessage from="user" lines={2} />
        <SkeletonMessage from="agent" lines={2} />
      </div>
      <div className="grid gap-3 rounded-2xl border border-border bg-card p-3">
        <Skeleton className="h-4 w-1/2 rounded-full" />
        <div className="flex justify-between">
          <SkeletonButton size="icon" className="size-8" />
          <SkeletonButton size="icon" className="size-8" />
        </div>
      </div>
    </div>
  );
}

function Article() {
  return (
    <div className="mx-auto grid w-full max-w-prose gap-8">
      <SkeletonArticle paragraphs={3} />
      <SkeletonImage ratio={16 / 9} />
      <SkeletonText size="body-lg" lines={4} />
    </div>
  );
}

const layouts: Record<PageSkeletonLayout, () => React.JSX.Element> = {
  dashboard: Dashboard,
  list: List,
  detail: Detail,
  article: Article,
  settings: Settings,
  chat: Chat,
};

/**
 * Ready-made loading layouts for whole pages (a Next.js loading.tsx in one
 * line): dashboard, list, detail, article, settings and chat. The region is
 * aria-busy and speaks once if loading is slow.
 */
export function PageSkeleton({ layout, label = "Loading page", className, ...props }: PageSkeletonProps) {
  const Layout = layouts[layout];
  return (
    <SkeletonRegion loading label={label} data-slot="page-skeleton" data-layout={layout} className={cn("grid w-full min-w-0 grid-cols-[minmax(0,1fr)] gap-6", className)} {...props}>
      <Layout />
    </SkeletonRegion>
  );
}
