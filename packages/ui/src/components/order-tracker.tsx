"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatDate } from "../lib/format.ts";
import { PhoneIcon } from "../lib/icons.tsx";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.tsx";
import { initialsOf } from "../lib/initials.ts";
import { Button } from "./button.tsx";
import { useLocale } from "./locale-provider.tsx";
import { useHydrationSafeTimeZone } from "./relative-time.tsx";
import {
  ProcessTracker,
  ProcessTrackerActions,
  ProcessTrackerBar,
  ProcessTrackerCompact,
  ProcessTrackerEta,
  ProcessTrackerException,
  ProcessTrackerHistory,
  ProcessTrackerStages,
  ProcessTrackerStatus,
  parcelStages,
  useProcessTracker,
  type ProcessTrackerProps,
} from "./process-tracker.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs.tsx";

export {
  parcelStages,
  foodStages,
  formatEta,
  type TrackerStage,
  type TrackerEvent,
  type TrackerEta,
  type TrackerException,
  type TrackerExceptionKind,
} from "./process-tracker.tsx";

export interface TrackerCourier {
  name: string;
  avatar?: string;
  /** "Bike", "Van · 4821 KLM". */
  vehicle?: React.ReactNode;
}

/** Last-mile data. Pass what the carrier gives you; never invent precision. */
export interface TrackerLive {
  /** Stops before yours. 0 means you are next. */
  stopsAway?: number;
  /** Stops on the route including yours. */
  totalStops?: number;
  courier?: TrackerCourier;
}

interface OrderContextValue {
  delivery?: TrackerLive;
  orderLabels: OrderTrackerLabels;
}

export interface OrderTrackerLabels {
  stop: (current: number, total: number) => string;
  stopsAway: (n: number) => string;
  youAreNext: string;
  yourStop: string;
  contact: string;
  proof: string;
  receivedBy: string;
  leftAt: string;
  deliveredAt: string;
  parcels: string;
  parcel: (i: number, total: number) => string;
}

export const defaultOrderTrackerLabels: OrderTrackerLabels = {
  stop: (current, total) => `stop ${current} of ${total}`,
  stopsAway: (n) => (n === 1 ? "1 stop away" : `${n} stops away`),
  youAreNext: "You're next",
  yourStop: "Your stop",
  contact: "Contact",
  proof: "Proof of delivery",
  receivedBy: "Received by",
  leftAt: "Left at",
  deliveredAt: "Delivered",
  parcels: "Parcels in this order",
  parcel: (i, total) => `Package ${i} of ${total}`,
};

const OrderContext = React.createContext<OrderContextValue>({ orderLabels: defaultOrderTrackerLabels });

export interface OrderTrackerProps extends Omit<ProcessTrackerProps, "stages" | "slotPrefix"> {
  /** Default: ordered → packed → shipped → out for delivery → delivered. */
  stages?: ProcessTrackerProps["stages"];
  /** Courier and route. With `totalStops`, the headline says "Out for delivery · stop 5 of 6". */
  delivery?: TrackerLive;
  orderLabels?: Partial<OrderTrackerLabels>;
}

/**
 * Where an order is: stages, the live stage, an honest ETA, the courier's
 * stops, exceptions, history and proof of delivery. Compact for order lists,
 * card for account pages, page for the tracking page. Built on ProcessTracker.
 */
export function OrderTracker({ stages = parcelStages, delivery, orderLabels: orderLabelsProp, headline, current, exception, complete, ...props }: OrderTrackerProps) {
  const orderLabels = React.useMemo(() => ({ ...defaultOrderTrackerLabels, ...orderLabelsProp }), [orderLabelsProp]);
  let resolvedHeadline = headline;
  let headlineText = props.headlineText;
  if (resolvedHeadline === undefined && !exception && !complete && delivery?.totalStops && delivery.stopsAway !== undefined) {
    const stage = stages.find((s) => s.id === current);
    if (stage && typeof stage.label === "string") {
      const yours = delivery.totalStops;
      const at = Math.max(1, yours - delivery.stopsAway);
      const text = `${stage.label} · ${orderLabels.stop(at, yours)}`;
      resolvedHeadline = text;
      headlineText ??= text;
    }
  }
  return (
    <OrderContext value={{ delivery, orderLabels }}>
      <ProcessTracker
        slotPrefix="order-tracker"
        stages={stages}
        current={current}
        exception={exception}
        complete={complete}
        headline={resolvedHeadline}
        headlineText={headlineText}
        {...props}
      >
        {props.children ?? <OrderDefaultLayout />}
      </ProcessTracker>
    </OrderContext>
  );
}

