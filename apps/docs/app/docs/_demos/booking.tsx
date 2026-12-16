"use client";

import {
  AmenitiesList,
  AmenitiesPicker,
  AvailabilityCalendar,
  Badge,
  BookingCalendarTimeline,
  BookingWidget,
  BookingWidgetBar,
  Button,
  CancellationPolicy,
  CountdownHold,
  FavouritesBoard,
  GuestPicker,
  ListingCard,
  ListingCardBadge,
  ListingCardBody,
  ListingCardFavourite,
  ListingCardMedia,
  ListingCardMeta,
  ListingCardPrice,
  ListingCardRating,
  ListingCardTitle,
  ListingEditorWizard,
  ListingEditorWizardStep,
  LocationMap,
  MapListToggle,
  MapPricePins,
  OrderTracker,
  OrderTrackerActions,
  OrderTrackerCourier,
  OrderTrackerEta,
  OrderTrackerException,
  OrderTrackerHistory,
  OrderTrackerMap,
  OrderTrackerParcels,
  OrderTrackerProof,
  OrderTrackerStages,
  OrderTrackerStatus,
  OrderTrackerStops,
  PricingRulesEditor,
  ProcessTracker,
  ProcessTrackerActions,
  ProcessTrackerEta,
  ProcessTrackerException,
  ProcessTrackerStages,
  ProcessTrackerStatus,
  ReservationCancelDialog,
  ReservationCard,
  ReservationDetail,
  ReservationDetailActions,
  ReservationDetailAddress,
  ReservationDetailHeader,
  ReservationDetailHost,
  ReservationDetailInstructions,
  ReservationDetailItinerary,
  ReservationDetailReceipt,
  ReservationDetailSection,
  SaveToListDialog,
  SearchBarBooking,
  SegmentedControl,
  SegmentedControlItem,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  emptyGuests,
  foodStages,
  nightsBetween,
  parcelStages,
  repairStages,
  returnStages,
  reviewStages,
  type Amenity,
  type AvailabilityDay,
  type BookingSearchValue,
  type DateRange,
  type DestinationOption,
  type GuestCounts,
  type LatLng,
  type MapPriceItem,
  type PricingRules,
  type TimelineReservation,
  type TrackerEvent,
  type Wishlist,
} from "@kairos-ds/ui";
import {
  PhotoManager,
  type ManagedPhoto,
  type PhotoGroup,
} from "@kairos-ds/ui/dnd";
import {
  AirVent,
  Award,
  Baby,
  Bath,
  Bike,
  Building2,
  Car,
  Coffee,
  CookingPot,
  DoorOpen,
  Flame,
  Key,
  Laptop,
  Map as MapIcon,
  MapPin,
  MessageSquare,
  Mountain,
  Package,
  Palmtree,
  Refrigerator,
  ShieldAlert,
  ShoppingBasket,
  Snowflake,
  Sparkles,
  Train,
  Trees,
  Tv,
  Users,
  Utensils,
  WashingMachine,
  Waves,
  Wifi,
  Dog,
} from "lucide-react";
import { useEffect, useMemo, useState, type ComponentType } from "react";
import { photo } from "./media";

/* -------------------------------------------------------------------------------------------------
 * Shared demo data
 * -----------------------------------------------------------------------------------------------*/

const lucide = { strokeWidth: 1.75 } as const;
const eur = { currency: "EUR" } as const;

/** Rounded to the hour, so server and client agree on the demo clock. */
function hourNow() {
  const d = new Date();
  d.setMinutes(0, 0, 0);
  return d;
}
const at = (base: Date, hours: number) => new Date(base.valueOf() + hours * 3_600_000);
const day = (y: number, m: number, d: number) => new Date(y, m, d);

/** First day of next month: calendar demos always show bookable dates. */
function nextMonth() {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth() + 1, 1);
}

/** Deterministic availability: weekend prices, a booked week, Friday min stays, a few cheap days. */
function makeAvailability(origin: Date) {
  const booked = new Set<string>();
  const key = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  for (let i = 9; i < 14; i++) booked.add(key(new Date(origin.getFullYear(), origin.getMonth(), i)));
  for (let i = 3; i < 5; i++) booked.add(key(new Date(origin.getFullYear(), origin.getMonth() + 1, i)));
  return (d: Date): AvailabilityDay => {
    const dow = d.getDay();
    const k = key(d);
    const weekend = dow === 5 || dow === 6;
    const cheap = d.getDate() % 11 === 0;
    return {
      price: cheap ? 98 : weekend ? 164 : 132,
      rare: cheap,
      minNights: dow === 5 ? 2 : undefined,
      status: booked.has(k) ? (d.getDate() === 9 || d.getDate() === 3 ? "booked" : "booked") : undefined,
      checkOutOnly: d.getDate() === 20,
      booking: booked.has(k) ? { id: "b1", guest: d.getMonth() === origin.getMonth() ? "Lena O." : "Kofi M.", start: d.getDate() === 9 || d.getDate() === 3 } : undefined,
    };
  };
}

const amenities: Amenity[] = [
  { id: "wifi", label: "Fast wifi", description: "340 Mbps", icon: <Wifi {...lucide} />, group: "Internet and office" },
  { id: "desk", label: "Dedicated workspace", icon: <Laptop {...lucide} />, group: "Internet and office" },
  { id: "kitchen", label: "Kitchen", icon: <CookingPot {...lucide} />, group: "Kitchen and dining", description: "Space where guests can cook their own meals" },
  { id: "fridge", label: "Refrigerator", icon: <Refrigerator {...lucide} />, group: "Kitchen and dining" },
  { id: "coffee", label: "Coffee maker", icon: <Coffee {...lucide} />, group: "Kitchen and dining" },
  { id: "washer", label: "Washer", icon: <WashingMachine {...lucide} />, group: "Bathroom and laundry" },
  { id: "bath", label: "Bathtub", icon: <Bath {...lucide} />, group: "Bathroom and laundry" },
  { id: "parking", label: "Free parking on premises", icon: <Car {...lucide} />, group: "Parking and facilities" },
  { id: "pool", label: "Shared pool", icon: <Waves {...lucide} />, group: "Parking and facilities" },
  { id: "ac", label: "Air conditioning", icon: <AirVent {...lucide} />, group: "Heating and cooling" },
  { id: "heating", label: "Heating", icon: <Snowflake {...lucide} />, group: "Heating and cooling" },
  { id: "tv", label: "TV", icon: <Tv {...lucide} />, group: "Entertainment" },
  { id: "pets", label: "Pets allowed", icon: <Dog {...lucide} />, group: "Family" },
  { id: "crib", label: "Crib", icon: <Baby {...lucide} />, group: "Family" },
  { id: "smoke", label: "Smoke alarm", icon: <Flame {...lucide} />, group: "Safety" },
  { id: "co", label: "Carbon monoxide alarm", icon: <ShieldAlert {...lucide} />, group: "Safety", available: false },
];

type Stay = { id: string; title: string; place: string; meta: string; price: number; compareAt?: number; rating?: number; count?: number; badge?: string; position: LatLng; favourite?: boolean };

