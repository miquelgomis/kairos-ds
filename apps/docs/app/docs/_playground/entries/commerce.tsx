"use client";

import {
  ActiveFilters,
  AddToCartButton,
  AddressForm,
  AmenitiesList,
  AmenitiesPicker,
  AvailabilityCalendar,
  BookingCalendarTimeline,
  BookingWidget,
  Button,
  CancellationPolicy,
  CardField,
  Cart,
  CartEmpty,
  CartItem,
  CartItemImage,
  CartItemInfo,
  CartItemPrice,
  CartItemQuantity,
  CartItemRemove,
  CartItemTitle,
  CartItemVariant,
  CartList,
  CartSheet,
  CartSheetBody,
  CartSheetContent,
  CartSheetFooter,
  CartSheetTrigger,
  CartShippingProgress,
  CartSubtotal,
  CheckoutSteps,
  CountdownHold,
  DeliveryEstimate,
  FavouritesBoard,
  FilterGroup,
  FilterOption,
  FilterPanel,
  FilterPriceRange,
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
  MapPricePins,
  OrderSummary,
  OrderSummaryItem,
  OrderSummaryItems,
  OrderSummaryRow,
  OrderSummaryRows,
  OrderSummaryTitle,
  OrderTracker,
  PaymentMethodCardOption,
  PaymentMethodGlyph,
  PaymentMethodOption,
  PaymentMethodPicker,
  Price,
  PriceRange,
  PricingRulesEditor,
  ProcessTracker,
  ProductCard,
  ProductCardActions,
  ProductCardBadge,
  ProductCardBadges,
  ProductCardBody,
  ProductCardCorner,
  ProductCardDescription,
  ProductCardEyebrow,
  ProductCardImage,
  ProductCardMedia,
  ProductCardPrice,
  ProductCardRating,
  ProductCardSwatches,
  ProductCardTitle,
  ProductCarousel,
  ProductCarouselItem,
  ProductGallery,
  ProductGrid,
  ProductGridEmpty,
  ProductGridHeader,
  ProductGridItem,
  ProductGridSkeleton,
  PromoBanner,
  PromoBannerAction,
  PromoBannerCode,
  PromoBannerContent,
  PromoBannerDismiss,
  PromoBannerEyebrow,
  PromoCodeField,
  QuantityInput,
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
  SearchBarBooking,
  SortSelect,
  StockIndicator,
  VariantOption,
  VariantPicker,
  WishlistButton,
  emptyGuests,
  foodStages,
  parcelStages,
  repairStages,
  returnStages,
  reviewStages,
  type Amenity,
  type AvailabilityDay,
  type DateRange,
  type DestinationOption,
  type GuestCategory,
  type GuestCounts,
  type MapPriceItem,
  type PricingRules,
  type ReservationStatus,
  type TimelineReservation,
  type TrackerEvent,
  type TrackerStage,
  type Wishlist,
} from "@kairos-ds/ui";
import { PhotoManager, type PhotoGroup } from "@kairos-ds/ui/dnd";
import {
  AirVent,
  ArrowUpDown,
  Award,
  Baby,
  Bath,
  Bike,
  Car,
  Clock,
  Coffee,
  CookingPot,
  Dog,
  Heart,
  Key,
  Laptop,
  MapPin,
  MessageSquare,
  Minus,
  Mountain,
  Package,
  Palmtree,
  Plus,
  Refrigerator,
  Search,
  ShieldAlert,
  ShoppingBag,
  Snowflake,
  Sparkles,
  Train,
  Trees,
  Truck,
  Tv,
  Users,
  Utensils,
  WashingMachine,
  Waves,
  Wifi,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useState, type ComponentProps } from "react";
import { photo } from "../../_demos/media";
import { field, join, pick, text, type PlaygroundEntry, type Props } from "../types";

// ── Helpers ─────────────────────────────────────────────────────────────

/** A date in 2027 (month 1–12), so the stage never depends on today. */
const d = (month: number, date: number, hour = 0, minute = 0) => new Date(2027, month - 1, date, hour, minute);
/** The attributes without the named ones (playground-only controls), for the code panel. */
const drop = (attrs: string, ...names: string[]) =>
  names.reduce((a, n) => a.replace(new RegExp(`(^|\\s)${n}(=("[^"]*"|\\{[^}]*\\}))?(?=\\s|$)`, "g"), ""), attrs).trim();
/** `<Name extra attrs />`. */
const tag = (name: string, attrs: string, extra = "") => `<${[name, extra, attrs].filter(Boolean).join(" ")} />`;
/** The attributes plus the given ones that are missing (a control at its default is not in `attrs`). */
const ensure = (attrs: string, ...parts: string[]) =>
  [...parts.filter((part) => part && !new RegExp(`(^|\\s)${part.split("=")[0]}(=|\\s|$)`).test(attrs)), attrs].filter(Boolean).join(" ");
const num = (v: unknown, fallback: number) => (typeof v === "number" && Number.isFinite(v) ? v : fallback);
const clamp = (v: unknown, fallback: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(num(v, fallback))));
const lucide = { strokeWidth: 1.75, "aria-hidden": true } as const;
const eur = { currency: "EUR", locale: "en-IE" } as const;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
// Literal class names so Tailwind's scanner generates every width.
const widths = {
  20: "w-[min(20rem,calc(100vw-6rem))]",
  24: "w-[min(24rem,calc(100vw-6rem))]",
  28: "w-[min(28rem,calc(100vw-6rem))]",
  30: "w-[min(30rem,calc(100vw-6rem))]",
  32: "w-[min(32rem,calc(100vw-6rem))]",
  34: "w-[min(34rem,calc(100vw-6rem))]",
  36: "w-[min(36rem,calc(100vw-6rem))]",
  40: "w-[min(40rem,calc(100vw-6rem))]",
  44: "w-[min(44rem,calc(100vw-6rem))]",
  48: "w-[min(48rem,calc(100vw-6rem))]",
  52: "w-[min(52rem,calc(100vw-6rem))]",
  56: "w-[min(56rem,calc(100vw-6rem))]",
  60: "w-[min(60rem,calc(100vw-6rem))]",
  64: "w-[min(64rem,calc(100vw-6rem))]",
} as const;
const wide = (rem: keyof typeof widths) => widths[rem];

// ── Sample data ─────────────────────────────────────────────────────────

const products = [
  { id: "field-watch", name: "Meridian Field Watch 38", eyebrow: "Timekeeping", description: "Hand-wound, 38 mm steel", price: 420, compareAt: 480, rating: 4.7, reviews: 128 },
  { id: "dot-notebook", name: "Ledger Notebook, Dot Grid", eyebrow: "Paper", description: "A5, 192 pages, lay-flat", price: 19.2, compareAt: 24, rating: 4.8, reviews: 412 },
  { id: "brass-loupe", name: "Brass Loupe 10×", eyebrow: "Optics", description: "Folding, glass lens", price: 64, rating: 4.5, reviews: 32 },
  { id: "dividers", name: "Drafting Dividers 150", eyebrow: "Drawing", description: "Fine-adjust, 150 mm", price: 48, rating: 4.3, reviews: 19 },
  { id: "pencil", name: "Graphite Pencil, HB", eyebrow: "Drawing", description: "Cedar, set of 6", price: 12, rating: 4.6, reviews: 88 },
  { id: "rule", name: "Steel Rule 300", eyebrow: "Measuring", description: "Etched, millimetre scale", price: 28, rating: 4.9, reviews: 57 },
  { id: "tote", name: "Waxed Canvas Tote", eyebrow: "Carry", description: "Leather handles", price: 96, rating: 4.4, reviews: 23 },
  { id: "mug", name: "Stoneware Mug", eyebrow: "Kitchen", description: "350 ml, speckled glaze", price: 22, rating: 4.7, reviews: 140 },
];
const img = (id: string, w = 400, h = 500) => photo(id, w, h);
const swatchColors = [
  { name: "Bone dial", value: "#ece6da" },
  { name: "Ink dial", value: "#26241f" },
  { name: "Moss dial", value: "#6f7660" },
  { name: "Brass dial", value: "#a9844b" },
  { name: "Slate dial", value: "#c9ccca" },
];

const amenities: Amenity[] = [
  { id: "wifi", label: "Fast wifi", description: "340 Mbps", icon: <Wifi {...lucide} />, group: "Internet and office" },
  { id: "desk", label: "Dedicated workspace", icon: <Laptop {...lucide} />, group: "Internet and office" },
  { id: "kitchen", label: "Kitchen", icon: <CookingPot {...lucide} />, group: "Kitchen and dining" },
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
  { id: "co", label: "Carbon monoxide alarm", icon: <ShieldAlert {...lucide} />, group: "Safety", available: false },
];

const stays = [
  { id: "casa-azul", title: "Casa Azul", place: "Sóller, Mallorca", meta: "Sea view · 2 bedrooms", price: 132, position: { lat: 39.766, lng: 2.715 }, favourite: true },
  { id: "finca-olivo", title: "Finca del Olivo", place: "Fornalutx, Mallorca", meta: "Olive grove · pool", price: 210, position: { lat: 39.782, lng: 2.74 } },
  { id: "estudio-port", title: "Estudio del Port", place: "Port de Sóller", meta: "Steps from the beach", price: 96, position: { lat: 39.795, lng: 2.693 } },
  { id: "can-roig", title: "Can Roig", place: "Biniaraix, Mallorca", meta: "Stone house · garden", price: 178, position: { lat: 39.771, lng: 2.73 } },
  { id: "sa-tanca", title: "Sa Tanca", place: "Deià, Mallorca", meta: "Cliffside · 3 bedrooms", price: 320, position: { lat: 39.748, lng: 2.648 } },
  { id: "cal-pages", title: "Cal Pagès", place: "Sóller, Mallorca", meta: "Town centre · balcony", price: 118, position: { lat: 39.767, lng: 2.719 } },
];

/** Deterministic availability for May–June 2027: weekend prices, a booked week, Friday minimum stays. */
function availability(date: Date): AvailabilityDay {
  const dow = date.getDay();
  const booked = date.getMonth() === 4 && date.getDate() >= 9 && date.getDate() < 14;
  const cheap = date.getDate() % 11 === 0;
  return {
    price: cheap ? 98 : dow === 5 || dow === 6 ? 164 : 132,
    rare: cheap,
    minNights: dow === 5 ? 2 : undefined,
    status: booked ? "booked" : undefined,
    booking: booked ? { id: "b1", guest: "Lena O.", start: date.getDate() === 9 } : undefined,
  };
}

const destinations: DestinationOption[] = [
  { id: "soller", label: "Sóller, Mallorca", description: "12–17 May · 2 guests", icon: <MapPin {...lucide} />, group: "recent" },
  { id: "dolomites", label: "Dolomites, Italy", description: "Popular for hiking", icon: <Mountain {...lucide} /> },
  { id: "canaries", label: "Tenerife, Canary Islands", description: "Warm all winter", icon: <Palmtree {...lucide} /> },
  { id: "black-forest", label: "Black Forest, Germany", description: "Cabins and lakes", icon: <Trees {...lucide} /> },
];

const wishlists: Wishlist[] = [
  { id: "mallorca", name: "Summer in Mallorca", photos: ["casa-azul-0", "finca-olivo-0", "sa-tanca-0", "can-roig-0"].map((s) => photo(s, 300, 300)), count: 12, meta: "12 saved · 12–17 May" },
  { id: "cabins", name: "Cabins", photos: ["cabin-1", "cabin-2", "cabin-3"].map((s) => photo(s, 300, 300)), count: 3 },
  { id: "work", name: "Workations", photos: [photo("work-1", 300, 300)], count: 1 },
  { id: "ski", name: "Ski weekends", photos: ["ski-1", "ski-2"].map((s) => photo(s, 300, 300)), count: 2 },
];