function OrderDefaultLayout() {
  const { variant, exception, events, complete } = useProcessTracker();
  const { delivery } = React.useContext(OrderContext);
  if (variant === "compact") return <ProcessTrackerCompact />;
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <ProcessTrackerStatus />
        <ProcessTrackerEta />
      </div>
      {exception ? <ProcessTrackerException /> : null}
      {!complete && delivery?.totalStops !== undefined ? <OrderTrackerStops /> : null}
      <ProcessTrackerStages />
      {variant === "page" && events.length ? <ProcessTrackerHistory /> : null}
    </div>
  );
}

/* Parts shared with ProcessTracker, named for orders. Their data-slot reads "order-tracker-*". */
export const OrderTrackerStatus = ProcessTrackerStatus;
export const OrderTrackerEta = ProcessTrackerEta;
export const OrderTrackerStages = ProcessTrackerStages;
export const OrderTrackerException = ProcessTrackerException;
export const OrderTrackerHistory = ProcessTrackerHistory;
export const OrderTrackerActions = ProcessTrackerActions;
export const OrderTrackerCompact = ProcessTrackerCompact;
export const OrderTrackerBar = ProcessTrackerBar;

/* -------------------------------------------------------------------------------------------------
 * Stops and courier
 * -----------------------------------------------------------------------------------------------*/

/** "2 stops away" with one segment per stop on the route; yours is the last. */
export function OrderTrackerStops({ className, children, ...props }: React.ComponentProps<"div">) {
  const { delivery, orderLabels } = React.useContext(OrderContext);
  if (!delivery?.totalStops || delivery.stopsAway === undefined) return null;
  const total = delivery.totalStops;
  const away = Math.max(0, delivery.stopsAway);
  const passed = Math.max(0, total - away - 1);
  return (
    <div data-slot="order-tracker-stops" className={cn("flex flex-col gap-2", className)} {...props}>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-label tabular-nums">{away === 0 ? orderLabels.youAreNext : orderLabels.stopsAway(away)}</p>
        <p className="text-caption text-muted-foreground">{orderLabels.yourStop}</p>
      </div>
      <div aria-hidden="true" className="flex h-1.5 gap-1">
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={cn(
              "h-full flex-1 rounded-full",
              i < passed ? "bg-foreground" : i === passed && i !== total - 1 ? "bg-foreground/60" : "bg-foreground/15",
              i === total - 1 && "outline-2 outline-offset-1 outline-foreground",
            )}
          />
        ))}
      </div>
      {children}
    </div>
  );
}

export interface OrderTrackerCourierProps extends React.ComponentProps<"div"> {
  /** Called by the default contact button. Pass `action` to replace it. */
  onContact?: () => void;
  /** Replace the contact button with your own (call, chat). */
  action?: React.ReactNode;
}