const stays: Stay[] = [
  { id: "casa-azul", title: "Casa Azul", place: "Sóller, Mallorca", meta: "Sea view · 2 bedrooms", price: 132, rating: 4.92, count: 128, badge: "Guest favourite", position: { lat: 39.766, lng: 2.715 }, favourite: true },
  { id: "finca-olivo", title: "Finca del Olivo", place: "Fornalutx, Mallorca", meta: "Olive grove · pool", price: 210, compareAt: 245, rating: 4.86, count: 64, position: { lat: 39.782, lng: 2.74 } },
  { id: "estudio-port", title: "Estudio del Port", place: "Port de Sóller", meta: "Steps from the beach", price: 96, rating: 4.71, count: 212, position: { lat: 39.795, lng: 2.693 } },
  { id: "can-roig", title: "Can Roig", place: "Biniaraix, Mallorca", meta: "Stone house · garden", price: 178, position: { lat: 39.771, lng: 2.73 }, badge: "New" },
  { id: "sa-tanca", title: "Sa Tanca", place: "Deià, Mallorca", meta: "Cliffside · 3 bedrooms", price: 320, rating: 4.97, count: 41, badge: "Guest favourite", position: { lat: 39.748, lng: 2.648 } },
  { id: "cal-pages", title: "Cal Pagès", place: "Sóller, Mallorca", meta: "Town centre · balcony", price: 118, rating: 4.8, count: 97, position: { lat: 39.767, lng: 2.719 } },
];

function StayCard({ stay, nights, onHover, active }: { stay: Stay; nights?: number; onHover?: (id: string | null) => void; active?: boolean }) {
  const [saved, setSaved] = useState(!!stay.favourite);
  return (
    <ListingCard onPointerEnter={() => onHover?.(stay.id)} onPointerLeave={() => onHover?.(null)} data-active={active || undefined}>
      <ListingCardMedia
        name={stay.title}
        href={`#${stay.id}`}
        images={[0, 1, 2, 3, 4, 5].map((i) => ({ src: photo(`${stay.id}-${i}`, 600, 570), alt: i === 0 ? `${stay.title}, main photo` : `${stay.title}, photo ${i + 1}` }))}
      >
        {stay.badge ? (
          <ListingCardBadge>
            {stay.badge === "Guest favourite" ? <Award {...lucide} /> : <Sparkles {...lucide} />}
            {stay.badge}
          </ListingCardBadge>
        ) : null}
        <ListingCardFavourite productName={stay.title} pressed={saved} onPressedChange={setSaved} />
      </ListingCardMedia>
      <ListingCardBody>
        <ListingCardTitle href={`#${stay.id}`}>{stay.place}</ListingCardTitle>
        <ListingCardRating value={stay.rating} count={stay.count} />
        <ListingCardMeta>{stay.meta}</ListingCardMeta>
        <ListingCardPrice amount={stay.price} compareAt={stay.compareAt} total={nights ? stay.price * nights + 60 : undefined} nights={nights} {...eur} />
      </ListingCardBody>
    </ListingCard>
  );
}

/* -------------------------------------------------------------------------------------------------
 * order-tracker
 * -----------------------------------------------------------------------------------------------*/

function parcelEvents(now: Date): TrackerEvent[] {
  return [
    { at: at(now, -50), text: "Order placed", source: "store" },
    { at: at(now, -44), text: "Packed and labelled", location: "Madrid warehouse", source: "store" },
    { at: at(now, -40), text: "Handed to the carrier", location: "Madrid hub", source: "carrier" },
    { at: at(now, -26), text: "Arrived at the sorting centre", location: "Barcelona", source: "carrier" },
    { at: at(now, -8), text: "Arrived at the delivery station", location: "Palma", source: "carrier" },
    { at: at(now, -3), text: "Out for delivery with Marta", location: "Palma", source: "carrier" },
    { at: at(now, -1), text: "Delivered to 4 addresses before yours", location: "Sóller", source: "carrier" },
  ];
}

function useParcel() {
  const [now] = useState(hourNow);
  const stages = useMemo(
    () => [
      { ...parcelStages[0]!, at: at(now, -50) },
      { ...parcelStages[1]!, at: at(now, -44) },
      { ...parcelStages[2]!, at: at(now, -40) },
      { ...parcelStages[3]!, at: at(now, -3) },
      { ...parcelStages[4]!, at: at(now, 1) },
    ],
    [now],
  );
  return { now, stages, events: useMemo(() => parcelEvents(now), [now]) };
}

