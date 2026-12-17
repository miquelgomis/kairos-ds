"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";

function subscribe(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

/** True while the browser reports a network connection. Always true on the server. */
export function useOnline(): boolean {
  return React.useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
}

const CloudOffIcon = (p: React.ComponentProps<"svg">) => (
  <svg viewBox="0 0 16 16" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M2.5 2.5l11 11M6.2 4.1A4 4 0 0 1 11.9 7a2.75 2.75 0 0 1 1.85 3.9M11 12.5H4.75a3 3 0 0 1-.6-5.95" />
  </svg>
);

const CloudIcon = (p: React.ComponentProps<"svg">) => (
  <svg viewBox="0 0 16 16" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M4.75 12.5a3 3 0 0 1-.4-5.97A4 4 0 0 1 11.9 7a2.75 2.75 0 0 1-.4 5.5z" />
  </svg>
);

export interface OfflineIndicatorLabels {
  offline: string;
  offlineDetail: string;
  online: string;
}

export const defaultOfflineIndicatorLabels: OfflineIndicatorLabels = {
  offline: "You're offline",
  offlineDetail: "Changes will sync when you reconnect.",
  online: "Back online",
};

export interface OfflineIndicatorProps extends React.ComponentProps<"div"> {
  /** Override detection (tests, demos, your own heartbeat). */
  online?: boolean;
  /** Default "You're offline". */
  offlineMessage?: React.ReactNode;
  /** Second line while offline. Default "Changes will sync when you reconnect." */
  offlineDetail?: React.ReactNode;
  /** Default "Back online". */
  onlineMessage?: React.ReactNode;
  /** ms the "back online" note stays. Default 3000. */
  onlineDuration?: number;
  /** "fixed" floats at the bottom of the viewport; "inline" sits in the flow (a header slot). Default "fixed". */
  position?: "fixed" | "inline";
  /** Every string, for translation. The message props still win. Defaults in defaultOfflineIndicatorLabels. */
  labels?: Partial<OfflineIndicatorLabels>;
}

/**
 * A calm note when the connection drops ("You're offline · changes will
 * sync") and a short "Back online" when it returns. Announced politely.
 */
export function OfflineIndicator({
  online: onlineProp,
  offlineMessage: offlineMessageProp,
  offlineDetail: offlineDetailProp,
  onlineMessage: onlineMessageProp,
  onlineDuration = 3000,
  position = "fixed",
  labels: labelsProp,
  className,
  ...props
}: OfflineIndicatorProps) {
  const t = { ...defaultOfflineIndicatorLabels, ...labelsProp };
  const offlineMessage = offlineMessageProp ?? t.offline;
  const offlineDetail = offlineDetailProp ?? t.offlineDetail;
  const onlineMessage = onlineMessageProp ?? t.online;
  const fallbackOffline = t.offline;
  const fallbackOnline = t.online;
  const detected = useOnline();
  const online = onlineProp ?? detected;
  const [state, setState] = React.useState<"online" | "offline" | "restored">(online ? "online" : "offline");
  const [wasOnline, setWasOnline] = React.useState(online);
  if (online !== wasOnline) {
    setWasOnline(online);
    setState(online ? "restored" : "offline");
  }

  // Announce changes, never the state it mounted in.
  const announced = React.useRef(online);
  React.useEffect(() => {
    if (announced.current === online) return;
    announced.current = online;
    if (!online) announce(typeof offlineMessage === "string" ? `${offlineMessage}. ${typeof offlineDetail === "string" ? offlineDetail : ""}` : fallbackOffline);
    else announce(typeof onlineMessage === "string" ? onlineMessage : fallbackOnline);
  }, [online, offlineMessage, offlineDetail, onlineMessage, fallbackOffline, fallbackOnline]);

  React.useEffect(() => {
    if (state !== "restored") return;
    const timer = setTimeout(() => setState("online"), onlineDuration);
    return () => clearTimeout(timer);
  }, [state, onlineDuration]);

  if (state === "online") return null;
  const offline = state === "offline";
  return (
    <div
      data-slot="offline-indicator"
      data-state={state}
      className={cn(position === "fixed" && "pointer-events-none fixed inset-x-0 bottom-0 z-toast flex justify-center p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]", className)}
      {...props}
    >
      <div
        key={state}
        className={cn(
          "pointer-events-auto flex max-w-full items-center gap-2.5 rounded-full border px-4 py-2 text-body-sm shadow-md animate-enter-toast",
          offline ? "border-border bg-popover text-popover-foreground" : "border-transparent bg-success text-success-foreground",
        )}
      >
        {offline ? <CloudOffIcon className="size-4 shrink-0 text-muted-foreground" /> : <CloudIcon className="size-4 shrink-0" />}
        <span className="font-semibold">{offline ? offlineMessage : onlineMessage}</span>
        {offline && offlineDetail ? <span className="text-muted-foreground max-sm:hidden">{offlineDetail}</span> : null}
      </div>
    </div>
  );
}