/** The courier strip: photo, name, vehicle and one way to reach them. */
export function OrderTrackerCourier({ onContact, action, className, ...props }: OrderTrackerCourierProps) {
  const { delivery, orderLabels } = React.useContext(OrderContext);
  const courier = delivery?.courier;
  if (!courier) return null;
  return (
    <div data-slot="order-tracker-courier" className={cn("flex items-center gap-3 rounded-xl bg-raised p-3", className)} {...props}>
      <Avatar size="lg">
        {courier.avatar ? <AvatarImage src={courier.avatar} alt="" /> : null}
        <AvatarFallback>{initialsOf(courier.name)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="truncate text-label">{courier.name}</p>
        {courier.vehicle ? <p className="truncate text-caption text-muted-foreground">{courier.vehicle}</p> : null}
      </div>
      {action ??
        (onContact ? (
          <Button variant="outline" size="sm" onClick={onContact} aria-label={`${orderLabels.contact} ${courier.name}`}>
            <PhoneIcon />
            {orderLabels.contact}
          </Button>
        ) : null)}
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Map slot, proof, parcels
 * -----------------------------------------------------------------------------------------------*/

/**
 * Where a map goes. Kairos ships no map engine: pass a LocationMap, a
 * MapLibre or Google Maps view, or a static image.
 */
export function OrderTrackerMap({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="order-tracker-map"
      className={cn("relative aspect-[16/10] overflow-hidden rounded-2xl border border-border bg-raised", className)}
      {...props}
    />
  );
}

export interface OrderTrackerProofProps extends React.ComponentProps<"figure"> {
  /** A photo of the parcel at the door. */
  photo?: string;
  photoAlt?: string;
  receivedBy?: React.ReactNode;
  /** "Front door", "Concierge", "Locker 14". */
  location?: React.ReactNode;
  at?: Date;
  locale?: string;
}

/** Delivery proof after delivered: photo, who received it, where it was left. */
export function OrderTrackerProof({ photo, photoAlt = "", receivedBy, location, at, locale, className, children, ...props }: OrderTrackerProofProps) {
  const { orderLabels } = React.useContext(OrderContext);
  const loc = useLocale(locale).locale;
  const timeZone = useHydrationSafeTimeZone();
  return (
    <figure data-slot="order-tracker-proof" className={cn("grid gap-4 rounded-2xl border border-border p-4 sm:grid-cols-[10rem_1fr]", className)} {...props}>
      {photo ? <img src={photo} alt={photoAlt} className="aspect-square w-full rounded-lg object-cover sm:w-40" /> : null}
      <figcaption className="flex flex-col gap-2">
        <p className="font-display text-heading-4">{orderLabels.proof}</p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-body-sm">
          {at ? (
            <>
              <dt className="text-muted-foreground">{orderLabels.deliveredAt}</dt>
              <dd className="tabular-nums">
                <time dateTime={at.toISOString()}>{formatDate(at, loc, { weekday: "long", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone })}</time>
              </dd>
            </>
          ) : null}
          {receivedBy ? (
            <>
              <dt className="text-muted-foreground">{orderLabels.receivedBy}</dt>
              <dd>{receivedBy}</dd>
            </>
          ) : null}
          {location ? (
            <>
              <dt className="text-muted-foreground">{orderLabels.leftAt}</dt>
              <dd>{location}</dd>
            </>
          ) : null}
        </dl>
        {children}
      </figcaption>
    </figure>
  );
}

export interface OrderParcel {
  id: string;
  /** Default "Package 1 of 2". */
  label?: React.ReactNode;
  /** Usually an <OrderTracker variant="card" />. */
  content: React.ReactNode;
}

export interface OrderTrackerParcelsProps extends Omit<React.ComponentProps<typeof Tabs>, "children"> {
  parcels: readonly OrderParcel[];
  labels?: Partial<OrderTrackerLabels>;
}

/** An order split into shipments: one tab per package. */
export function OrderTrackerParcels({ parcels, labels: labelsProp, defaultValue, className, ...props }: OrderTrackerParcelsProps) {
  const labels = { ...defaultOrderTrackerLabels, ...labelsProp };
  return (
    <Tabs data-slot="order-tracker-parcels" defaultValue={defaultValue ?? parcels[0]?.id} className={cn("flex flex-col gap-4", className)} {...props}>
      <TabsList aria-label={labels.parcels} className="self-start">
        {parcels.map((p, i) => (
          <TabsTrigger key={p.id} value={p.id}>
            {p.label ?? labels.parcel(i + 1, parcels.length)}
          </TabsTrigger>
        ))}
      </TabsList>
      {parcels.map((p) => (
        <TabsContent key={p.id} value={p.id}>
          {p.content}
        </TabsContent>
      ))}
    </Tabs>
  );
}