const parcelTimes = [d(5, 10, 9), d(5, 10, 15), d(5, 10, 19), d(5, 12, 8), d(5, 12, 12)];
const parcelEvents: TrackerEvent[] = [
  { at: d(5, 10, 9), text: "Order placed", source: "store" },
  { at: d(5, 10, 15), text: "Packed and labelled", location: "Madrid warehouse", source: "store" },
  { at: d(5, 10, 19), text: "Handed to the carrier", location: "Madrid hub", source: "carrier" },
  { at: d(5, 11, 9), text: "Arrived at the sorting centre", location: "Barcelona", source: "carrier" },
  { at: d(5, 12, 8), text: "Out for delivery with Marta", location: "Palma", source: "carrier" },
];

type Flow = { stages: TrackerStage[]; current: string; headline: string; exception?: ComponentProps<typeof ProcessTracker>["exception"]; eta: Date };
const processFlows: Record<string, Flow> = {
  food: {
    stages: foodStages.map((s) => ({ ...s, icon: s.id === "on_the_way" ? <Bike {...lucide} /> : undefined })),
    current: "on_the_way",
    headline: "Your rider is on the way",
    exception: { kind: "delayed", message: "The restaurant is busy tonight. About ten minutes later than planned." },
    eta: d(5, 12, 20, 40),
  },
  review: {
    stages: reviewStages,
    current: "in_review",
    headline: "Identity check: one more document",
    exception: { kind: "action_needed", message: "The photo of your ID is blurry. Upload a sharper one to keep your place in the queue.", action: { label: "Upload a new photo", onSelect: () => undefined } },
    eta: d(5, 14, 12),
  },
  repair: {
    stages: repairStages,
    current: "waiting_part",
    headline: "Waiting for a replacement screen",
    exception: { kind: "delayed", message: "The supplier ships on Monday. We'll start the repair the day it arrives." },
    eta: d(5, 17, 10),
  },
  return: {
    stages: returnStages,
    current: returnStages[2]?.id ?? "",
    headline: "Your return is on its way back",
    exception: { kind: "delayed", message: "The carrier is a day behind. Your refund isn't affected." },
    eta: d(5, 15, 12),
  },
};

const checkoutSteps = [
  { id: "cart", label: "Cart", summary: "4 items" },
  { id: "shipping", label: "Shipping", summary: "Madrid, Standard" },
  { id: "payment", label: "Payment", summary: "Visa •••• 4242" },
  { id: "review", label: "Review" },
];

const photoGroups: PhotoGroup[] = [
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

const wizardSteps = [
  { id: "basics", title: "Share some basics about your place", phase: "About your place" },
  { id: "amenities", title: "Tell guests what your place has to offer", phase: "Make it stand out" },
  { id: "price", title: "Now, set your price", phase: "Finish up and publish" },
];

const statuses: ReservationStatus[] = ["upcoming", "in_progress", "completed", "cancelled", "pending", "request"];

// ── Stages that keep state ──────────────────────────────────────────────

function AvailabilityStage({ minNights, ...p }: Props) {
  const [range, setRange] = useState<DateRange | undefined>({ from: d(5, 17), to: d(5, 21) });
  const [nights, setNights] = useState<Date[]>([d(5, 24), d(5, 25), d(5, 26)]);
  const props = {
    ...p,
    getDay: availability,
    defaultMonth: d(5, 1),
    fromDate: d(5, 1),
    minNights: num(minNights, 1),
    value: range,
    onValueChange: setRange,
    selectedNights: nights,
    onSelectedNightsChange: setNights,
    onHostAction: () => setNights([]),
    className: "rounded-2xl border border-border bg-card p-2",
  } as unknown as ComponentProps<typeof AvailabilityCalendar>;
  return <AvailabilityCalendar {...props} />;
}

function TimelineStage({ days, editable }: Props) {
  const at = (n: number) => d(5, 10 + n);
  const [reservations, setReservations] = useState<TimelineReservation[]>(() => [
    { id: "r1", listingId: "casa-azul", guest: "Lena Ortiz", checkIn: at(0), checkOut: at(4), status: "checked_in" },
    { id: "r2", listingId: "casa-azul", guest: "Jonas Berg", checkIn: at(6), checkOut: at(10) },
    { id: "r3", listingId: "finca-olivo", guest: "Aiko Sato", checkIn: at(2), checkOut: at(9) },
    { id: "r4", listingId: "estudio-port", guest: "Priya Nair", checkIn: at(3), checkOut: at(5), status: "pending" },
    { id: "r5", listingId: "estudio-port", guest: "Owner stay", checkIn: at(8), checkOut: at(12), status: "blocked" },
    { id: "r6", listingId: "can-roig", guest: "Kofi Mensah", checkIn: at(1), checkOut: at(3) },
    { id: "r7", listingId: "can-roig", guest: "Marta Ruiz", checkIn: at(5), checkOut: at(13) },
  ]);
  return (
    <BookingCalendarTimeline
      start={at(0)}
      today={at(2)}
      days={clamp(days, 14, 3, 31)}
      editable={editable === true}
      listings={stays.slice(0, 4).map((s) => ({ id: s.id, title: s.title, subtitle: s.place, image: photo(`${s.id}-0`, 80, 80) }))}
      reservations={reservations}
      getPrice={(id, date) => (date.getDay() === 5 || date.getDay() === 6 ? 164 : 132) + (id === "finca-olivo" ? 80 : 0)}
      currency="EUR"
      onReservationChange={(id, next) => setReservations((rs) => rs.map((r) => (r.id === id ? { ...r, ...next } : r)))}
    />
  );
}

function BookingWidgetStage({ rating, fees, pending, ...p }: Props) {
  const [dates, setDates] = useState<DateRange | undefined>({ from: d(5, 15), to: d(5, 20) });
  const [guests, setGuests] = useState<GuestCounts>({ ...emptyGuests, adults: 2 });
  const nightly = num(p.nightlyPrice, 132);
  let nights = 0;
  let subtotal = 0;
  if (dates?.from && dates.to) {
    for (let t = new Date(dates.from); t < dates.to; t = new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1)) {
      nights += 1;
      subtotal += nightly + ((availability(t).price ?? 132) - 132);
    }
  }
  const props = {
    ...p,
    nightlyPrice: nightly,
    staySubtotal: subtotal,
    currency: "EUR",
    rating: rating ? { value: 4.92, count: 128 } : undefined,
    dates,
    onDatesChange: setDates,
    getDay: availability,
    guests,
    onGuestsChange: setGuests,
    guestPickerProps: { maxGuests: 4, maxPets: 1 },
    fees: fees
      ? [
          ...(nights >= 5 ? [{ id: "weekly", label: "Length-of-stay discount", amount: Math.round(subtotal * 0.08), kind: "discount" as const }] : []),
          { id: "cleaning", label: "Cleaning fee", amount: 60 },
          { id: "service", label: "Service fee", amount: Math.round(subtotal * 0.14), info: "Covers support and payment protection." },
        ]
      : undefined,
    pending: pending === true,
    onReserve: () => undefined,
  } as unknown as ComponentProps<typeof BookingWidget>;
  return <BookingWidget {...props} />;
}

function CartStage({ count, state, shipping, subtotal, empty }: Props) {
  const [lines, setLines] = useState(() => products.slice(0, clamp(count, 3, 1, 4)).map((pr, i) => ({ ...pr, qty: i === 1 ? 2 : 1 })));
  if (empty || lines.length === 0) {
    return <CartEmpty action={<Button variant="outline">Continue shopping</Button>} />;
  }
  const total = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const items = lines.reduce((s, l) => s + l.qty, 0);
  const remove = (id: string) => setLines((ls) => ls.filter((l) => l.id !== id));
  return (
    <Cart>
      {shipping ? <CartShippingProgress amount={total} threshold={500} {...eur} /> : null}
      <CartList>
        {lines.map((l, i) => (
          <CartItem key={l.id} state={i === 0 && state === "pending" ? "pending" : "idle"}>
            <CartItemImage src={img(l.id, 160, 200)} />
            <CartItemInfo>
              <CartItemTitle href={`#${l.id}`}>{l.name}</CartItemTitle>
              <CartItemVariant>{l.description}</CartItemVariant>
            </CartItemInfo>
            <CartItemPrice>
              <Price amount={l.price * l.qty} {...eur} size="sm" />
            </CartItemPrice>
            <CartItemQuantity value={l.qty} max={5} onValueChange={(q) => setLines((ls) => ls.map((x) => (x.id === l.id ? { ...x, qty: q } : x)))} onRemove={() => remove(l.id)} />
            <CartItemRemove onClick={() => remove(l.id)} />
          </CartItem>
        ))}
      </CartList>
      {subtotal ? <CartSubtotal amount={total} itemCount={items} {...eur} className="border-t border-border pt-4" /> : null}
      <Button size="lg" className="w-full">
        Checkout
      </Button>
    </Cart>
  );
}

function CheckoutStepsStage({ current, error, summaries }: Props) {
  const [step, setStep] = useState(text(current) || "shipping");
  return (
    <CheckoutSteps
      steps={summaries ? checkoutSteps : checkoutSteps.map((s) => ({ id: s.id, label: s.label }))}
      current={step}
      onStepChange={setStep}
      errorStep={error ? "shipping" : undefined}
    />
  );
}

function CountdownStage({ minutes, action, ...p }: Props) {
  // The deadline is read from the clock after mount, so the render stays pure.
  const [deadline, setDeadline] = useState<Date | null>(null);
  const mins = num(minutes, 10);
  useEffect(() => setDeadline(new Date(Date.now() + mins * 60_000)), [mins]);
  if (!deadline) return null;
  const props = {
    ...p,
    expiresAt: deadline,
    action: action ? { label: "Check price again", onSelect: () => setDeadline(new Date(Date.now() + Math.max(mins, 1) * 60_000)) } : undefined,
  } as unknown as ComponentProps<typeof CountdownHold>;
  return <CountdownHold {...props} />;
}

function DeliveryStage({ range, cutoff, method, cost, ...p }: Props) {
  // The cutoff is a few hours from now: read the clock after mount, so the render stays pure.
  const [cut, setCut] = useState<Date | undefined>();
  useEffect(() => setCut(cutoff ? new Date(Date.now() + (3 * 60 + 12) * 60_000) : undefined), [cutoff]);
  const props = {
    ...p,
    from: d(5, 12, 12),
    to: range ? d(5, 14, 12) : undefined,
    cutoff: cut,
    method: text(method) || undefined,
    cost: text(cost) || undefined,
  } as unknown as ComponentProps<typeof DeliveryEstimate>;
  return <DeliveryEstimate {...props} />;
}

function FavouritesStage({ count }: Props) {
  const [lists, setLists] = useState(() => wishlists.slice(0, clamp(count, 3, 1, wishlists.length)));
  return (
    <FavouritesBoard
      lists={lists}
      onCreate={(name) => setLists((l) => [...l, { id: name.toLowerCase().replace(/\W+/g, "-"), name, photos: [], count: 0 }])}
      onRename={(id, name) => setLists((l) => l.map((x) => (x.id === id ? { ...x, name } : x)))}
      onDelete={(id) => setLists((l) => l.filter((x) => x.id !== id))}
      onShare={() => undefined}
    />
  );
}

const facets = {
  category: [
    ["timekeeping", "Timekeeping", 14],
    ["paper", "Paper", 38],
    ["optics", "Optics", 9],
    ["drawing", "Drawing", 22],
    ["measuring", "Measuring", 11],
    ["cases", "Cases & straps", 7],
    ["gift", "Gift cards", 0],
  ],
  material: [
    ["steel", "Steel", 31, "#c9ccca"],
    ["brass", "Brass", 12, "#a9844b"],
    ["paper", "Paper", 38, "#ece6da"],
    ["wood", "Wood", 9, "#8a6a48"],
  ],
} as const;