function OrderTrackerDemo() {
  const { now, stages, events } = useParcel();
  const [scenario, setScenario] = useState("live");
  const [stopsAway, setStopsAway] = useState(1);
  const [variant, setVariant] = useState<"compact" | "card" | "page">("card");
  return (
    <div className="flex w-full max-w-3xl flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <SegmentedControl aria-label="Scenario" value={scenario} onValueChange={setScenario} size="sm">
          <SegmentedControlItem value="live">Out for delivery</SegmentedControlItem>
          <SegmentedControlItem value="failed">Failed attempt</SegmentedControlItem>
          <SegmentedControlItem value="delivered">Delivered</SegmentedControlItem>
        </SegmentedControl>
        <SegmentedControl aria-label="Variant" value={variant} onValueChange={(v) => setVariant(v as typeof variant)} size="sm">
          <SegmentedControlItem value="compact">Compact</SegmentedControlItem>
          <SegmentedControlItem value="card">Card</SegmentedControlItem>
          <SegmentedControlItem value="page">Page</SegmentedControlItem>
        </SegmentedControl>
        {scenario === "live" ? (
          <Button size="sm" variant="outline" onClick={() => setStopsAway((s) => (s <= 0 ? 3 : s - 1))}>
            Courier finishes a stop
          </Button>
        ) : null}
      </div>
      {scenario === "live" ? (
        <OrderTracker
          key="live"
          live
          variant={variant}
          stages={stages}
          current="out_for_delivery"
          eta={{ from: at(now, 1), to: at(now, 3), confidence: "confirmed", updatedAt: at(now, -0.1) }}
          delivery={{ stopsAway, totalStops: 6, courier: { name: "Marta Ruiz", avatar: photo("marta", 80, 80), vehicle: "Electric van · 4821 KLM" } }}
          events={events}
          className={variant === "compact" ? "max-w-md" : undefined}
        >
          {variant === "card" ? (
            <div className="flex flex-col gap-5">
              <div className="flex flex-col gap-1.5">
                <OrderTrackerStatus />
                <OrderTrackerEta />
              </div>
              <OrderTrackerStops />
              <OrderTrackerStages />
              <OrderTrackerCourier onContact={() => undefined} />
            </div>
          ) : undefined}
        </OrderTracker>
      ) : scenario === "failed" ? (
        <OrderTracker
          key="failed"
          variant={variant}
          stages={stages}
          current="out_for_delivery"
          eta={{ from: at(now, 24), confidence: "estimated", updatedAt: at(now, -1) }}
          exception={{
            kind: "failed_attempt",
            message: "The courier couldn't get into the building. Next attempt tomorrow between 10:00 and 14:00.",
            at: at(now, -1),
            action: { label: "Choose a new date", onSelect: () => undefined },
          }}
          events={events}
          className={variant === "compact" ? "max-w-md" : undefined}
        />
      ) : (
        <OrderTracker key="delivered" variant={variant} stages={stages.map((s, i) => (i === 4 ? { ...s, at: at(now, -1) } : s))} complete headline="Delivered today at the concierge" events={events} className={variant === "compact" ? "max-w-md" : undefined}>
          {variant === "compact" ? undefined : (
            <div className="flex flex-col gap-5">
              <OrderTrackerStatus />
              <OrderTrackerStages />
              <OrderTrackerProof photo={photo("parcel-door", 320, 320)} photoAlt="The parcel on the concierge desk" receivedBy="Concierge, Joan" location="Reception desk" at={at(now, -1)} />
              <OrderTrackerActions>
                <Button variant="outline" size="sm">
                  <Package {...lucide} />
                  Start a return
                </Button>
                <Button variant="ghost" size="sm">
                  Report a problem
                </Button>
              </OrderTrackerActions>
            </div>
          )}
        </OrderTracker>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * process-tracker
 * -----------------------------------------------------------------------------------------------*/

function ProcessTrackerDemo() {
  const [now] = useState(hourNow);
  // The food ETA counts from the real clock, read after mount.
  const [clock, setClock] = useState(() => now.valueOf());
  useEffect(() => setClock(Date.now()), []);
  const [minutes, setMinutes] = useState(12);
  return (
    <div className="grid w-full max-w-4xl gap-4 lg:grid-cols-2">
      <ProcessTracker
        live
        stages={foodStages.map((s) => ({ ...s, icon: s.id === "on_the_way" ? <Bike {...lucide} /> : undefined }))}
        current="on_the_way"
        headline="Your rider is on the way"
        eta={{ from: new Date(clock + minutes * 60_000), countdown: true, confidence: "estimated" }}
      >
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <ProcessTrackerStatus as="h3" />
            <ProcessTrackerEta label="Arriving in" />
          </div>
          <ProcessTrackerStages />
          <ProcessTrackerActions>
            <Button size="sm" variant="outline" onClick={() => setMinutes((m) => Math.max(-2, m - 5))}>
              Skip 5 minutes
            </Button>
          </ProcessTrackerActions>
        </div>
      </ProcessTracker>
      <ProcessTracker
        stages={reviewStages.map((s) => (s.id === "submitted" ? { ...s, at: at(now, -30) } : s.id === "decision" ? { ...s, at: at(now, 48) } : s))}
        current="in_review"
        headline="Identity check: one more document"
        exception={{ kind: "action_needed", message: "The photo of your ID is blurry. Upload a sharper one to keep your place in the queue.", action: { label: "Upload a new photo", onSelect: () => undefined } }}
      >
        <div className="flex flex-col gap-4">
          <ProcessTrackerStatus as="h3" />
          <ProcessTrackerException />
          <ProcessTrackerStages />
        </div>
      </ProcessTracker>
      <ProcessTracker
        stages={repairStages.map((s, i) => (i < 2 ? { ...s, at: at(now, -72 + i * 20) } : i === 4 ? { ...s, at: at(now, 96) } : s))}
        current="waiting_part"
        headline="Waiting for a replacement screen"
        eta={{ from: at(now, 96), confidence: "estimated" }}
        exception={{ kind: "delayed", message: "The supplier ships on Monday. We'll start the repair the day it arrives." }}
      />
      <ProcessTracker
        stages={returnStages.map((s, i) => (i < 4 ? { ...s, at: at(now, -120 + i * 24) } : { ...s, at: at(now, -2), detail: "€64.00 back to Visa •••• 4242" }))}
        complete
        headline="Refunded €64.00"
      />
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * search-bar-booking + guest-picker
 * -----------------------------------------------------------------------------------------------*/

const destinations: DestinationOption[] = [
  { id: "soller", label: "Sóller, Mallorca", description: "12–17 May · 2 guests", icon: <MapPin {...lucide} />, group: "recent" },
  { id: "nearby", label: "Nearby", description: "Find what's around you", icon: <MapIcon {...lucide} /> },
  { id: "lisbon", label: "Lisbon, Portugal", description: "For sights like Belém Tower", icon: <Building2 {...lucide} /> },
  { id: "dolomites", label: "Dolomites, Italy", description: "Popular for hiking", icon: <Mountain {...lucide} /> },
  { id: "canaries", label: "Tenerife, Canary Islands", description: "Warm all winter", icon: <Palmtree {...lucide} /> },
  { id: "black-forest", label: "Black Forest, Germany", description: "Cabins and lakes", icon: <Trees {...lucide} /> },
];

function SearchBarBookingDemo() {
  const [value, setValue] = useState<BookingSearchValue>({ guests: emptyGuests });
  const [collapsed, setCollapsed] = useState(false);
  const [last, setLast] = useState<string | null>(null);
  return (
    <div className="flex w-full max-w-4xl flex-col gap-5">
      <label className="flex items-center gap-2 self-start text-body-sm">
        <Switch checked={collapsed} onCheckedChange={setCollapsed} />
        Collapsed (after scrolling)
      </label>
      <SearchBarBooking
        value={value}
        onValueChange={setValue}
        destinations={destinations}
        collapsed={collapsed}
        onCollapsedChange={setCollapsed}
        guestPickerProps={{ maxGuests: 8, icons: { adults: <Users {...lucide} />, pets: <Dog {...lucide} /> } }}
        onSearch={(v) => setLast(`${v.destination ?? "Anywhere"} · ${v.guests.adults + v.guests.children} guests`)}
      />
      {last ? <p className="text-body-sm text-muted-foreground">Searched: {last}</p> : null}
    </div>
  );
}

function GuestPickerDemo() {
  const [guests, setGuests] = useState<GuestCounts>({ adults: 2, children: 1, infants: 0, pets: 0 });
  const [ages, setAges] = useState<(number | undefined)[]>([7]);
  return (
    <div className="grid w-full max-w-3xl gap-4 md:grid-cols-2">
      <div className="rounded-2xl border border-border bg-card p-5">
        <GuestPicker
          value={guests}
          onValueChange={setGuests}
          maxGuests={6}
          maxPets={2}
          childAges={ages}
          onChildAgesChange={setAges}
          icons={{ adults: <Users {...lucide} />, children: <Users {...lucide} />, infants: <Baby {...lucide} />, pets: <Dog {...lucide} /> }}
        />
      </div>
      <div className="rounded-2xl border border-border bg-card p-5">
        <p className="mb-4 text-caption font-semibold text-muted-foreground">Listing that doesn’t allow pets</p>
        <GuestPicker categories={["adults", "children", "pets"]} maxGuests={10} maxPets={0} />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * availability-calendar
 * -----------------------------------------------------------------------------------------------*/

function AvailabilityCalendarDemo() {
  const origin = useMemo(nextMonth, []);
  const [overrides, setOverrides] = useState<Record<string, Partial<AvailabilityDay>>>({});
  const base = useMemo(() => makeAvailability(origin), [origin]);
  const getDay = useMemo(() => (d: Date) => ({ ...base(d), ...overrides[d.toDateString()] }), [base, overrides]);
  const [range, setRange] = useState<DateRange | undefined>();
  const [nights, setNights] = useState<Date[]>([]);
  return (
    <Tabs defaultValue="guest" className="w-full max-w-3xl">
      <TabsList>
        <TabsTrigger value="guest" startIcon={<Users {...lucide} />}>
          Guest
        </TabsTrigger>
        <TabsTrigger value="host" startIcon={<Key {...lucide} />}>
          Host
        </TabsTrigger>
      </TabsList>
      <TabsContent value="guest" className="pt-4">
        <AvailabilityCalendar getDay={getDay} value={range} onValueChange={setRange} defaultMonth={origin} currency="EUR" className="rounded-2xl border border-border bg-card p-2" />
      </TabsContent>
      <TabsContent value="host" className="pt-4">
        <AvailabilityCalendar
          mode="host"
          getDay={getDay}
          selectedNights={nights}
          onSelectedNightsChange={setNights}
          defaultMonth={origin}
          currency="EUR"
          className="rounded-2xl border border-border bg-card p-2"
          onHostAction={(dates, action) => {
            setOverrides((o) => {
              const next = { ...o };
              for (const d of dates) {
                next[d.toDateString()] = action.type === "block" ? { status: "blocked" } : action.type === "open" ? { status: "available" } : { ...next[d.toDateString()], price: action.price };
              }
              return next;
            });
            setNights([]);
          }}
        />
      </TabsContent>
    </Tabs>
  );
}

/* -------------------------------------------------------------------------------------------------
 * booking-calendar-timeline
 * -----------------------------------------------------------------------------------------------*/

function BookingCalendarTimelineDemo() {
  const [today] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  });
  const start = useMemo(() => new Date(today.getFullYear(), today.getMonth(), today.getDate() - 2), [today]);
  const d = (n: number) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + n);
  const [reservations, setReservations] = useState<TimelineReservation[]>(() => [
    { id: "r1", listingId: "casa-azul", guest: "Lena Ortiz", checkIn: d(0), checkOut: d(4), status: "checked_in" },
    { id: "r2", listingId: "casa-azul", guest: "Jonas Berg", checkIn: d(6), checkOut: d(10) },
    { id: "r3", listingId: "finca-olivo", guest: "Aiko Sato", checkIn: d(2), checkOut: d(9) },
    { id: "r4", listingId: "estudio-port", guest: "Priya Nair", checkIn: d(3), checkOut: d(5), status: "pending" },
    { id: "r5", listingId: "estudio-port", guest: "Owner stay", checkIn: d(8), checkOut: d(12), status: "blocked" },
    { id: "r6", listingId: "can-roig", guest: "Kofi Mensah", checkIn: d(1), checkOut: d(3) },
    { id: "r7", listingId: "can-roig", guest: "Marta Ruiz", checkIn: d(5), checkOut: d(13) },
  ]);
  return (
    <BookingCalendarTimeline
      className="w-full max-w-5xl"
      start={start}
      today={today}
      listings={stays.slice(0, 4).map((s) => ({ id: s.id, title: s.title, subtitle: s.place, image: photo(`${s.id}-0`, 80, 80) }))}
      reservations={reservations}
      getPrice={(id, date) => (date.getDay() === 5 || date.getDay() === 6 ? 164 : 132) + (id === "finca-olivo" ? 80 : 0)}
      currency="EUR"
      editable
      onReservationChange={(id, next) => setReservations((rs) => rs.map((r) => (r.id === id ? { ...r, ...next } : r)))}
    />
  );
}

/* -------------------------------------------------------------------------------------------------
 * booking-widget
 * -----------------------------------------------------------------------------------------------*/

function useStayBooking() {
  const origin = useMemo(nextMonth, []);
  const getDay = useMemo(() => makeAvailability(origin), [origin]);
  const [dates, setDates] = useState<DateRange | undefined>(() => ({ from: day(origin.getFullYear(), origin.getMonth(), 15), to: day(origin.getFullYear(), origin.getMonth(), 20) }));
  const [guests, setGuests] = useState<GuestCounts>({ ...emptyGuests, adults: 2 });
  const nights = dates?.from && dates.to ? nightsBetween(dates.from, dates.to) : 0;
  const subtotal = useMemo(() => {
    if (!dates?.from || !nights) return 0;
    let sum = 0;
    for (let i = 0; i < nights; i++) sum += getDay(new Date(dates.from.getFullYear(), dates.from.getMonth(), dates.from.getDate() + i)).price ?? 132;
    return sum;
  }, [dates, nights, getDay]);
  const fees = [
    ...(nights >= 5 ? [{ id: "weekly", label: "Length-of-stay discount", amount: Math.round(subtotal * 0.08), kind: "discount" as const }] : []),
    { id: "cleaning", label: "Cleaning fee", amount: 60 },
    { id: "service", label: "Service fee", amount: Math.round(subtotal * 0.14), info: "Covers support and payment protection." },
    { id: "tax", label: "Tourist tax", amount: 4 * nights * (guests.adults || 1), kind: "tax" as const },
  ];
  return { origin, getDay, dates, setDates, guests, setGuests, nights, subtotal, fees };
}

function BookingWidgetDemo() {
  const s = useStayBooking();
  const [pending, setPending] = useState(false);
  const total = s.subtotal + s.fees.reduce((a, f) => a + (f.kind === "discount" ? -f.amount : f.amount), 0);
  return (
    <div className="grid w-full max-w-3xl gap-6 md:grid-cols-[minmax(0,24rem)_1fr]">
      <BookingWidget
        sticky={false}
        nightlyPrice={132}
        compareAtPrice={150}
        staySubtotal={s.subtotal}
        currency="EUR"
        rating={{ value: 4.92, count: 128 }}
        dates={s.dates}
        onDatesChange={s.setDates}
        getDay={s.getDay}
        minNights={2}
        guests={s.guests}
        onGuestsChange={s.setGuests}
        guestPickerProps={{ maxGuests: 4, maxPets: 1 }}
        fees={s.fees}
        pending={pending}
        onReserve={() => {
          setPending(true);
          setTimeout(() => setPending(false), 1200);
        }}
      />
      <div className="flex flex-col gap-2">
        <p className="text-caption font-semibold text-muted-foreground">Phone bottom bar</p>
        <div className="overflow-hidden rounded-2xl border border-border">
          <BookingWidgetBar position="static" nightlyPrice={132} total={total} nights={s.nights} currency="EUR" datesText="15–20 · 2 guests" onDatesClick={() => undefined} />
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * listing-card, amenities, editor, photos, pricing
 * -----------------------------------------------------------------------------------------------*/

function ListingCardDemo() {
  return (
    <div className="grid w-full max-w-4xl grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
      {stays.slice(0, 3).map((s) => (
        <StayCard key={s.id} stay={s} nights={5} />
      ))}
    </div>
  );
}

function AmenitiesListDemo() {
  const [picked, setPicked] = useState<string[]>(["wifi", "kitchen", "washer", "pets"]);
  return (
    <Tabs defaultValue="list" className="w-full max-w-3xl">
      <TabsList>
        <TabsTrigger value="list">Listing page</TabsTrigger>
        <TabsTrigger value="picker">Host editor</TabsTrigger>
      </TabsList>
      <TabsContent value="list" className="pt-5">
        <AmenitiesList amenities={amenities} limit={8} />
      </TabsContent>
      <TabsContent value="picker" className="pt-5">
        <AmenitiesPicker amenities={amenities.filter((a) => a.available !== false)} value={picked} onValueChange={setPicked} searchable />
      </TabsContent>
    </Tabs>
  );
}

const wizardSteps = [
  { id: "type", title: "Which of these best describes your place?", phase: "About your place" },
  { id: "basics", title: "Share some basics about your place", phase: "About your place" },
  { id: "amenities", title: "Tell guests what your place has to offer", phase: "Make it stand out" },
  { id: "photos", title: "Add some photos of your house", phase: "Make it stand out" },
  { id: "price", title: "Now, set your price", phase: "Finish up and publish" },
];

function ListingEditorWizardDemo() {
  const [step, setStep] = useState("type");
  const [kind, setKind] = useState<string | null>(null);
  const [guests, setGuests] = useState<GuestCounts>({ ...emptyGuests, adults: 4 });
  const [picked, setPicked] = useState<string[]>(["wifi"]);
  const [rules, setRules] = useState<PricingRules>({ basePrice: 132, cleaningFee: 60, weeklyDiscount: 0.08 });
  const [saved, setSaved] = useState(false);
  const steps = wizardSteps.map((s) => (s.id === "type" ? { ...s, validate: () => (kind ? null : "Pick a type of place to continue.") } : s));
  const types = [
    { id: "house", label: "House", icon: <Building2 {...lucide} /> },
    { id: "flat", label: "Flat", icon: <DoorOpen {...lucide} /> },
    { id: "cabin", label: "Cabin", icon: <Trees {...lucide} /> },
    { id: "farm", label: "Farm", icon: <ShoppingBasket {...lucide} /> },
  ];
  return (
    <ListingEditorWizard
      layout="contained"
      className="h-[40rem] w-full max-w-4xl overflow-hidden rounded-2xl border border-border"
      steps={steps}
      step={step}
      onStepChange={setStep}
      brand={<span className="font-display text-heading-4">Stays</span>}
      headerActions={saved ? <Badge variant="success">Draft saved</Badge> : null}
      onSaveExit={() => new Promise<void>((r) => setTimeout(() => (setSaved(true), r()), 700))}
      onFinish={() => new Promise<void>((r) => setTimeout(r, 900))}
    >
      <ListingEditorWizardStep id="type">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" role="radiogroup" aria-label="Type of place">
          {types.map((t) => (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={kind === t.id}
              onClick={() => setKind(t.id)}
              className={
                "pressable focus-ring flex h-28 flex-col justify-between rounded-xl border p-4 text-start text-label transition-colors motion-hover [&_svg]:size-7 " +
                (kind === t.id ? "border-2 border-foreground bg-raised" : "border-input hover:border-foreground")
              }
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>
      </ListingEditorWizardStep>
      <ListingEditorWizardStep id="basics" description="You'll add more details later, like bed types.">
        <GuestPicker value={guests} onValueChange={setGuests} categories={["adults", "children"]} labels={{ title: { adults: "Guests", children: "Children", infants: "Infants", pets: "Pets" } }} />
      </ListingEditorWizardStep>
      <ListingEditorWizardStep id="amenities" description="You can add more amenities after you publish.">
        <AmenitiesPicker amenities={amenities.filter((a) => a.available !== false).slice(0, 9)} value={picked} onValueChange={setPicked} searchable={false} />
      </ListingEditorWizardStep>
      <ListingEditorWizardStep id="photos" description="You'll need 5 photos to get started. You can add more or make changes later.">
        <PhotoManagerDemoInner compact />
      </ListingEditorWizardStep>
      <ListingEditorWizardStep id="price" description="You can change it anytime.">
        <PricingRulesEditor value={rules} onValueChange={setRules} currency="EUR" />
      </ListingEditorWizardStep>
    </ListingEditorWizard>
  );
}

const initialGroups: PhotoGroup[] = [
  {
    id: "living",
    title: "Living room",
    photos: [
      { id: "lv1", src: photo("living-1", 640, 480), caption: "Sofa by the sea-view window", width: 3200 },
      { id: "lv2", src: photo("living-2", 640, 480), width: 2400 },
      { id: "lv3", src: photo("living-3", 640, 480), width: 800, caption: "Reading corner" },
    ],
  },
  {
    id: "bedroom",
    title: "Bedroom 1",
    photos: [
      { id: "bd1", src: photo("bed-1", 640, 480), caption: "Double bed", width: 3000 },
      { id: "bd2", src: photo("bed-2", 640, 480), width: 3000, progress: 0.45 },
    ],
  },
  { id: "kitchen", title: "Kitchen", photos: [{ id: "kt1", src: photo("kitchen-1", 640, 480), width: 2800 }] },
];

function PhotoManagerDemoInner({ compact }: { compact?: boolean }) {
  const [groups, setGroups] = useState<PhotoGroup[]>(compact ? initialGroups.slice(0, 2) : initialGroups);
  const [cover, setCover] = useState<string | undefined>();
  // Fake an upload: progress climbs, then the photo is ready.
  useEffect(() => {
    const uploading = groups.flatMap((g) => g.photos).filter((p) => p.progress !== undefined && p.progress < 1);
    if (!uploading.length) return;
    const t = setTimeout(
      () =>
        setGroups((gs) =>
          gs.map((g) => ({ ...g, photos: g.photos.map((p): ManagedPhoto => (p.progress !== undefined && p.progress < 1 ? { ...p, progress: Math.min(1, p.progress + 0.2) } : p)) })),
        ),
      600,
    );
    return () => clearTimeout(t);
  }, [groups]);
  return (
    <PhotoManager
      groups={groups}
      onGroupsChange={setGroups}
      coverId={cover}
      onCoverChange={setCover}
      onUpload={(files, groupId) =>
        setGroups((gs) =>
          gs.map((g) =>
            g.id === groupId
              ? { ...g, photos: [...g.photos, ...files.map((f, i) => ({ id: `${f.name}-${Date.now()}-${i}`, src: URL.createObjectURL(f), progress: 0.05, width: 2000 }))] }
              : g,
          ),
        )
      }
    />
  );
}

function PhotoManagerDemo() {
  return (
    <div className="w-full max-w-4xl">
      <PhotoManagerDemoInner />
    </div>
  );
}

function PricingRulesEditorDemo() {
  const [rules, setRules] = useState<PricingRules>({ basePrice: 132, weekendPrice: 164, weeklyDiscount: 0.08, monthlyDiscount: 0.2, cleaningFee: 60, extraGuestFee: 15, extraGuestAfter: 4, lastMinute: { days: 7, discount: 0.1 } });
  return (
    <div className="w-full max-w-5xl">
      <PricingRulesEditor value={rules} onValueChange={setRules} currency="EUR" />
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * reservations, cancellation, maps, favourites, hold
 * -----------------------------------------------------------------------------------------------*/

function ReservationCardDemo() {
  const origin = useMemo(nextMonth, []);
  const [now] = useState(hourNow);
  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      <ReservationCard
        href="#trip"
        title="Casa Azul"
        location="Sóller, Mallorca"
        image={photo("casa-azul-0", 400, 400)}
        checkIn={day(origin.getFullYear(), origin.getMonth(), 15)}
        checkOut={day(origin.getFullYear(), origin.getMonth(), 20)}
        guests="2 guests · 1 pet"
        status="upcoming"
        code="HMX4RT2Q9P"
        host={{ name: "Marta Ruiz", avatar: photo("marta", 80, 80) }}
        amount={812}
        currency="EUR"
        actions={
          <>
            <Button size="sm" variant="outline">
              <MessageSquare {...lucide} />
              Message host
            </Button>
            <Button size="sm" variant="ghost">
              <MapPin {...lucide} />
              Get directions
            </Button>
          </>
        }
      />
      <ReservationCard
        perspective="host"
        title="Finca del Olivo"
        location="Request for 7 nights"
        image={photo("finca-olivo-0", 400, 400)}
        checkIn={day(origin.getFullYear(), origin.getMonth(), 3)}
        checkOut={day(origin.getFullYear(), origin.getMonth(), 10)}
        guests="4 guests"
        status="request"
        guest={{ name: "Aiko Sato", avatar: photo("aiko", 80, 80) }}
        amount={1386}
        currency="EUR"
        actions={
          <>
            <Button size="sm">Accept</Button>
            <Button size="sm" variant="outline">
              Decline
            </Button>
          </>
        }
      />
      <ReservationCard
        title="Kitchen order #4417"
        location="Ceramic bowls, set of 4"
        image={photo("bowls", 400, 400)}
        checkIn={at(now, -48)}
        checkOut={at(now, 2)}
        status="in_progress"
        code="#4417"
        tracker={
          <OrderTracker variant="compact" current="out_for_delivery" eta={{ from: at(now, 1), to: at(now, 3), confidence: "confirmed" }} delivery={{ stopsAway: 1, totalStops: 6 }} />
        }
        labels={{ status: { in_progress: "On its way" } as never }}
      />
    </div>
  );
}

function ReservationDetailDemo() {
  const origin = useMemo(nextMonth, []);
  // Instants in UTC: built from the visitor's local time they would differ between the server and the browser.
  const checkIn = new Date(Date.UTC(origin.getFullYear(), origin.getMonth(), 15, 15));
  const checkOut = new Date(Date.UTC(origin.getFullYear(), origin.getMonth(), 20, 11));
  return (
    <ReservationDetail className="w-full max-w-2xl">
      <ReservationDetailHeader headingAs="h2" title="Your stay at Casa Azul" subtitle="Sóller, Mallorca · 5 nights · 2 guests" status="upcoming" code="HMX4RT2Q9P" />
      <ReservationDetailItinerary checkIn={checkIn} checkOut={checkOut} />
      <ReservationDetailHost
        person={{ name: "Marta Ruiz", avatar: photo("marta", 80, 80) }}
        meta="Superhost · replies within an hour"
        actions={
          <Button size="sm" variant="outline">
            <MessageSquare {...lucide} />
            Message
          </Button>
        }
      />
      <ReservationDetailSection title="Where you'll be" icon={<MapPin {...lucide} />}>
        <ReservationDetailAddress revealed={false} hiddenHint="It unlocks 48 hours before check-in." address="Carrer de la Lluna 14, 07100 Sóller" map={<LocationMap position={{ lat: 39.766, lng: 2.715 }} approximate interactive={false} ratio={2} />} />
      </ReservationDetailSection>
      <ReservationDetailSection title="Checking in" icon={<Key {...lucide} />}>
        <ReservationDetailInstructions
          steps={[
            { id: "park", title: "Park on Carrer de la Lluna", description: "Free spaces after 20:00. The blue zone is paid before.", icon: <Car {...lucide} /> },
            { id: "box", title: "Open the key box by the green door", detail: <span>Code <code className="font-mono">4812</code>, then press the lever down.</span> },
            { id: "door", title: "Let yourself in", description: "The top lock only. The bottom one stays open." },
          ]}
        />
      </ReservationDetailSection>
      <ReservationDetailSection title="Cancellation policy">
        <CancellationPolicy
          checkIn={checkIn}
          total={812}
          currency="EUR"
          tiers={[
            { until: new Date(checkIn.valueOf() - 14 * 86_400_000), refund: 1 },
            { until: new Date(checkIn.valueOf() - 2 * 86_400_000), refund: 0.5 },
          ]}
        />
      </ReservationDetailSection>
      <ReservationDetailSection title="Payment">
        <ReservationDetailReceipt
          currency="EUR"
          lines={[
            { id: "n", label: "€132 × 5 nights", amount: 660 },
            { id: "c", label: "Cleaning fee", amount: 60 },
            { id: "s", label: "Service fee", amount: 92 },
          ]}
          paidWith="Paid with Visa •••• 4242"
          receiptHref="#receipt"
        />
      </ReservationDetailSection>
      <ReservationDetailActions>
        <Button variant="outline">Change reservation</Button>
        <ReservationCancelDialog trigger={<Button variant="ghost">Cancel reservation</Button>} total={812} refund={812} currency="EUR" policyNote="Free cancellation until 14 days before check-in." onConfirm={() => new Promise((r) => setTimeout(r, 800))} />
      </ReservationDetailActions>
    </ReservationDetail>
  );
}

function CancellationPolicyDemo() {
  const [now] = useState(hourNow);
  const checkIn = at(now, 24 * 20);
  return (
    <div className="flex w-full max-w-3xl flex-col gap-8">
      <CancellationPolicy
        checkIn={checkIn}
        total={812}
        currency="EUR"
        now={now}
        tiers={[
          { until: at(now, 24 * 6), refund: 1, description: "Cancel within 48 hours of booking or 14 days before check-in." },
          { until: at(now, 24 * 18), refund: 0.5, description: "Cleaning fee always refunded." },
        ]}
      />
      <div className="max-w-sm">
        <CancellationPolicy orientation="vertical" checkIn={checkIn} now={now} tiers={[{ until: at(now, -24), refund: 1 }, { until: at(now, 24 * 13), refund: 0.5 }]} />
      </div>
    </div>
  );
}

const mapItems: MapPriceItem[] = stays.map((s) => ({ id: s.id, name: s.title, price: s.price, position: s.position, favourite: s.favourite, visited: s.id === "cal-pages" }));

function MiniCard({ stay }: { stay: Stay }) {
  return (
    <div className="flex gap-3 rounded-2xl border border-border bg-card p-2 shadow-md">
      <img src={photo(`${stay.id}-0`, 160, 160)} alt="" className="size-20 rounded-xl object-cover" />
      <div className="min-w-0 py-1">
        <p className="truncate text-label">{stay.title}</p>
        <p className="truncate text-caption text-muted-foreground">{stay.meta}</p>
        <p className="mt-1 text-body-sm">
          <span className="font-semibold">€{stay.price}</span> night
        </p>
      </div>
    </div>
  );
}

function MapPricePinsDemo() {
  const [selected, setSelected] = useState<string | null>("casa-azul");
  const [active, setActive] = useState<string | null>(null);
  const [searchAsMove, setSearchAsMove] = useState(true);
  const [moved, setMoved] = useState(0);
  return (
    <div className="grid w-full max-w-5xl gap-4 md:grid-cols-[16rem_1fr]">
      <ul className="flex flex-col gap-1" aria-label="Results">
        {stays.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              onPointerEnter={() => setActive(s.id)}
              onPointerLeave={() => setActive(null)}
              onFocus={() => setActive(s.id)}
              onBlur={() => setActive(null)}
              onClick={() => setSelected(s.id)}
              aria-pressed={selected === s.id}
              className={"focus-ring flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-start text-body-sm transition-colors motion-hover hover:bg-accent " + (selected === s.id ? "bg-highlight text-highlight-foreground hover:bg-highlight" : "")}
            >
              <span className="truncate">{s.title}</span>
              <span className="tabular-nums">€{s.price}</span>
            </button>
          </li>
        ))}
        <li className="px-3 pt-2 text-caption text-muted-foreground">{moved ? `Map moved ${moved}× · results would refresh` : "Pan the map to search the area"}</li>
      </ul>
      <MapPricePins
        className="aspect-[3/4] sm:aspect-[4/3] md:aspect-auto md:min-h-[26rem]"
        items={mapItems}
        currency="EUR"
        selectedId={selected}
        onSelectedChange={setSelected}
        activeId={active}
        onActiveChange={setActive}
        searchAsMove={searchAsMove}
        onSearchAsMoveChange={setSearchAsMove}
        onBoundsChange={() => searchAsMove && setMoved((m) => m + 1)}
        renderCard={(item) => <MiniCard stay={stays.find((s) => s.id === item.id)!} />}
      />
    </div>
  );
}

function LocationMapDemo() {
  return (
    <div className="grid w-full max-w-4xl gap-8 md:grid-cols-2">
      <LocationMap
        position={{ lat: 39.766, lng: 2.715 }}
        title="Sóller, Balearic Islands, Spain"
        description="A ten-minute walk to the square and the old tram to the port."
        nearby={[
          { id: "tram", label: "Sóller tram station", distance: "6 min walk", icon: <Train {...lucide} /> },
          { id: "beach", label: "Port de Sóller beach", distance: "4 km", icon: <Waves {...lucide} /> },
          { id: "food", label: "Mercat de Sóller", distance: "8 min walk", icon: <Utensils {...lucide} /> },
        ]}
        links={[
          { label: "Open in Google Maps", href: "https://maps.google.com/?q=39.766,2.715" },
          { label: "Open in Apple Maps", href: "https://maps.apple.com/?ll=39.766,2.715" },
        ]}
      />
      <LocationMap position={{ lat: 39.748, lng: 2.648 }} approximate title="Deià, Mallorca" description="The exact address is shared after you book." labels={{ map: "Map of the area in Deià" }} />
    </div>
  );
}

const wishlists: Wishlist[] = [
  { id: "mallorca", name: "Summer in Mallorca", photos: ["casa-azul-0", "finca-olivo-0", "sa-tanca-0", "can-roig-0"].map((s) => photo(s, 300, 300)), count: 12, meta: "12 saved · 12–17 May" },
  { id: "cabins", name: "Cabins", photos: ["cabin-1", "cabin-2", "cabin-3"].map((s) => photo(s, 300, 300)), count: 3 },
  { id: "work", name: "Workations", photos: [photo("work-1", 300, 300)], count: 1 },
];

function FavouritesBoardDemo() {
  const [lists, setLists] = useState(wishlists);
  const [open, setOpen] = useState(false);
  const [savedIn, setSavedIn] = useState<string[]>(["mallorca"]);
  return (
    <div className="flex w-full max-w-4xl flex-col gap-5">
      <Button variant="outline" className="self-start" onClick={() => setOpen(true)}>
        Save Casa Azul to a list…
      </Button>
      <FavouritesBoard
        lists={lists}
        onCreate={(name) => setLists((l) => [...l, { id: name.toLowerCase().replace(/\W+/g, "-"), name, photos: [], count: 0 }])}
        onRename={(id, name) => setLists((l) => l.map((x) => (x.id === id ? { ...x, name } : x)))}
        onDelete={(id) => setLists((l) => l.filter((x) => x.id !== id))}
        onShare={() => undefined}
      />
      <SaveToListDialog
        open={open}
        onOpenChange={setOpen}
        lists={lists}
        savedIn={savedIn}
        onToggle={(id, on) => setSavedIn((s) => (on ? [...s, id] : s.filter((x) => x !== id)))}
        onCreate={(name) => setLists((l) => [...l, { id: name.toLowerCase().replace(/\W+/g, "-"), name, photos: [photo("casa-azul-0", 300, 300)], count: 1 }])}
      />
    </div>
  );
}

function CountdownHoldDemo() {
  const [base, setBase] = useState(() => Date.now());
  return (
    <div className="flex w-full max-w-xl flex-col gap-4">
      <CountdownHold expiresAt={new Date(base + 9 * 60_000 + 59_000)} />
      <div className="flex flex-wrap items-center gap-3 text-body-sm">
        <span className="font-semibold">Total €812.00</span>
        <CountdownHold variant="inline" expiresAt={new Date(base + 95_000)} />
      </div>
      <CountdownHold key={base} expiresAt={new Date(base + 6_000)} action={{ label: "Check price again", onSelect: () => setBase(Date.now()) }} />
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Blocks
 * -----------------------------------------------------------------------------------------------*/

function SearchWithMapBlock() {
  const [value, setValue] = useState<BookingSearchValue>({ destination: "Sóller, Mallorca", guests: { ...emptyGuests, adults: 2 } });
  const [showing, setShowing] = useState<"list" | "map">("list");
  const [active, setActive] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <div className="flex w-full flex-col gap-5">
      <SearchBarBooking value={value} onValueChange={setValue} destinations={destinations} className="mx-auto max-w-3xl" />
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-heading-3">{stays.length} stays in Sóller</h2>
        <p className="text-caption text-muted-foreground">Prices include all fees</p>
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
        <div className={"grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 " + (showing === "map" ? "max-lg:hidden" : "")}>
          {stays.map((s) => (
            <StayCard key={s.id} stay={s} nights={5} onHover={setActive} active={active === s.id} />
          ))}
        </div>
        <div className={"lg:sticky lg:top-4 lg:h-[36rem] " + (showing === "list" ? "max-lg:hidden" : "h-[32rem]")}>
          <MapPricePins
            className="size-full"
            items={mapItems}
            currency="EUR"
            activeId={active}
            onActiveChange={setActive}
            selectedId={selected}
            onSelectedChange={setSelected}
            renderCard={(item) => <MiniCard stay={stays.find((s) => s.id === item.id)!} />}
          />
        </div>
      </div>
      <MapListToggle showing={showing} onClick={() => setShowing((s) => (s === "list" ? "map" : "list"))} icon={showing === "list" ? <MapIcon {...lucide} /> : undefined} className="sticky bottom-4 self-center lg:hidden" />
    </div>
  );
}

function ListingDetailBlock() {
  const s = useStayBooking();
  const total = s.subtotal + s.fees.reduce((a, f) => a + (f.kind === "discount" ? -f.amount : f.amount), 0);
  return (
    <div className="flex w-full flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-heading-1 text-balance">Casa Azul, a sea-view house above Sóller</h1>
        <p className="text-body-sm text-muted-foreground">★ 4.92 · 128 reviews · Sóller, Mallorca</p>
      </div>
      <div className="grid grid-cols-4 grid-rows-2 gap-2 overflow-hidden rounded-3xl max-sm:grid-cols-2">
        <img src={photo("casa-azul-0", 900, 700)} alt="Living room with a window over the bay" className="col-span-2 row-span-2 size-full object-cover" />
        {[1, 2, 3, 4].map((i) => (
          <img key={i} src={photo(`casa-azul-${i}`, 450, 340)} alt="" className="aspect-[4/3] size-full object-cover max-sm:hidden" />
        ))}
      </div>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex min-w-0 flex-col gap-10">
          <section className="flex flex-col gap-1">
            <h2 className="font-display text-heading-3">Entire house hosted by Marta</h2>
            <p className="text-body text-muted-foreground">4 guests · 2 bedrooms · 3 beds · 1.5 baths</p>
          </section>
          <section className="flex flex-col gap-4">
            <h2 className="font-display text-heading-3">What this place offers</h2>
            <AmenitiesList amenities={amenities} limit={10} />
          </section>
          <section className="flex flex-col gap-4">
            <h2 className="font-display text-heading-3">Select your dates</h2>
            <AvailabilityCalendar getDay={s.getDay} value={s.dates} onValueChange={s.setDates} defaultMonth={s.origin} currency="EUR" minNights={2} className="-mx-3" />
          </section>
          <section className="flex flex-col gap-4">
            <h2 className="font-display text-heading-3">Where you'll be</h2>
            <LocationMap position={{ lat: 39.766, lng: 2.715 }} approximate title="Sóller, Balearic Islands, Spain" />
          </section>
          <section className="flex flex-col gap-4">
            <h2 className="font-display text-heading-3">Cancellation policy</h2>
            {s.dates?.from ? (
              <CancellationPolicy
                checkIn={s.dates.from}
                total={total}
                currency="EUR"
                tiers={[
                  { until: new Date(s.dates.from.valueOf() - 14 * 86_400_000), refund: 1 },
                  { until: new Date(s.dates.from.valueOf() - 2 * 86_400_000), refund: 0.5 },
                ]}
              />
            ) : (
              <p className="text-body-sm text-muted-foreground">Add your dates to see the refund ladder.</p>
            )}
          </section>
        </div>
        <div className="max-lg:hidden">
          <BookingWidget
            nightlyPrice={132}
            staySubtotal={s.subtotal}
            currency="EUR"
            rating={{ value: 4.92, count: 128 }}
            dates={s.dates}
            onDatesChange={s.setDates}
            getDay={s.getDay}
            minNights={2}
            guests={s.guests}
            onGuestsChange={s.setGuests}
            fees={s.fees}
          />
        </div>
      </div>
      <BookingWidgetBar position="static" className="rounded-2xl border lg:hidden" nightlyPrice={132} total={total} nights={s.nights} currency="EUR" datesText={`${s.nights} nights · 2 guests`} />
    </div>
  );
}

function TripsBlock() {
  const origin = useMemo(nextMonth, []);
  const [now] = useState(hourNow);
  return (
    <div className="flex w-full max-w-3xl flex-col gap-6">
      <h1 className="font-display text-heading-1">Trips</h1>
      <Tabs defaultValue="upcoming">
        <TabsList>
          <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
          <TabsTrigger value="past">Past</TabsTrigger>
          <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
        </TabsList>
        <TabsContent value="upcoming" className="flex flex-col gap-4 pt-5">
          <CountdownHold expiresAt={at(now, 0.4)} labels={{ holding: "Finish paying for Sa Tanca. We'll hold it for" }} />
          <ReservationCard
            href="#casa-azul"
            title="Casa Azul"
            location="Sóller, Mallorca"
            image={photo("casa-azul-0", 400, 400)}
            checkIn={day(origin.getFullYear(), origin.getMonth(), 15)}
            checkOut={day(origin.getFullYear(), origin.getMonth(), 20)}
            guests="2 guests"
            status="upcoming"
            code="HMX4RT2Q9P"
            host={{ name: "Marta Ruiz", avatar: photo("marta", 80, 80) }}
            actions={
              <Button size="sm" variant="outline">
                <MessageSquare {...lucide} />
                Message host
              </Button>
            }
          />
          <ReservationCard
            title="Finca del Olivo"
            location="Fornalutx, Mallorca"
            image={photo("finca-olivo-0", 400, 400)}
            checkIn={day(origin.getFullYear(), origin.getMonth() + 1, 3)}
            checkOut={day(origin.getFullYear(), origin.getMonth() + 1, 7)}
            guests="4 guests"
            status="pending"
            host={{ name: "Joan Pons" }}
          />
          <ReservationCard
            title="Beach kit order #5102"
            location="Towels and a parasol"
            image={photo("towels", 400, 400)}
            checkIn={at(now, -30)}
            checkOut={at(now, 3)}
            status="in_progress"
            code="#5102"
            labels={{ status: { in_progress: "On its way" } as never }}
            tracker={<OrderTracker variant="compact" current="shipped" eta={{ from: at(now, 24) }} />}
          />
        </TabsContent>
        <TabsContent value="past" className="pt-5">
          <ReservationCard
            title="Estudio del Port"
            location="Port de Sóller"
            image={photo("estudio-port-0", 400, 400)}
            checkIn={day(origin.getFullYear() - 1, 7, 2)}
            checkOut={day(origin.getFullYear() - 1, 7, 6)}
            guests="2 guests"
            status="completed"
            actions={<Button size="sm" variant="outline">Write a review</Button>}
          />
        </TabsContent>
        <TabsContent value="cancelled" className="pt-5">
          <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-input p-10 text-center">
            <p className="font-display text-heading-4">No cancelled trips</p>
            <p className="text-body-sm text-muted-foreground">Trips you cancel show up here with their refund.</p>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function OrderTrackingBlock() {
  const { now, stages, events } = useParcel();
  return (
    <div className="flex w-full max-w-4xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <p className="text-caption text-muted-foreground">
          Order <span className="font-mono">#4417</span> · 2 packages
        </p>
        <h1 className="font-display text-heading-1">Track your order</h1>
      </div>
      <OrderTrackerParcels
        parcels={[
          {
            id: "p1",
            content: (
              <OrderTracker
                variant="page"
                live
                stages={stages}
                current="out_for_delivery"
                eta={{ from: at(now, 1), to: at(now, 3), confidence: "confirmed", updatedAt: at(now, -0.1) }}
                delivery={{ stopsAway: 1, totalStops: 6, courier: { name: "Marta Ruiz", avatar: photo("marta", 80, 80), vehicle: "Electric van" } }}
                events={events}
              >
                <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
                  <div className="flex min-w-0 flex-col gap-6">
                    <div className="flex flex-col gap-1.5">
                      <OrderTrackerStatus />
                      <OrderTrackerEta />
                    </div>
                    <OrderTrackerMap>
                      <MapPricePins
                        className="size-full"
                        items={[{ id: "van", name: "Courier", price: 0, position: { lat: 39.769, lng: 2.71 } }]}
                        renderCard={() => null}
                        labels={{ map: "Courier position" }}
                      />
                    </OrderTrackerMap>
                    <OrderTrackerStops />
                    <OrderTrackerStages />
                    <OrderTrackerHistory />
                  </div>
                  <aside className="flex flex-col gap-4">
                    <OrderTrackerCourier onContact={() => undefined} />
                    <div className="flex flex-col gap-3 rounded-2xl border border-border p-4">
                      <p className="text-label">In this package</p>
                      {["Ceramic bowl, sand", "Ceramic bowl, pine"].map((n, i) => (
                        <div key={n} className="flex items-center gap-3">
                          <img src={photo(`bowl-${i}`, 96, 96)} alt="" className="size-12 rounded-lg object-cover" />
                          <span className="text-body-sm">{n}</span>
                        </div>
                      ))}
                    </div>
                    <OrderTrackerActions className="flex-col [&>*]:w-full">
                      <Button variant="outline">Change delivery</Button>
                      <Button variant="ghost">Report a problem</Button>
                    </OrderTrackerActions>
                  </aside>
                </div>
              </OrderTracker>
            ),
          },
          {
            id: "p2",
            content: (
              <OrderTracker
                variant="page"
                stages={stages}
                current="shipped"
                eta={{ from: at(now, 48), confidence: "estimated" }}
                exception={{ kind: "held_customs", message: "Waiting for customs clearance in Barcelona. Most parcels clear within 2 days.", at: at(now, -5) }}
                events={events.slice(0, 4)}
              />
            ),
          },
        ]}
      />
    </div>
  );
}

/** Full-page block demos, keyed for the integrator. */
export const blocks: Record<string, { Demo: ComponentType; title: string }> = {
  "block-search-with-map": { Demo: SearchWithMapBlock, title: "Search with map" },
  "block-listing-detail": { Demo: ListingDetailBlock, title: "Listing detail with booking widget" },
  "block-trips": { Demo: TripsBlock, title: "Trips" },
  "block-order-tracking": { Demo: OrderTrackingBlock, title: "Order tracking" },
};

/** slug → demo for the booking area. */
export const demos: Record<string, { Demo: ComponentType; timed?: boolean }> = {
  "order-tracker": { Demo: OrderTrackerDemo },
  "process-tracker": { Demo: ProcessTrackerDemo },
  "search-bar-booking": { Demo: SearchBarBookingDemo },
  "guest-picker": { Demo: GuestPickerDemo },
  "availability-calendar": { Demo: AvailabilityCalendarDemo },
  "booking-calendar-timeline": { Demo: BookingCalendarTimelineDemo },
  "booking-widget": { Demo: BookingWidgetDemo },
  "listing-card": { Demo: ListingCardDemo },
  "amenities-list": { Demo: AmenitiesListDemo },
  "listing-editor-wizard": { Demo: ListingEditorWizardDemo },
  "photo-manager": { Demo: PhotoManagerDemo },
  "pricing-rules-editor": { Demo: PricingRulesEditorDemo },
  "reservation-card": { Demo: ReservationCardDemo },
  "reservation-detail": { Demo: ReservationDetailDemo },
  "cancellation-policy": { Demo: CancellationPolicyDemo },
  "map-price-pins": { Demo: MapPricePinsDemo },
  "location-map": { Demo: LocationMapDemo },
  "favourites-board": { Demo: FavouritesBoardDemo },
  "countdown-hold": { Demo: CountdownHoldDemo, timed: true },
  ...Object.fromEntries(Object.entries(blocks).map(([k, v]) => [k, { Demo: v.Demo }])),
};