function FilterStage({ limit, price, swatches, active }: Props) {
  const [checked, setChecked] = useState<Record<string, boolean>>({ "material:brass": true, "category:paper": true });
  const [range, setRange] = useState<[number, number]>([20, 300]);
  const toggle = (id: string, v: boolean) => setChecked((c) => ({ ...c, [id]: v }));
  const chips = Object.entries(checked)
    .filter(([, v]) => v)
    .map(([id]) => {
      const [group, value] = id.split(":") as ["category" | "material", string];
      return { id, label: facets[group].find(([v]) => v === value)?.[1] ?? value, group: group === "category" ? "Category" : "Material" };
    });
  return (
    <div className="grid gap-4">
      {active ? <ActiveFilters filters={chips} onRemove={(id) => toggle(id, false)} onClearAll={() => setChecked({})} /> : null}
      <FilterPanel>
        <FilterGroup title="Category" activeCount={facets.category.filter(([v]) => checked[`category:${v}`]).length} limit={num(limit, 5) || undefined}>
          {facets.category.map(([value, label, count]) => (
            <FilterOption key={value} label={label} count={count} checked={Boolean(checked[`category:${value}`])} onCheckedChange={(v) => toggle(`category:${value}`, v === true)} />
          ))}
        </FilterGroup>
        <FilterGroup title="Material" activeCount={facets.material.filter(([v]) => checked[`material:${v}`]).length}>
          {facets.material.map(([value, label, count, swatch]) => (
            <FilterOption
              key={value}
              label={label}
              count={count}
              swatch={swatches ? swatch : undefined}
              checked={Boolean(checked[`material:${value}`])}
              onCheckedChange={(v) => toggle(`material:${value}`, v === true)}
            />
          ))}
        </FilterGroup>
        {price ? (
          <FilterGroup title="Price">
            <FilterPriceRange min={0} max={500} step={10} value={range} onValueChange={setRange} {...eur} />
          </FilterGroup>
        ) : null}
      </FilterPanel>
    </div>
  );
}

function GuestStage({ pets, infants, ages, icons, ...p }: Props) {
  const [guests, setGuests] = useState<GuestCounts>({ adults: 2, children: 1, infants: 0, pets: 0 });
  const [childAges, setChildAges] = useState<(number | undefined)[]>([7]);
  const categories: GuestCategory[] = ["adults", "children", ...(infants ? (["infants"] as const) : []), ...(pets ? (["pets"] as const) : [])];
  const props = {
    ...p,
    value: guests,
    onValueChange: setGuests,
    categories,
    childAges: ages ? childAges : undefined,
    onChildAgesChange: ages ? setChildAges : undefined,
    icons: icons ? { adults: <Users {...lucide} />, children: <Users {...lucide} />, infants: <Baby {...lucide} />, pets: <Dog {...lucide} /> } : undefined,
  } as unknown as ComponentProps<typeof GuestPicker>;
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <GuestPicker {...props} />
    </div>
  );
}

function ListingCardStage({ title, rating, badge, compareAt, nights, favourite, ratio, href, photos }: Props) {
  const [saved, setSaved] = useState(true);
  const n = clamp(nights, 5, 0, 30);
  return (
    <ListingCard>
      <ListingCardMedia
        name="Casa Azul"
        href={text(href) || undefined}
        ratio={typeof ratio === "number" && ratio > 0 ? ratio : undefined}
        images={Array.from({ length: clamp(photos, 5, 1, 8) }, (_, i) => ({ src: photo(`casa-azul-${i}`, 600, 570), alt: i === 0 ? "Casa Azul, main photo" : `Casa Azul, photo ${i + 1}` }))}
      >
        {badge ? (
          <ListingCardBadge>
            <Award {...lucide} />
            Guest favourite
          </ListingCardBadge>
        ) : null}
        {favourite ? <ListingCardFavourite productName="Casa Azul" pressed={saved} onPressedChange={setSaved} /> : null}
      </ListingCardMedia>
      <ListingCardBody>
        <ListingCardTitle href={text(href) || undefined}>{text(title)}</ListingCardTitle>
        {rating ? <ListingCardRating value={4.92} count={128} /> : null}
        <ListingCardMeta>Sea view · 2 bedrooms</ListingCardMeta>
        <ListingCardPrice amount={132} compareAt={compareAt ? 150 : undefined} total={n ? 132 * n + 60 : undefined} nights={n || undefined} currency="EUR" />
      </ListingCardBody>
    </ListingCard>
  );
}

function WizardStage({ brand }: Props) {
  const [step, setStep] = useState("basics");
  const [guests, setGuests] = useState<GuestCounts>({ ...emptyGuests, adults: 4 });
  const [picked, setPicked] = useState<string[]>(["wifi", "kitchen"]);
  const [rules, setRules] = useState<PricingRules>({ basePrice: 132, cleaningFee: 60, weeklyDiscount: 0.08 });
  return (
    <ListingEditorWizard
      layout="contained"
      className="h-[36rem] overflow-hidden rounded-2xl border border-border"
      steps={wizardSteps}
      step={step}
      onStepChange={setStep}
      brand={brand ? <span className="font-display text-heading-4">Stays</span> : undefined}
      onSaveExit={() => wait(700)}
      onFinish={() => wait(900)}
    >
      <ListingEditorWizardStep id="basics" description="You'll add more details later, like bed types.">
        <GuestPicker value={guests} onValueChange={setGuests} categories={["adults", "children"]} />
      </ListingEditorWizardStep>
      <ListingEditorWizardStep id="amenities" description="You can add more amenities after you publish.">
        <AmenitiesPicker amenities={amenities.filter((a) => a.available !== false).slice(0, 9)} value={picked} onValueChange={setPicked} searchable={false} />
      </ListingEditorWizardStep>
      <ListingEditorWizardStep id="price" description="You can change it anytime.">
        <PricingRulesEditor value={rules} onValueChange={setRules} currency="EUR" />
      </ListingEditorWizardStep>
    </ListingEditorWizard>
  );
}

function MapPinsStage({ selected, searchAsMove, card, ...p }: Props) {
  const [sel, setSel] = useState<string | null>(selected ? "casa-azul" : null);
  const [active, setActive] = useState<string | null>(null);
  const [move, setMove] = useState(true);
  const items: MapPriceItem[] = stays.map((s) => ({ id: s.id, name: s.title, price: s.price, position: s.position, favourite: s.favourite, visited: s.id === "cal-pages" }));
  return (
    <MapPricePins
      {...(p as object)}
      className="h-[26rem]"
      items={items}
      currency="EUR"
      selectedId={sel}
      onSelectedChange={setSel}
      activeId={active}
      onActiveChange={setActive}
      searchAsMove={searchAsMove ? move : undefined}
      onSearchAsMoveChange={searchAsMove ? setMove : undefined}
      renderCard={
        card
          ? (item) => {
              const stay = stays.find((s) => s.id === item.id);
              return (
                <div className="flex gap-3 rounded-2xl border border-border bg-card p-2 shadow-md">
                  <img src={photo(`${item.id}-0`, 160, 160)} alt="" className="size-20 rounded-xl object-cover" />
                  <div className="min-w-0 py-1">
                    <p className="truncate text-label">{item.name}</p>
                    <p className="truncate text-caption text-muted-foreground">{stay?.meta}</p>
                    <p className="mt-1 text-body-sm">
                      <span className="font-semibold">€{item.price}</span> night
                    </p>
                  </div>
                </div>
              );
            }
          : undefined
      }
    />
  );
}

function PhotoManagerStage({ count, ...p }: Props) {
  const [groups, setGroups] = useState<PhotoGroup[]>(() => photoGroups.slice(0, clamp(count, 2, 1, photoGroups.length)));
  const [cover, setCover] = useState<string | undefined>();
  return (
    <PhotoManager
      {...(p as object)}
      groups={groups}
      onGroupsChange={setGroups}
      coverId={cover}
      onCoverChange={setCover}
      onUpload={(files, groupId) =>
        setGroups((gs) => gs.map((g) => (g.id === groupId ? { ...g, photos: [...g.photos, ...files.map((f, i) => ({ id: `${f.name}-${g.photos.length + i}`, src: URL.createObjectURL(f), width: 2000 }))] } : g)))
      }
    />
  );
}

function PricingStage({ weekend, lastMinute }: Props) {
  const [rules, setRules] = useState<PricingRules>({
    basePrice: 132,
    weekendPrice: weekend ? 164 : null,
    weeklyDiscount: 0.08,
    monthlyDiscount: 0.2,
    cleaningFee: 60,
    extraGuestFee: 15,
    extraGuestAfter: 4,
    lastMinute: lastMinute ? { days: 7, discount: 0.1 } : null,
  });
  return <PricingRulesEditor value={rules} onValueChange={setRules} currency="EUR" />;
}

function PriceRangeStage({ distribution, resultCount, ...p }: Props) {
  const [value, setValue] = useState<[number, number]>([40, 320]);
  const props = {
    ...p,
    "aria-label": "Price per night",
    min: 0,
    max: 500,
    step: 10,
    value,
    onValueChange: setValue,
    distribution: distribution ? [2, 5, 9, 14, 18, 22, 19, 16, 12, 10, 8, 6, 5, 4, 3, 2, 2, 1, 1, 1] : undefined,
    resultCount: typeof resultCount === "number" ? resultCount : undefined,
  } as unknown as ComponentProps<typeof PriceRange>;
  return <PriceRange {...props} />;
}

function SearchBarStage({ prefilled, collapsed, ...p }: Props) {
  const [value, setValue] = useState(() =>
    prefilled ? { destination: "Sóller, Mallorca", checkIn: d(5, 12), checkOut: d(5, 17), guests: { ...emptyGuests, adults: 2 } } : { guests: emptyGuests },
  );
  const [isCollapsed, setCollapsed] = useState(collapsed === true);
  const props = {
    ...p,
    value,
    onValueChange: setValue,
    destinations,
    collapsed: isCollapsed,
    onCollapsedChange: setCollapsed,
    guestPickerProps: { maxGuests: 8 },
    onSearch: () => undefined,
  } as unknown as ComponentProps<typeof SearchBarBooking>;
  return <SearchBarBooking {...props} />;
}

// ── Sub-renders ─────────────────────────────────────────────────────────

function DemoProductCard({ p }: { p: Props }) {
  const variant = text(p.variant) || "vertical";
  const item = products[0]!;
  const rest = pick(p, "title", "badge", "wishlist", "quickAdd", "rating", "swatches", "sale", "secondImage") as ComponentProps<typeof ProductCard>;
  return (
    <ProductCard {...rest} className={variant === "vertical" ? "mx-auto w-64" : undefined}>
      <ProductCardMedia>
        <ProductCardImage src={img("field-watch")} alt="Field watch with a cream dial" />
        {p.secondImage && variant !== "compact" ? <ProductCardImage layer="secondary" src={img("field-watch-back")} alt="" /> : null}
        {p.badge && variant !== "compact" ? (
          <ProductCardBadges>
            <ProductCardBadge kind={p.sale ? "sale" : "new"}>{p.sale ? "−12%" : "New"}</ProductCardBadge>
          </ProductCardBadges>
        ) : null}
        {p.wishlist && variant === "vertical" ? (
          <ProductCardCorner>
            <WishlistButton productName={text(p.title)} />
          </ProductCardCorner>
        ) : null}
        {p.quickAdd && variant === "vertical" ? (
          <ProductCardActions overlay>
            <AddToCartButton size="sm" productName={text(p.title)} onAdd={() => wait(700)}>
              Quick add
            </AddToCartButton>
          </ProductCardActions>
        ) : null}
      </ProductCardMedia>
      <ProductCardBody>
        {variant !== "compact" ? <ProductCardEyebrow>{item.eyebrow}</ProductCardEyebrow> : null}
        <ProductCardTitle href="#field-watch">{text(p.title)}</ProductCardTitle>
        {variant === "horizontal" ? <ProductCardDescription>{item.description}</ProductCardDescription> : null}
        {p.rating && variant !== "compact" ? <ProductCardRating value={item.rating} count={item.reviews} /> : null}
        <ProductCardPrice>
          <Price amount={item.price} compareAt={p.sale ? item.compareAt : undefined} size={variant === "compact" ? "sm" : "md"} {...eur} />
        </ProductCardPrice>
        {p.swatches && variant === "vertical" ? <ProductCardSwatches colors={swatchColors} max={4} /> : null}
        {p.quickAdd && variant === "horizontal" ? (
          <ProductCardActions className="pt-2">
            <AddToCartButton size="sm" productName={text(p.title)} onAdd={() => wait(700)} />
            {p.wishlist ? <WishlistButton productName={text(p.title)} variant="button" /> : null}
          </ProductCardActions>
        ) : null}
      </ProductCardBody>
    </ProductCard>
  );
}

function ShelfCard({ index }: { index: number }) {
  const pr = products[index % products.length]!;
  return (
    <ProductCard>
      <ProductCardMedia>
        <ProductCardImage src={img(pr.id)} alt={pr.name} />
      </ProductCardMedia>
      <ProductCardBody>
        <ProductCardEyebrow>{pr.eyebrow}</ProductCardEyebrow>
        <ProductCardTitle href={`#${pr.id}`}>{pr.name}</ProductCardTitle>
        <ProductCardPrice>
          <Price amount={pr.price} size="sm" {...eur} />
        </ProductCardPrice>
      </ProductCardBody>
    </ProductCard>
  );
}

// ── Entries ─────────────────────────────────────────────────────────────

/** Playgrounds for the commerce area: shop, checkout and booking. */
export const commerce: Record<string, PlaygroundEntry> = {
  "add-to-cart-button": {
    render: (p) => (
      <AddToCartButton {...pick(p, "children")} onAdd={() => wait(900)}>
        {text(p.children) || undefined}
      </AddToCartButton>
    ),
    extra: [{ name: "children", kind: "text", default: "Add to cart · €420", description: "The label. Empty uses labels.add." }],
    nodes: { icon: <ShoppingBag {...lucide} />, addedIcon: <Heart {...lucide} /> },
    nodeCode: { icon: "<ShoppingBag />", addedIcon: "<Heart />" },
    override: {
      status: { default: "", description: "Controlled status. Leave unset to let a click run adding → added." },
      productName: { default: "Meridian Field Watch 38" },
    },
  },
  "address-form": {
    render: (p) => (
      <AddressForm
        {...pick(p, "legend", "countryList", "hideCompany", "hidePhone", "error")}
        legend={text(p.legend) || undefined}
        defaultValue={{ country: "GB", name: "Ada Okafor", line1: "14 Hillside Road", city: "Leeds", postalCode: "LS6" }}
        countries={p.countryList ? ["GB", "US", "CA", "ES", "FR", "DE", "JP"] : undefined}
        hide={[...(p.hideCompany ? (["company"] as const) : []), ...(p.hidePhone ? (["phone"] as const) : [])]}
        errors={p.error ? { postalCode: "Enter a full postcode, like SW1A 1AA." } : undefined}
      />
    ),
    extra: [
      { name: "legend", kind: "text", default: "Shipping address", description: "The fieldset's legend." },
      { name: "countryList", kind: "boolean", default: true, description: "countries: a short list instead of every country." },
      { name: "hideCompany", kind: "boolean", default: false, description: 'hide={["company"]}.' },
      { name: "hidePhone", kind: "boolean", default: false, description: 'hide={["phone"]}.' },
      { name: "error", kind: "boolean", default: false, description: "errors: a message on the postcode." },
    ],
    skip: ["namePrefix"],
    stageClassName: wide(34),
    code: (attrs, v) => {
      const hide = [v.hideCompany ? '"company"' : "", v.hidePhone ? '"phone"' : ""].filter(Boolean);
      return tag(
        "AddressForm",
        drop(attrs, "countryList", "hideCompany", "hidePhone", "error"),
        [
          'defaultValue={{ country: "GB", city: "Leeds" }}',
          v.countryList ? 'countries={["GB", "US", "CA", "ES", "FR", "DE", "JP"]}' : "",
          hide.length ? `hide={[${hide.join(", ")}]}` : "",
          v.error ? 'errors={{ postalCode: "Enter a full postcode, like SW1A 1AA." }}' : "",
        ]
          .filter(Boolean)
          .join(" "),
      );
    },
  },
  "amenities-list": {
    render: (p) =>
      p.picker ? (
        <AmenitiesPicker amenities={amenities.filter((a) => a.available !== false)} defaultValue={["wifi", "kitchen", "washer", "pets"]} searchable={p.searchable === true} />
      ) : (
        <AmenitiesList {...pick(p, "picker", "searchable", "columns")} amenities={amenities} columns={p.columns === "1" ? 1 : 2} />
      ),
    extra: [
      { name: "picker", kind: "boolean", default: false, description: "Show AmenitiesPicker, the host's editor, instead." },
      { name: "columns", kind: "select", options: ["1", "2"], default: "2", description: "AmenitiesList columns." },
      { name: "hideShowAll", kind: "boolean", default: false, description: "AmenitiesList: no “Show all” button." },
    ],
    override: { limit: { default: "8" }, searchable: { description: "AmenitiesPicker: a search box (picker on)." } },
    stageClassName: wide(44),
    code: (attrs, v) =>
      v.picker
        ? tag("AmenitiesPicker", v.searchable ? "searchable" : "", 'amenities={amenities} defaultValue={["wifi", "kitchen", "washer", "pets"]}')
        : tag("AmenitiesList", drop(attrs, "picker", "searchable", "columns"), `amenities={amenities} columns={${text(v.columns) || "2"}}`),
  },
  "availability-calendar": {
    render: (p) => <AvailabilityStage {...p} />,
    extra: [{ name: "minNights", kind: "number", default: "2", description: "Shortest stay." }],
    override: { currency: { default: "EUR" }, numberOfMonths: { default: "2" } },
    skip: ["fromDate"],
    stageClassName: wide(52),
    code: (attrs) => tag("AvailabilityCalendar", attrs, "getDay={getDay} defaultMonth={new Date(2027, 4, 1)} value={range} onValueChange={setRange}"),
  },
  "booking-calendar-timeline": {
    render: (p) => <TimelineStage {...p} />,
    override: { editable: { default: true } },
    stageClassName: wide(64),
    code: (attrs) =>
      tag(
        "BookingCalendarTimeline",
        attrs,
        'listings={listings} reservations={reservations} start={new Date(2027, 4, 10)} today={new Date(2027, 4, 12)} getPrice={getPrice} currency="EUR" onReservationChange={move}',
      ),
  },
  "booking-widget": {
    render: (p) => <BookingWidgetStage {...p} />,
    extra: [
      { name: "rating", kind: "boolean", default: true, description: "rating: 4.92 from 128 reviews." },
      { name: "fees", kind: "boolean", default: true, description: "fees: discount, cleaning and service." },
      { name: "pending", kind: "boolean", default: false, description: "The reserve button is busy." },
    ],
    nodes: { error: "Those dates were just booked. Pick others." },
    nodeCode: { error: '"Those dates were just booked. Pick others."' },
    override: { nightlyPrice: { default: "132" }, compareAtPrice: { default: "150" }, minNights: { default: "2" }, sticky: { default: false } },
    skip: ["staySubtotal"],
    stageClassName: wide(24),
    code: (attrs, v) =>
      tag(
        "BookingWidget",
        drop(attrs, "rating", "fees"),
        [v.rating ? "rating={{ value: 4.92, count: 128 }}" : "", 'currency="EUR" dates={dates} onDatesChange={setDates} getDay={getDay} guests={guests} onGuestsChange={setGuests}', v.fees ? "fees={fees}" : ""]
          .filter(Boolean)
          .join(" "),
      ),
  },
  "cancellation-policy": {
    render: (p) => {
      const now = p.phase === "partial" ? d(5, 5) : p.phase === "none" ? d(5, 14) : d(4, 1);
      return (
        <CancellationPolicy
          {...pick(p, "phase", "total", "descriptions")}
          checkIn={d(5, 15, 15)}
          now={now}
          total={typeof p.total === "number" ? p.total : undefined}
          currency="EUR"
          tiers={[
            { until: d(5, 1, 15), refund: 1, description: p.descriptions ? "Cancel up to 14 days before check-in." : undefined },
            { until: d(5, 13, 15), refund: 0.5, description: p.descriptions ? "Cleaning fee always refunded." : undefined },
          ]}
        />
      );
    },
    extra: [
      { name: "phase", kind: "select", options: ["full", "partial", "none"], default: "full", description: "now: before the full refund ends, in the half refund, or past both." },
      { name: "total", kind: "number", default: "812", description: "The amount the tiers refund from. Empty shows percentages." },
      { name: "descriptions", kind: "boolean", default: true, description: "A line under each tier." },
    ],
    stageClassName: wide(44),
    code: (attrs, v) =>
      tag(
        "CancellationPolicy",
        drop(attrs, "phase", "descriptions"),
        `checkIn={new Date(2027, 4, 15, 15)} now={new Date(2027, ${v.phase === "partial" ? "4, 5" : v.phase === "none" ? "4, 14" : "3, 1"})} currency="EUR" tiers={tiers}`,
      ),
  },
  "card-input": {
    render: (p) => <CardField {...pick(p, "label")} label={text(p.label) || undefined} />,
    extra: [
      { name: "label", kind: "text", default: "Card details", description: "The group's label." },
      { name: "withName", kind: "boolean", default: false, description: "Adds the cardholder name." },
      { name: "disabled", kind: "boolean", default: false },
    ],
    stageClassName: wide(28),
    code: (attrs) => tag("CardField", attrs),
  },
  "cart-sheet": {
    render: (p) => (
      <header className="flex items-center justify-between gap-6 rounded-2xl border border-border bg-card py-2 ps-5 pe-2">
        <span className="font-display text-heading-4">Meridian</span>
        <CartSheet>
          <CartSheetTrigger count={clamp(p.count, 3, 0, 99)} label={text(p.label) || undefined} icon={p.icon ? <ShoppingBag {...lucide} /> : undefined} />
          <CartSheetContent count={clamp(p.count, 3, 0, 99)} side={(text(p.side) || undefined) as "right" | "left" | "bottom" | undefined}>
            <CartSheetBody>
              <CartEmpty />
            </CartSheetBody>
            <CartSheetFooter>
              <Button size="lg" className="w-full">
                Checkout
              </Button>
            </CartSheetFooter>
          </CartSheetContent>
        </CartSheet>
      </header>
    ),
    extra: [
      { name: "count", kind: "number", default: "3", description: "CartSheetTrigger and CartSheetContent count." },
      { name: "label", kind: "text", default: "Cart", description: "CartSheetTrigger label, shown beside the icon." },
      { name: "icon", kind: "boolean", default: false, description: "CartSheetTrigger icon: a bag instead of the default." },
    ],
    override: { side: { description: "CartSheetContent side. Click the trigger to open the sheet." } },
    stageClassName: wide(28),
    code: (_attrs, v) => {
      const count = clamp(Number(v.count), 3, 0, 99);
      return `<CartSheet>\n  <CartSheetTrigger count={${count}}${v.label ? ` label=${JSON.stringify(v.label)}` : ""}${v.icon ? " icon={<ShoppingBag />}" : ""} />\n  <CartSheetContent count={${count}}${v.side ? ` side="${text(v.side)}"` : ""}>\n    <CartSheetBody><Cart>…</Cart></CartSheetBody>\n    <CartSheetFooter><Button size="lg">Checkout</Button></CartSheetFooter>\n  </CartSheetContent>\n</CartSheet>`;
    },
  },
  cart: {
    render: (p) => <CartStage {...p} />,
    extra: [
      { name: "count", kind: "number", default: "3", description: "Lines in the cart (1–4)." },
      { name: "shipping", kind: "boolean", default: true, description: "CartShippingProgress towards free shipping at €500." },
      { name: "subtotal", kind: "boolean", default: true, description: "CartSubtotal." },
      { name: "empty", kind: "boolean", default: false, description: "CartEmpty instead of the cart." },
    ],
    override: { state: { description: "CartItem state, on the first line." } },
    stageClassName: wide(32),
    code: (_attrs, v) =>
      v.empty
        ? '<CartEmpty action={<Button variant="outline">Continue shopping</Button>} />'
        : `<Cart>${v.shipping ? '\n  <CartShippingProgress amount={subtotal} threshold={500} currency="EUR" />' : ""}\n  <CartList>\n    <CartItem${v.state === "pending" ? ' state="pending"' : ""}>\n      <CartItemImage src={line.image} />\n      <CartItemInfo>\n        <CartItemTitle href={line.href}>{line.name}</CartItemTitle>\n        <CartItemVariant>{line.variant}</CartItemVariant>\n      </CartItemInfo>\n      <CartItemPrice><Price amount={line.total} currency="EUR" size="sm" /></CartItemPrice>\n      <CartItemQuantity value={line.qty} onValueChange={setQty} onRemove={remove} />\n      <CartItemRemove onClick={remove} />\n    </CartItem>\n  </CartList>${v.subtotal ? '\n  <CartSubtotal amount={subtotal} itemCount={count} currency="EUR" />' : ""}\n  <Button size="lg">Checkout</Button>\n</Cart>`,
  },
  "checkout-steps": {
    render: (p) => <CheckoutStepsStage {...p} />,
    extra: [
      { name: "current", kind: "select", options: ["cart", "shipping", "payment", "review"], default: "payment", description: "The step in progress." },
      { name: "summaries", kind: "boolean", default: true, description: "A summary under each done step." },
      { name: "error", kind: "boolean", default: false, description: "errorStep: Shipping needs attention." },
    ],
    stageClassName: wide(44),
    code: (_attrs, v) => `<CheckoutSteps steps={steps} current="${text(v.current)}" onStepChange={setStep}${v.error ? ' errorStep="shipping"' : ""} />`,
  },
  "countdown-hold": {
    render: (p) => <CountdownStage {...p} />,
    extra: [
      { name: "minutes", kind: "number", default: "10", description: "expiresAt: this many minutes from now. 0 shows the expired state." },
      { name: "action", kind: "boolean", default: true, description: "action: a button once the hold ends." },
    ],
    nodes: { icon: <Clock {...lucide} />, expiredContent: "The price may have changed since you started." },
    nodeCode: { icon: "<Clock />", expiredContent: '"The price may have changed since you started."' },
    stageClassName: wide(32),
    code: (attrs, v) =>
      tag("CountdownHold", drop(attrs, "minutes", "action"), `expiresAt={new Date(Date.now() + ${num(Number(v.minutes), 10)} * 60_000)}${v.action ? ' action={{ label: "Check price again", onSelect: recheck }}' : ""}`),
  },
  "delivery-estimate": {
    render: (p) => <DeliveryStage {...p} />,
    extra: [
      { name: "range", kind: "boolean", default: true, description: "to: a window of days, not one day." },
      { name: "method", kind: "text", default: "Standard", description: "The shipping method." },
      { name: "cost", kind: "text", default: "Free", description: "The shipping price." },
      { name: "cutoff", kind: "boolean", default: true, description: "cutoff: order within 3 h 12 min." },
    ],
    nodes: { icon: <Zap {...lucide} /> },
    nodeCode: { icon: "<Zap />" },
    skip: ["locale"],
    stageClassName: field,
    code: (attrs, v) =>
      tag("DeliveryEstimate", drop(attrs, "range", "cutoff"), ["from={new Date(2027, 4, 12)}", v.range ? "to={new Date(2027, 4, 14)}" : "", v.cutoff ? "cutoff={cutoff}" : ""].filter(Boolean).join(" ")),
  },
  "favourites-board": {
    render: (p) => <FavouritesStage {...p} />,
    extra: [{ name: "count", kind: "number", default: "3", description: "Lists on the board (1–4)." }],
    stageClassName: wide(52),
    code: () => "<FavouritesBoard lists={lists} onCreate={create} onRename={rename} onDelete={remove} onShare={share} />",
  },
  "filter-panel": {
    render: (p) => <FilterStage {...p} />,
    extra: [
      { name: "limit", kind: "number", default: "5", description: "FilterGroup limit: options shown before “Show more”." },
      { name: "swatches", kind: "boolean", default: true, description: "FilterOption swatch on the materials." },
      { name: "price", kind: "boolean", default: true, description: "A FilterPriceRange group." },
      { name: "active", kind: "boolean", default: true, description: "ActiveFilters above the panel." },
    ],
    stageClassName: wide(20),
    code: (_attrs, v) =>
      `${v.active ? "<ActiveFilters filters={active} onRemove={remove} onClearAll={clear} />\n" : ""}<FilterPanel>\n  <FilterGroup title="Category" activeCount={1}${v.limit ? ` limit={${Number(v.limit)}}` : ""}>\n    <FilterOption label="Paper" count={38} checked onCheckedChange={toggle} />\n    …\n  </FilterGroup>\n  <FilterGroup title="Material" activeCount={1}>\n    <FilterOption label="Brass" count={12}${v.swatches ? ' swatch="#a9844b"' : ""} checked onCheckedChange={toggle} />\n    …\n  </FilterGroup>${v.price ? '\n  <FilterGroup title="Price">\n    <FilterPriceRange min={0} max={500} step={10} value={range} onValueChange={setRange} currency="EUR" />\n  </FilterGroup>' : ""}\n</FilterPanel>`,
  },
  "guest-picker": {
    render: (p) => <GuestStage {...p} />,
    extra: [
      { name: "infants", kind: "boolean", default: true, description: "categories includes infants." },
      { name: "pets", kind: "boolean", default: true, description: "categories includes pets." },
      { name: "ages", kind: "boolean", default: true, description: "childAges: ask each child's age." },
      { name: "icons", kind: "boolean", default: false, description: "An icon per category." },
    ],
    override: { maxGuests: { default: "6" }, maxPets: { default: "2" } },
    stageClassName: wide(24),
    code: (attrs, v) => {
      const cats = ['"adults"', '"children"', v.infants ? '"infants"' : "", v.pets ? '"pets"' : ""].filter(Boolean).join(", ");
      return tag(
        "GuestPicker",
        drop(attrs, "infants", "pets", "ages", "icons"),
        `value={guests} onValueChange={setGuests} categories={[${cats}]}${v.ages ? " childAges={ages} onChildAgesChange={setAges}" : ""}${v.icons ? " icons={icons}" : ""}`,
      );
    },
  },
  "listing-card": {
    render: (p) => <ListingCardStage {...p} />,
    extra: [
      { name: "title", kind: "text", default: "Sóller, Mallorca", description: "ListingCardTitle." },
      { name: "photos", kind: "number", default: "5", description: "ListingCardMedia images (1–8)." },
      { name: "badge", kind: "boolean", default: true, description: "ListingCardBadge: Guest favourite." },
      { name: "favourite", kind: "boolean", default: true, description: "ListingCardFavourite." },
      { name: "rating", kind: "boolean", default: true, description: "ListingCardRating." },
      { name: "compareAt", kind: "boolean", default: false, description: "ListingCardPrice compareAt: a struck-out price." },
      { name: "nights", kind: "number", default: "5", description: "ListingCardPrice nights: shows the total. 0 leaves it out." },
    ],
    override: {
      ratio: { description: "ListingCardMedia ratio (width / height). Default 20/19." },
      href: { default: "#casa-azul", description: "ListingCardMedia and ListingCardTitle link." },
    },
    stageClassName: wide(20),
    code: (_attrs, v) =>
      `<ListingCard>\n  <ListingCardMedia name="Casa Azul" images={photos}${v.href ? ` href=${JSON.stringify(v.href)}` : ""}${v.ratio ? ` ratio={${Number(v.ratio)}}` : ""}>${v.badge ? "\n    <ListingCardBadge><Award />Guest favourite</ListingCardBadge>" : ""}${v.favourite ? '\n    <ListingCardFavourite productName="Casa Azul" pressed={saved} onPressedChange={setSaved} />' : ""}\n  </ListingCardMedia>\n  <ListingCardBody>\n    <ListingCardTitle${v.href ? ` href=${JSON.stringify(v.href)}` : ""}>${text(v.title)}</ListingCardTitle>${v.rating ? "\n    <ListingCardRating value={4.92} count={128} />" : ""}\n    <ListingCardMeta>Sea view · 2 bedrooms</ListingCardMeta>\n    <ListingCardPrice amount={132}${v.compareAt ? " compareAt={150}" : ""}${Number(v.nights) ? ` total={${132 * Number(v.nights) + 60}} nights={${Number(v.nights)}}` : ""} currency="EUR" />\n  </ListingCardBody>\n</ListingCard>`,
  },
  "listing-editor-wizard": {
    render: (p) => <WizardStage {...p} />,
    extra: [{ name: "brand", kind: "boolean", default: true, description: "brand: the logo in the header." }],
    skip: ["layout"],
    stageClassName: wide(56),
    code: (_attrs, v) =>
      `<ListingEditorWizard layout="contained" steps={steps} step={step} onStepChange={setStep}${v.brand ? " brand={<Logo />}" : ""} onSaveExit={saveDraft} onFinish={publish}>\n  <ListingEditorWizardStep id="basics" description="You'll add more details later, like bed types.">\n    <GuestPicker value={guests} onValueChange={setGuests} categories={["adults", "children"]} />\n  </ListingEditorWizardStep>\n  <ListingEditorWizardStep id="amenities">…</ListingEditorWizardStep>\n  <ListingEditorWizardStep id="price">…</ListingEditorWizardStep>\n</ListingEditorWizard>`,
  },
  "location-map": {
    render: (p) => (
      <LocationMap
        {...pick(p, "title", "description", "nearby", "links")}
        position={p.approximate ? { lat: 39.748, lng: 2.648 } : { lat: 39.766, lng: 2.715 }}
        title={text(p.title) || undefined}
        description={text(p.description) || undefined}
        nearby={
          p.nearby
            ? [
                { id: "tram", label: "Sóller tram station", distance: "6 min walk", icon: <Train {...lucide} /> },
                { id: "beach", label: "Port de Sóller beach", distance: "4 km", icon: <Waves {...lucide} /> },
                { id: "food", label: "Mercat de Sóller", distance: "8 min walk", icon: <Utensils {...lucide} /> },
              ]
            : undefined
        }
        links={p.links ? [{ label: "Open in Google Maps", href: "https://maps.google.com/?q=39.766,2.715" }] : undefined}
      />
    ),
    extra: [
      { name: "title", kind: "text", default: "Sóller, Balearic Islands, Spain" },
      { name: "description", kind: "text", default: "A ten-minute walk to the square and the old tram to the port." },
      { name: "nearby", kind: "boolean", default: true, description: "nearby: three places with distances." },
      { name: "links", kind: "boolean", default: true, description: "links: open in a maps app." },
    ],
    nodes: { pin: <Key {...lucide} /> },
    nodeCode: { pin: "<Key />" },
    stageClassName: wide(30),
    code: (attrs, v) =>
      tag(
        "LocationMap",
        drop(attrs, "nearby", "links"),
        [`position={{ lat: ${v.approximate ? "39.748, lng: 2.648" : "39.766, lng: 2.715"} }}`, v.nearby ? "nearby={nearby}" : "", v.links ? "links={links}" : ""].filter(Boolean).join(" "),
      ),
  },
  "map-price-pins": {
    render: (p) => <MapPinsStage {...p} />,
    extra: [
      { name: "selected", kind: "boolean", default: true, description: "selectedId: one pin picked, with its card." },
      { name: "card", kind: "boolean", default: true, description: "renderCard: the card above the picked pin." },
      { name: "searchAsMove", kind: "boolean", default: true, description: "The “Search as I move the map” switch." },
    ],
    stageClassName: wide(44),
    code: (attrs, v) =>
      tag(
        "MapPricePins",
        drop(attrs, "selected", "card", "searchAsMove"),
        [
          'items={items} currency="EUR" selectedId={selected} onSelectedChange={setSelected} activeId={active} onActiveChange={setActive}',
          v.searchAsMove ? "searchAsMove={searchAsMove} onSearchAsMoveChange={setSearchAsMove}" : "",
          v.card ? "renderCard={(item) => <StayCard item={item} />}" : "",
        ]
          .filter(Boolean)
          .join(" "),
      ),
  },
  "order-summary": {
    render: (p) => {
      const lines = products.slice(0, clamp(p.items, 3, 1, 4));
      const subtotal = lines.reduce((s, l, i) => s + l.price * (i === 1 ? 2 : 1), 0);
      const discount = p.discount ? Math.round(subtotal * 10) / 100 : 0;
      return (
        <OrderSummary {...pick(p, "title", "items", "discount", "promo")} {...eur}>
          <OrderSummaryTitle>{text(p.title)}</OrderSummaryTitle>
          <OrderSummaryItems>
            {lines.map((l, i) => (
              <OrderSummaryItem key={l.id} image={img(l.id, 96, 96)} title={l.name} meta={l.description} quantity={i === 1 ? 2 : 1} amount={l.price * (i === 1 ? 2 : 1)} />
            ))}
          </OrderSummaryItems>
          <OrderSummaryRows>
            <OrderSummaryRow label="Subtotal" amount={subtotal} />
            {p.discount ? <OrderSummaryRow label="Discount · LEDGER10" amount={discount} kind="discount" /> : null}
            <OrderSummaryRow label="Shipping" amount={0} hint="Standard, 2–4 days" />
            <OrderSummaryRow label="Total" amount={subtotal - discount} kind="total" hint="Includes VAT" />
          </OrderSummaryRows>
          {p.promo ? (
            <PromoCodeField
              appliedCode={p.discount ? "LEDGER10" : undefined}
              appliedDescription="10% off the order"
              onRemove={() => undefined}
              onApply={async (c) => {
                await wait(600);
                throw new Error(`“${c.toUpperCase()}” is not a valid code.`);
              }}
            />
          ) : null}
        </OrderSummary>
      );
    },
    extra: [
      { name: "title", kind: "text", default: "Order summary", description: "OrderSummaryTitle." },
      { name: "items", kind: "number", default: "3", description: "OrderSummaryItem lines (1–4)." },
      { name: "discount", kind: "boolean", default: false, description: 'A discount row (OrderSummaryRow kind="discount").' },
      { name: "promo", kind: "boolean", default: true, description: "PromoCodeField." },
    ],
    skip: ["kind"],
    stageClassName: wide(24),
    code: (attrs, v) =>
      `<${join("OrderSummary", ensure(drop(attrs, "title", "items", "discount", "promo"), 'currency="EUR"'))}>\n  <OrderSummaryTitle>${text(v.title)}</OrderSummaryTitle>\n  <OrderSummaryItems>\n    <OrderSummaryItem image={item.image} title={item.name} meta={item.variant} amount={item.price} />\n    …\n  </OrderSummaryItems>\n  <OrderSummaryRows>\n    <OrderSummaryRow label="Subtotal" amount={subtotal} />${v.discount ? '\n    <OrderSummaryRow label="Discount · LEDGER10" amount={discount} kind="discount" />' : ""}\n    <OrderSummaryRow label="Shipping" amount={0} hint="Standard, 2–4 days" />\n    <OrderSummaryRow label="Total" amount={total} kind="total" hint="Includes VAT" />\n  </OrderSummaryRows>${v.promo ? `\n  <PromoCodeField${v.discount ? ' appliedCode="LEDGER10"' : ""} onApply={apply} onRemove={remove} />` : ""}\n</OrderSummary>`,
  },
  "order-tracker": {
    render: (p) => {
      const stages = parcelStages.map((s, i) => ({ ...s, at: parcelTimes[i] }));
      const common = { variant: (text(p.variant) || undefined) as "compact" | "card" | "page" | undefined, events: p.events ? parcelEvents : undefined };
      if (p.scenario === "failed") {
        return (
          <OrderTracker
            {...common}
            stages={stages}
            current="out_for_delivery"
            eta={{ from: d(5, 13, 10), to: d(5, 13, 14), confidence: "estimated" }}
            exception={{
              kind: "failed_attempt",
              message: "The courier couldn't get into the building. Next attempt tomorrow between 10:00 and 14:00.",
              at: d(5, 12, 13),
              action: { label: "Choose a new date", onSelect: () => undefined },
            }}
          />
        );
      }
      if (p.scenario === "delivered") return <OrderTracker {...common} stages={stages} complete headline="Delivered at the concierge" />;
      return (
        <OrderTracker
          {...common}
          live
          stages={stages}
          current="out_for_delivery"
          eta={{ from: d(5, 12, 14), to: d(5, 12, 16), confidence: "confirmed", updatedAt: d(5, 12, 11, 54) }}
          delivery={{ stopsAway: 2, totalStops: 6, courier: p.courier ? { name: "Marta Ruiz", avatar: photo("marta", 80, 80), vehicle: "Electric van · 4821 KLM" } : undefined }}
        />
      );
    },
    extra: [
      { name: "scenario", kind: "select", options: ["live", "failed", "delivered"], default: "live", description: "Out for delivery, a failed attempt, or delivered." },
      { name: "courier", kind: "boolean", default: true, description: "delivery.courier (live)." },
      { name: "events", kind: "boolean", default: true, description: "events: the tracking history." },
    ],
    stageClassName: wide(40),
    code: (attrs, v) =>
      tag(
        "OrderTracker",
        drop(attrs, "scenario", "courier", "events"),
        [
          v.scenario === "delivered"
            ? 'stages={stages} complete headline="Delivered at the concierge"'
            : v.scenario === "failed"
              ? 'stages={stages} current="out_for_delivery" eta={eta} exception={{ kind: "failed_attempt", message, action }}'
              : `live stages={stages} current="out_for_delivery" eta={eta} delivery={{ stopsAway: 2, totalStops: 6${v.courier ? ", courier" : ""} }}`,
          v.events ? "events={events}" : "",
        ]
          .filter(Boolean)
          .join(" "),
      ),
  },
  "payment-method-picker": {
    render: (p) => (
      <PaymentMethodPicker {...pick(p, "disabledOption", "details", "label")} label={text(p.label) || undefined}>
        <PaymentMethodCardOption value="card" />
        <PaymentMethodOption value="wallet" title="Digital wallet" description="Confirm on your phone." icon={<PaymentMethodGlyph kind="wallet" />} />
        <PaymentMethodOption value="bank" title="Bank transfer" description="Ships when the transfer arrives." icon={<PaymentMethodGlyph kind="bank" />}>
          {p.details ? <p className="text-body-sm text-muted-foreground">We email the account details after you place the order.</p> : null}
        </PaymentMethodOption>
        {p.disabledOption ? <PaymentMethodOption value="invoice" title="Invoice" description="Business accounts only." disabled /> : null}
      </PaymentMethodPicker>
    ),
    extra: [
      { name: "defaultValue", kind: "select", options: ["card", "wallet", "bank"], default: "card", description: "The method picked first." },
      { name: "details", kind: "boolean", default: true, description: "Extra content under Bank transfer when it's picked." },
      { name: "disabledOption", kind: "boolean", default: true, description: "A disabled Invoice option." },
    ],
    override: { label: { default: "Payment method" } },
    stageClassName: wide(32),
    code: (attrs, v) =>
      `<${join("PaymentMethodPicker", drop(attrs, "details", "disabledOption"))}>\n  <PaymentMethodCardOption value="card" />\n  <PaymentMethodOption value="wallet" title="Digital wallet" description="Confirm on your phone." icon={<PaymentMethodGlyph kind="wallet" />} />\n  <PaymentMethodOption value="bank" title="Bank transfer" description="Ships when the transfer arrives." icon={<PaymentMethodGlyph kind="bank" />}${v.details ? ">\n    <p>We email the account details after you place the order.</p>\n  </PaymentMethodOption>" : " />"}${v.disabledOption ? '\n  <PaymentMethodOption value="invoice" title="Invoice" description="Business accounts only." disabled />' : ""}\n</PaymentMethodPicker>`,
  },
  "photo-manager": {
    render: (p) => <PhotoManagerStage {...p} />,
    extra: [{ name: "count", kind: "number", default: "2", description: "Rooms (photo groups), 1–3." }],
    skip: ["accept"],
    stageClassName: wide(52),
    code: (attrs) => tag("PhotoManager", drop(attrs, "count"), "groups={groups} onGroupsChange={setGroups} coverId={cover} onCoverChange={setCover} onUpload={upload}"),
  },
  "price-range": {
    render: (p) => <PriceRangeStage {...p} />,
    extra: [
      { name: "distribution", kind: "boolean", default: true, description: "A histogram of prices above the slider." },
      { name: "resultCount", kind: "number", default: "124", description: "Results in the range. Empty leaves it out." },
    ],
    override: { currency: { default: "EUR" } },
    stageClassName: field,
    code: (attrs, v) =>
      tag("PriceRange", drop(attrs, "distribution"), `aria-label="Price per night" min={0} max={500} step={10} value={range} onValueChange={setRange}${v.distribution ? " distribution={histogram}" : ""}`),
  },
  price: {
    render: (p) => <Price {...pick(p, "unit")} amount={num(p.amount, 420)} unit={p.unit ? { amount: 21, per: "100 g" } : undefined} />,
    extra: [{ name: "unit", kind: "boolean", default: false, description: "unit: a unit price, €21 per 100 g." }],
    override: { amount: { default: "420" }, size: { default: "lg" } },
    skip: ["locale"],
    code: (attrs, v) => tag("Price", drop(attrs, "unit"), v.unit ? 'unit={{ amount: 21, per: "100 g" }}' : ""),
  },
  "pricing-rules-editor": {
    render: (p) => <PricingStage {...p} />,
    extra: [
      { name: "weekend", kind: "boolean", default: true, description: "Starts with a weekend price." },
      { name: "lastMinute", kind: "boolean", default: true, description: "Starts with a last-minute discount." },
    ],
    stageClassName: wide(64),
    code: () => '<PricingRulesEditor value={rules} onValueChange={setRules} currency="EUR" />',
  },
  "process-tracker": {
    render: (p) => {
      const flow = processFlows[text(p.flow) || "food"] ?? processFlows.food!;
      const complete = p.complete === true;
      return (
        <ProcessTracker
          {...pick(p, "flow", "exception", "eta", "headline", "complete", "current")}
          stages={flow.stages}
          current={complete ? undefined : flow.current}
          complete={complete}
          headline={text(p.headline) || flow.headline}
          exception={p.exception && !complete ? flow.exception : undefined}
          eta={p.eta && !complete ? { from: flow.eta, confidence: "estimated" } : undefined}
        />
      );
    },
    extra: [
      { name: "flow", kind: "select", options: ["food", "review", "repair", "return"], default: "food", description: "stages: a food order, an identity review, a repair or a return." },
      { name: "headline", kind: "text", default: "", description: "Empty uses the flow's own headline." },
      { name: "eta", kind: "boolean", default: true, description: "eta: when it should be done." },
      { name: "exception", kind: "boolean", default: false, description: "exception: what went wrong in this flow." },
      { name: "complete", kind: "boolean", default: false },
    ],
    skip: ["current", "headlineText", "locale"],
    stageClassName: wide(36),
    code: (attrs, v) => {
      const flow = processFlows[text(v.flow) || "food"] ?? processFlows.food!;
      return tag(
        "ProcessTracker",
        drop(attrs, "flow", "eta", "exception", "complete", "headline"),
        [
          `stages={${text(v.flow) || "food"}Stages}`,
          v.complete ? "complete" : `current="${flow.current}"`,
          `headline=${JSON.stringify(text(v.headline) || flow.headline)}`,
          v.eta && !v.complete ? 'eta={{ from: eta, confidence: "estimated" }}' : "",
          v.exception && !v.complete ? "exception={exception}" : "",
        ]
          .filter(Boolean)
          .join(" "),
      );
    },
  },
  "product-card": {
    render: (p) => <DemoProductCard p={p} />,
    extra: [
      { name: "title", kind: "text", default: "Meridian Field Watch 38", description: "ProductCardTitle." },
      { name: "badge", kind: "boolean", default: true, description: "ProductCardBadge (vertical, horizontal)." },
      { name: "sale", kind: "boolean", default: false, description: "On sale: a sale badge and a struck-out price." },
      { name: "secondImage", kind: "boolean", default: true, description: 'A second ProductCardImage layer="secondary", shown on hover.' },
      { name: "wishlist", kind: "boolean", default: true, description: "A WishlistButton in ProductCardCorner." },
      { name: "quickAdd", kind: "boolean", default: true, description: "ProductCardActions with an AddToCartButton." },
      { name: "rating", kind: "boolean", default: true, description: "ProductCardRating." },
      { name: "swatches", kind: "boolean", default: true, description: "ProductCardSwatches (vertical)." },
    ],
    skip: ["asChild"],
    stageClassName: wide(32),
    code: (attrs, v) => {
      const variant = text(v.variant) || "vertical";
      const lines = [
        "  <ProductCardMedia>",
        '    <ProductCardImage src={watch.front} alt="Field watch with a cream dial" />',
        v.secondImage && variant !== "compact" ? '    <ProductCardImage layer="secondary" src={watch.back} alt="" />' : "",
        v.badge && variant !== "compact" ? `    <ProductCardBadges><ProductCardBadge kind="${v.sale ? "sale" : "new"}">${v.sale ? "−12%" : "New"}</ProductCardBadge></ProductCardBadges>` : "",
        v.wishlist && variant === "vertical" ? `    <ProductCardCorner><WishlistButton productName=${JSON.stringify(v.title)} /></ProductCardCorner>` : "",
        v.quickAdd && variant === "vertical" ? '    <ProductCardActions overlay><AddToCartButton size="sm" onAdd={add}>Quick add</AddToCartButton></ProductCardActions>' : "",
        "  </ProductCardMedia>",
        "  <ProductCardBody>",
        variant !== "compact" ? "    <ProductCardEyebrow>Timekeeping</ProductCardEyebrow>" : "",
        `    <ProductCardTitle href="/watch">${text(v.title)}</ProductCardTitle>`,
        variant === "horizontal" ? "    <ProductCardDescription>Hand-wound, 38 mm steel</ProductCardDescription>" : "",
        v.rating && variant !== "compact" ? "    <ProductCardRating value={4.7} count={128} />" : "",
        `    <ProductCardPrice><Price amount={420}${v.sale ? " compareAt={480}" : ""} currency="EUR" /></ProductCardPrice>`,
        v.swatches && variant === "vertical" ? "    <ProductCardSwatches colors={dials} max={4} />" : "",
        v.quickAdd && variant === "horizontal" ? '    <ProductCardActions><AddToCartButton size="sm" onAdd={add} /></ProductCardActions>' : "",
        "  </ProductCardBody>",
      ].filter(Boolean);
      return `<${join("ProductCard", drop(attrs, "title", "badge", "sale", "secondImage", "wishlist", "quickAdd", "rating", "swatches"))}>\n${lines.join("\n")}\n</ProductCard>`;
    },
  },
  "product-carousel": {
    render: (p) => (
      <ProductCarousel {...pick(p, "count", "title")} title={text(p.title) || undefined}>
        {Array.from({ length: clamp(p.count, 8, 1, 12) }, (_, i) => (
          <ProductCarouselItem key={i} index={i}>
            <ShelfCard index={i} />
          </ProductCarouselItem>
        ))}
      </ProductCarousel>
    ),
    extra: [
      { name: "title", kind: "text", default: "You may also like" },
      { name: "count", kind: "number", default: "8", description: "Products on the shelf (1–12)." },
    ],
    nodes: {
      action: (
        <a href="#shop" className="text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground">
          Shop all
        </a>
      ),
    },
    nodeCode: { action: '<a href="/shop">Shop all</a>' },
    skip: ["perView"],
    stageClassName: wide(60),
    code: (attrs) =>
      `<${join("ProductCarousel", drop(attrs, "count"))}>\n  {products.map((product, i) => (\n    <ProductCarouselItem key={product.id} index={i}>\n      <ProductCard>…</ProductCard>\n    </ProductCarouselItem>\n  ))}\n</ProductCarousel>`,
  },
  "product-gallery": {
    render: (p) => (
      <ProductGallery
        {...pick(p, "count")}
        images={Array.from({ length: clamp(p.count, 4, 1, 6) }, (_, i) => ({ src: photo(`watch-${i}`, 800, 1000), alt: `Field watch, view ${i + 1}` }))}
      />
    ),
    extra: [{ name: "count", kind: "number", default: "4", description: "Images (1–6)." }],
    override: { label: { default: "Meridian Field Watch images" } },
    stageClassName: wide(30),
    code: (attrs) => tag("ProductGallery", drop(attrs, "count"), "images={images}"),
  },
  "product-grid": {
    render: (p) => {
      const columns = text(p.columns);
      const grid = { ...pick(p, "count", "header", "empty", "columns"), columns: columns && columns !== "auto" ? Number(columns) : columns || undefined } as ComponentProps<typeof ProductGrid>;
      const count = clamp(p.count, 6, 1, 8);
      return (
        <div className="grid gap-6">
          {p.header ? (
            <ProductGridHeader count={p.empty ? 0 : p.loading ? undefined : count}>
              <SortSelect defaultValue="featured" icon={<ArrowUpDown {...lucide} />} />
            </ProductGridHeader>
          ) : null}
          {p.empty ? (
            <ProductGridEmpty icon={<Search {...lucide} />} action={<Button variant="outline">Clear filters</Button>} />
          ) : (
            <ProductGrid {...grid}>
              {p.loading ? (
                <ProductGridSkeleton count={count} />
              ) : (
                products.slice(0, count).map((pr, i) => (
                  <ProductGridItem key={pr.id}>
                    <ShelfCard index={i} />
                  </ProductGridItem>
                ))
              )}
            </ProductGrid>
          )}
        </div>
      );
    },
    extra: [
      { name: "count", kind: "number", default: "6", description: "Products (1–8)." },
      { name: "header", kind: "boolean", default: true, description: "ProductGridHeader with the count and a SortSelect." },
      { name: "empty", kind: "boolean", default: false, description: "ProductGridEmpty instead of the grid." },
    ],
    override: { minItemWidth: { default: "12rem" } },
    stageClassName: wide(60),
    code: (attrs, v) =>
      `${v.header ? "<ProductGridHeader count={products.length}>\n  <SortSelect value={sort} onValueChange={setSort} />\n</ProductGridHeader>\n" : ""}${
        v.empty
          ? '<ProductGridEmpty icon={<Search />} action={<Button variant="outline">Clear filters</Button>} />'
          : `<${join("ProductGrid", drop(attrs, "count", "header", "empty").replace(/columns="(\d)"/, "columns={$1}"))}>\n  ${
              v.loading ? "<ProductGridSkeleton count={6} />" : "{products.map((product) => (\n    <ProductGridItem key={product.id}>\n      <ProductCard>…</ProductCard>\n    </ProductGridItem>\n  ))}"
            }\n</ProductGrid>`
      }`,
  },
  "promo-banner": {
    render: (p) => (
      <PromoBanner {...pick(p, "eyebrow", "message", "code", "action", "dismiss")}>
        <PromoBannerContent>
          {p.eyebrow ? <PromoBannerEyebrow>{text(p.eyebrow)}</PromoBannerEyebrow> : null}
          {text(p.message)}
        </PromoBannerContent>
        {p.code ? <PromoBannerCode code="LEDGER10" /> : null}
        {p.action ? <PromoBannerAction href="#shipping">Details</PromoBannerAction> : null}
        {p.dismiss ? <PromoBannerDismiss onClick={() => undefined} /> : null}
      </PromoBanner>
    ),
    extra: [
      { name: "eyebrow", kind: "text", default: "Winter dispatch", description: "PromoBannerEyebrow. Empty leaves it out." },
      { name: "message", kind: "text", default: "Free shipping on orders over €80, until 31 December.", description: "PromoBannerContent." },
      { name: "code", kind: "boolean", default: false, description: "PromoBannerCode: a code to copy." },
      { name: "action", kind: "boolean", default: true, description: "PromoBannerAction: a link." },
      { name: "dismiss", kind: "boolean", default: true, description: "PromoBannerDismiss." },
    ],
    nodes: { icon: <Truck {...lucide} /> },
    nodeCode: { icon: "<Truck />" },
    stageClassName: wide(48),
    code: (attrs, v) =>
      `<${join("PromoBanner", drop(attrs, "eyebrow", "message", "code", "action", "dismiss"))}>\n  <PromoBannerContent>${v.eyebrow ? `\n    <PromoBannerEyebrow>${text(v.eyebrow)}</PromoBannerEyebrow>` : ""}\n    ${text(v.message)}\n  </PromoBannerContent>${v.code ? '\n  <PromoBannerCode code="LEDGER10" />' : ""}${v.action ? '\n  <PromoBannerAction href="/shipping">Details</PromoBannerAction>' : ""}${v.dismiss ? "\n  <PromoBannerDismiss onClick={hide} />" : ""}\n</PromoBanner>`,
  },
  "quantity-input": {
    render: (p) => <QuantityInput {...pick(p, "removable")} onRemove={p.removable ? () => undefined : undefined} />,
    extra: [
      { name: "defaultValue", kind: "number", default: "2" },
      { name: "removable", kind: "boolean", default: false, description: "onRemove: at the minimum, − becomes remove." },
    ],
    nodes: { decrementIcon: <Minus {...lucide} />, incrementIcon: <Plus {...lucide} />, removeIcon: <X {...lucide} /> },
    nodeCode: { decrementIcon: "<Minus />", incrementIcon: "<Plus />", removeIcon: "<X />" },
    override: { max: { default: "5" }, itemName: { default: "Ledger Notebook" } },
    skip: ["name"],
    code: (attrs, v) => tag("QuantityInput", drop(attrs, "removable"), v.removable ? "onRemove={remove}" : ""),
  },
  "reservation-card": {
    render: (p) => {
      const host = p.perspective === "host";
      const status = (text(p.status) || "upcoming") as ReservationStatus;
      return (
        <ReservationCard
          {...pick(p, "title", "location", "status", "image", "actions", "person")}
          title={text(p.title)}
          location={text(p.location) || undefined}
          image={p.image ? photo("casa-azul-0", 400, 400) : undefined}
          checkIn={d(5, 15)}
          checkOut={d(5, 20)}
          guests="2 guests · 1 pet"
          status={status}
          currency="EUR"
          host={p.person && !host ? { name: "Marta Ruiz", avatar: photo("marta", 80, 80) } : undefined}
          guest={p.person && host ? { name: "Aiko Sato", avatar: photo("aiko", 80, 80) } : undefined}
          actions={
            p.actions ? (
              host ? (
                <>
                  <Button size="sm">Accept</Button>
                  <Button size="sm" variant="outline">
                    Decline
                  </Button>
                </>
              ) : (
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
              )
            ) : undefined
          }
        />
      );
    },
    extra: [
      { name: "title", kind: "text", default: "Casa Azul" },
      { name: "location", kind: "text", default: "Sóller, Mallorca" },
      { name: "status", kind: "select", options: statuses, default: "upcoming" },
      { name: "image", kind: "boolean", default: true, description: "A photo of the place." },
      { name: "person", kind: "boolean", default: true, description: "host (guest view) or guest (host view)." },
      { name: "actions", kind: "boolean", default: true, description: "Buttons for the next step." },
    ],
    override: { code: { default: "HMX4RT2Q9P" }, amount: { default: "812" }, href: { default: "#trip" } },
    stageClassName: wide(40),
    code: (attrs, v) =>
      tag(
        "ReservationCard",
        drop(attrs, "image", "person", "actions"),
        [
          v.image ? "image={photo}" : "",
          'checkIn={new Date(2027, 4, 15)} checkOut={new Date(2027, 4, 20)} guests="2 guests · 1 pet" currency="EUR"',
          v.person ? (v.perspective === "host" ? 'guest={{ name: "Aiko Sato" }}' : 'host={{ name: "Marta Ruiz" }}') : "",
          v.actions ? "actions={actions}" : "",
        ]
          .filter(Boolean)
          .join(" "),
      ),
  },
  "reservation-detail": {
    render: (p) => {
      const checkIn = new Date(Date.UTC(2027, 4, 15, 15));
      const checkOut = new Date(Date.UTC(2027, 4, 20, 11));
      return (
        <ReservationDetail>
          <ReservationDetailHeader headingAs="h2" title={text(p.title)} subtitle="Sóller, Mallorca · 5 nights · 2 guests" status={(text(p.status) || "upcoming") as ReservationStatus} code="HMX4RT2Q9P" />
          <ReservationDetailItinerary checkIn={checkIn} checkOut={checkOut} />
          {p.host ? (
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
          ) : null}
          {p.address ? (
            <ReservationDetailSection title="Where you'll be" icon={<MapPin {...lucide} />}>
              <ReservationDetailAddress
                revealed={p.revealed === true}
                hiddenHint="It unlocks 48 hours before check-in."
                address="Carrer de la Lluna 14, 07100 Sóller"
                map={<LocationMap position={{ lat: 39.766, lng: 2.715 }} approximate={p.revealed !== true} interactive={false} ratio={2} />}
              />
            </ReservationDetailSection>
          ) : null}
          {p.instructions ? (
            <ReservationDetailSection title="Checking in" icon={<Key {...lucide} />}>
              <ReservationDetailInstructions
                steps={[
                  { id: "park", title: "Park on Carrer de la Lluna", description: "Free spaces after 20:00. The blue zone is paid before.", icon: <Car {...lucide} /> },
                  { id: "box", title: "Open the key box by the green door", description: "Code 4812, then press the lever down." },
                  { id: "door", title: "Let yourself in", description: "The top lock only. The bottom one stays open." },
                ]}
              />
            </ReservationDetailSection>
          ) : null}
          {p.receipt ? (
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
          ) : null}
          <ReservationDetailActions>
            <Button variant="outline">Change reservation</Button>
            <ReservationCancelDialog trigger={<Button variant="ghost">Cancel reservation</Button>} total={812} refund={812} currency="EUR" onConfirm={() => wait(800)} />
          </ReservationDetailActions>
        </ReservationDetail>
      );
    },
    extra: [
      { name: "title", kind: "text", default: "Your stay at Casa Azul", description: "ReservationDetailHeader title." },
      { name: "status", kind: "select", options: statuses, default: "upcoming", description: "ReservationDetailHeader status." },
      { name: "host", kind: "boolean", default: true, description: "ReservationDetailHost." },
      { name: "address", kind: "boolean", default: true, description: "A section with ReservationDetailAddress and a map." },
      { name: "revealed", kind: "boolean", default: false, description: "ReservationDetailAddress revealed: the exact address." },
      { name: "instructions", kind: "boolean", default: true, description: "A section with ReservationDetailInstructions." },
      { name: "receipt", kind: "boolean", default: true, description: "A section with ReservationDetailReceipt." },
    ],
    skip: ["code"],
    stageClassName: wide(40),
    code: (_attrs, v) =>
      [
        "<ReservationDetail>",
        `  <ReservationDetailHeader headingAs="h2" title=${JSON.stringify(v.title)} subtitle="Sóller, Mallorca · 5 nights · 2 guests" status="${text(v.status)}" code="HMX4RT2Q9P" />`,
        "  <ReservationDetailItinerary checkIn={checkIn} checkOut={checkOut} />",
        v.host ? '  <ReservationDetailHost person={{ name: "Marta Ruiz" }} meta="Superhost · replies within an hour" actions={messageButton} />' : "",
        v.address
          ? `  <ReservationDetailSection title="Where you'll be" icon={<MapPin />}>\n    <ReservationDetailAddress${v.revealed ? "" : " revealed={false}"} address="Carrer de la Lluna 14, 07100 Sóller" map={<LocationMap position={position} />} />\n  </ReservationDetailSection>`
          : "",
        v.instructions ? '  <ReservationDetailSection title="Checking in" icon={<Key />}>\n    <ReservationDetailInstructions steps={steps} />\n  </ReservationDetailSection>' : "",
        v.receipt ? '  <ReservationDetailSection title="Payment">\n    <ReservationDetailReceipt currency="EUR" lines={lines} paidWith="Paid with Visa •••• 4242" />\n  </ReservationDetailSection>' : "",
        "  <ReservationDetailActions>",
        '    <Button variant="outline">Change reservation</Button>',
        '    <ReservationCancelDialog trigger={<Button variant="ghost">Cancel reservation</Button>} total={812} refund={812} currency="EUR" onConfirm={cancel} />',
        "  </ReservationDetailActions>",
        "</ReservationDetail>",
      ]
        .filter(Boolean)
        .join("\n"),
  },
  "search-bar-booking": {
    render: (p) => <SearchBarStage {...p} />,
    extra: [
      { name: "prefilled", kind: "boolean", default: false, description: "A destination, dates and guests already chosen." },
      { name: "collapsed", kind: "boolean", default: false, description: "The compact bar shown after scrolling." },
    ],
    nodes: { searchIcon: <Sparkles {...lucide} /> },
    nodeCode: { searchIcon: "<Sparkles />" },
    stageClassName: wide(52),
    code: (attrs, v) =>
      tag(
        "SearchBarBooking",
        drop(attrs, "prefilled", "collapsed"),
        `value={search} onValueChange={setSearch} destinations={destinations}${v.collapsed ? " collapsed={collapsed} onCollapsedChange={setCollapsed}" : ""} onSearch={runSearch}`,
      ),
  },
  "sort-select": {
    render: (p) => <SortSelect {...p} />,
    extra: [{ name: "defaultValue", kind: "select", options: ["featured", "newest", "price-asc", "price-desc", "rating"], default: "featured" }],
    nodes: { icon: <ArrowUpDown {...lucide} /> },
    nodeCode: { icon: "<ArrowUpDown />" },
  },
  "stock-indicator": {
    render: (p) => <StockIndicator {...pick(p, "children")}>{text(p.children) || undefined}</StockIndicator>,
    extra: [{ name: "children", kind: "text", default: "", description: "Custom text, such as “Pre-order · ships 12 January”. Empty uses the status label." }],
    nodes: { icon: <Package {...lucide} /> },
    nodeCode: { icon: "<Package />" },
    override: { quantity: { default: "3" } },
  },
  "variant-picker": {
    render: (p) => {
      const type = text(p.type) || "chip";
      const aside = p.aside ? (
        <a href="#size-guide" className="underline decoration-border underline-offset-4 hover:decoration-foreground">
          Size guide
        </a>
      ) : undefined;
      const rest = pick(p, "unavailable", "aside", "label");
      if (type === "swatch") {
        return (
          <VariantPicker {...rest} label={text(p.label) || "Dial"} defaultValue="bone" aside={aside}>
            <VariantOption value="bone" label="Bone" swatch="#ece6da" />
            <VariantOption value="ink" label="Ink" swatch="#26241f" />
            <VariantOption value="moss" label="Moss" swatch="#6f7660" />
            <VariantOption value="brass" label="Brass" swatch="#a9844b" unavailable={p.unavailable === true} />
          </VariantPicker>
        );
      }
      if (type === "image") {
        return (
          <VariantPicker {...rest} label={text(p.label) || "Strap"} defaultValue="canvas" aside={aside}>
            <VariantOption value="canvas" label="Canvas" image={photo("strap-canvas", 200, 200)} />
            <VariantOption value="leather" label="Leather" image={photo("strap-leather", 200, 200)} />
            <VariantOption value="steel" label="Steel" image={photo("strap-steel", 200, 200)} unavailable={p.unavailable === true} />
          </VariantPicker>
        );
      }
      return (
        <VariantPicker {...rest} label={text(p.label) || "Case"} defaultValue="38" aside={aside}>
          <VariantOption value="36" label="36 mm" unavailable={p.unavailable === true} />
          <VariantOption value="38" label="38 mm" />
          <VariantOption value="40" label="40 mm" />
          <VariantOption value="42" label="42 mm" />
          <VariantOption value="44" label="44 mm" disabled />
        </VariantPicker>
      );
    },
    extra: [{ name: "unavailable", kind: "boolean", default: true, description: "VariantOption unavailable: out of stock, still selectable." }],
    nodes: { aside: "Size guide" },
    nodeCode: { aside: '<a href="/size-guide">Size guide</a>' },
    override: { label: { default: "", description: "The group's label. Empty uses one that suits the type (Case, Dial, Strap)." } },
    stageClassName: wide(24),
    code: (attrs, v) => {
      const type = text(v.type) || "chip";
      const label = text(v.label) || (type === "swatch" ? "Dial" : type === "image" ? "Strap" : "Case");
      const un = v.unavailable ? " unavailable" : "";
      const options =
        type === "swatch"
          ? ['value="bone" label="Bone" swatch="#ece6da"', 'value="ink" label="Ink" swatch="#26241f"', 'value="moss" label="Moss" swatch="#6f7660"', `value="brass" label="Brass" swatch="#a9844b"${un}`]
          : type === "image"
            ? ['value="canvas" label="Canvas" image={canvas}', 'value="leather" label="Leather" image={leather}', `value="steel" label="Steel" image={steel}${un}`]
            : [`value="36" label="36 mm"${un}`, 'value="38" label="38 mm"', 'value="40" label="40 mm"', 'value="42" label="42 mm"', 'value="44" label="44 mm" disabled'];
      const defaultValue = type === "swatch" ? "bone" : type === "image" ? "canvas" : "38";
      return `<${join("VariantPicker", ensure(drop(attrs, "unavailable", "label"), `label="${label}"`, `defaultValue="${defaultValue}"`))}>\n${options.map((o) => `  <VariantOption ${o} />`).join("\n")}\n</VariantPicker>`;
    },
  },
  "wishlist-button": {
    render: (p) => <WishlistButton {...p} />,
    extra: [{ name: "defaultPressed", kind: "boolean", default: false, description: "Starts saved." }],
    nodes: { icon: <Sparkles {...lucide} /> },
    nodeCode: { icon: "<Sparkles />" },
    override: { productName: { default: "Brass Loupe 10×" } },
  },
};
