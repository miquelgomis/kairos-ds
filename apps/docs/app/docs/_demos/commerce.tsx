"use client";

import {
  ActiveFilters,
  AddToCartButton,
  AddressForm,
  Button,
  CardCvcInput,
  CardExpiryInput,
  CardField,
  CardholderNameInput,
  CardNumberInput,
  Cart,
  CartEmpty,
  CartItem,
  CartItemImage,
  CartItemInfo,
  CartItemPrice,
  CartItemQuantity,
  CartItemRemove,
  CartItemRemoved,
  CartItemTitle,
  CartItemVariant,
  CartList,
  CartSheet,
  CartSheetBody,
  CartSheetClose,
  CartSheetContent,
  CartSheetFooter,
  CartSheetTrigger,
  CartShippingProgress,
  CartSubtotal,
  CheckoutSteps,
  DeliveryEstimate,
  Field,
  FieldLabel,
  FilterGroup,
  FilterOption,
  FilterPanel,
  FilterPriceRange,
  FilterSheet,
  formatPrice,
  OrderSummary,
  OrderSummaryItem,
  OrderSummaryItems,
  OrderSummaryRow,
  OrderSummaryRows,
  OrderSummaryTitle,
  PaymentMethodCardOption,
  PaymentMethodGlyph,
  PaymentMethodOption,
  PaymentMethodPicker,
  Price,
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
  Review,
  ReviewAuthor,
  ReviewBody,
  ReviewDate,
  ReviewHeader,
  ReviewHelpful,
  ReviewList,
  ReviewMeta,
  ReviewRating,
  ReviewSummary,
  ReviewTitle,
  ReviewVerified,
  SortSelect,
  StockIndicator,
  VariantOption,
  VariantPicker,
  WishlistButton,
  type CardChange,
} from "@kairos-ds/ui";
import {
  ArrowUpDownIcon,
  BookmarkIcon,
  CalendarClockIcon,
  ClockIcon,
  GiftIcon,
  PenLineIcon,
  SearchXIcon,
  ShoppingBagIcon,
  TruckIcon,
  XIcon,
  ZapIcon,
} from "lucide-react";
import { useMemo, useState, type ComponentType } from "react";

/* -------------------------------------------------------------------------- */
/* A small store: Meridian Instruments. Product "photographs" are drawn here    */
/* as SVG data URIs, so the demos need no network and no stock imagery.         */
/* -------------------------------------------------------------------------- */

type Art = "watch" | "watch-back" | "notebook" | "notebook-open" | "loupe" | "divider" | "pencil" | "rule";

const paper = { bone: "#ece6da", sand: "#dcd3c2", slate: "#c9ccca", ink: "#26241f", brass: "#a9844b", moss: "#6f7660" } as const;

function art(kind: Art, bg: string = paper.bone, ink: string = paper.ink): string {
  const s = `stroke="${ink}" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`;
  const shadow = `<ellipse cx="200" cy="420" rx="120" ry="14" fill="${ink}" opacity=".08"/>`;
  const drawings: Record<Art, string> = {
    watch: `${shadow}<rect x="170" y="70" width="60" height="70" rx="8" ${s}/><rect x="170" y="360" width="60" height="70" rx="8" ${s}/><circle cx="200" cy="250" r="112" fill="${bg}" ${s} stroke-width="3"/><circle cx="200" cy="250" r="96" ${s} opacity=".5"/>${Array.from({ length: 12 }, (_, i) => `<line x1="200" y1="${162}" x2="200" y2="${i % 3 ? 172 : 180}" ${s} transform="rotate(${i * 30} 200 250)"/>`).join("")}<line x1="200" y1="250" x2="200" y2="185" ${s} stroke-width="4" transform="rotate(-40 200 250)"/><line x1="200" y1="250" x2="200" y2="168" ${s} stroke-width="2.5" transform="rotate(64 200 250)"/><circle cx="200" cy="250" r="5" fill="${ink}"/><rect x="310" y="240" width="14" height="20" rx="3" ${s}/>`,
    "watch-back": `${shadow}<circle cx="200" cy="250" r="112" fill="${bg}" ${s} stroke-width="3"/>${Array.from({ length: 6 }, (_, i) => `<circle cx="${200 + 82 * Math.cos((i * Math.PI) / 3)}" cy="${250 + 82 * Math.sin((i * Math.PI) / 3)}" r="5" ${s}/>`).join("")}<circle cx="200" cy="250" r="54" ${s} opacity=".6"/><text x="200" y="256" text-anchor="middle" font-family="monospace" font-size="13" fill="${ink}" letter-spacing="2">MERIDIAN · 100M</text>`,
    notebook: `${shadow}<rect x="105" y="80" width="190" height="300" rx="10" fill="${bg}" ${s} stroke-width="3"/><line x1="265" y1="80" x2="265" y2="380" ${s} stroke-width="6" opacity=".7"/><rect x="140" y="140" width="90" height="34" rx="3" ${s} opacity=".6"/><line x1="152" y1="157" x2="218" y2="157" ${s} opacity=".5"/>`,
    "notebook-open": `${shadow}<path d="M200 110 C160 96 110 96 70 110 V370 C110 356 160 356 200 370 Z" fill="${bg}" ${s} stroke-width="3"/><path d="M200 110 C240 96 290 96 330 110 V370 C290 356 240 356 200 370 Z" fill="${bg}" ${s} stroke-width="3"/>${Array.from({ length: 9 }, (_, r) => Array.from({ length: 5 }, (_, c) => `<circle cx="${92 + c * 22}" cy="${140 + r * 24}" r="1.6" fill="${ink}" opacity=".45"/><circle cx="${222 + c * 22}" cy="${140 + r * 24}" r="1.6" fill="${ink}" opacity=".45"/>`).join("")).join("")}`,
    loupe: `${shadow}<circle cx="180" cy="220" r="92" fill="${bg}" ${s} stroke-width="3"/><circle cx="180" cy="220" r="74" ${s} opacity=".45"/><path d="M146 186 a48 48 0 0 1 40 -16" ${s} opacity=".5"/><line x1="246" y1="286" x2="330" y2="370" ${s} stroke-width="16"/><line x1="246" y1="286" x2="330" y2="370" stroke="${bg}" stroke-width="10" stroke-linecap="round"/>`,
    divider: `${shadow}<circle cx="200" cy="96" r="18" fill="${bg}" ${s} stroke-width="3"/><line x1="200" y1="114" x2="128" y2="400" ${s} stroke-width="5"/><line x1="200" y1="114" x2="272" y2="400" ${s} stroke-width="5"/><path d="M158 250 Q200 236 242 250" ${s}/>`,
    pencil: `${shadow}<g transform="rotate(-28 200 250)"><rect x="80" y="232" width="220" height="36" rx="4" fill="${bg}" ${s} stroke-width="3"/><path d="M300 232 L346 250 L300 268 Z" ${s} stroke-width="3"/><path d="M330 244 L346 250 L330 256" fill="${ink}"/><rect x="80" y="232" width="26" height="36" ${s} opacity=".6"/></g>`,
    rule: `${shadow}<g transform="rotate(-12 200 250)"><rect x="60" y="214" width="280" height="64" rx="4" fill="${bg}" ${s} stroke-width="3"/>${Array.from({ length: 27 }, (_, i) => `<line x1="${74 + i * 10}" y1="214" x2="${74 + i * 10}" y2="${214 + (i % 5 ? 12 : 22)}" ${s} stroke-width="1.5"/>`).join("")}</g>`,
  };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><rect width="400" height="500" fill="${bg}"/>${drawings[kind]}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(dedupeAttributes(svg))}`;
}

/**
 * SVG is XML: an attribute may appear once per element, or the whole image fails to decode.
 * The drawings combine a shared stroke style with per-shape overrides, so keep the override:
 * a real fill beats fill="none", an explicit stroke-width beats the default 2.
 */
function dedupeAttributes(svg: string): string {
  return svg.replace(/<([a-z]+)((?:\s+[a-z0-9:-]+="[^"]*")*)\s*(\/?)>/gi, (_tag, name: string, attrs: string, selfClose: string) => {
    const seen = new Map<string, string>();
    for (const [, key, value] of attrs.matchAll(/([a-z0-9:-]+)="([^"]*)"/gi)) {
      if (!key) continue;
      const prev = seen.get(key);
      if (prev === undefined) seen.set(key, value ?? "");
      else if (key === "fill") seen.set(key, prev === "none" ? (value ?? prev) : prev);
      else if (key === "stroke-width") seen.set(key, prev === "2" ? (value ?? prev) : prev);
      else seen.set(key, value ?? prev);
    }
    const out = [...seen].map(([k, v]) => `${k}="${v}"`).join(" ");
    return `<${name}${out ? ` ${out}` : ""}${selfClose ? "/" : ""}>`;
  });
}

interface Product {
  id: string;
  name: string;
  eyebrow: string;
  description: string;
  price: number;
  compareAt?: number;
  rating: number;
  reviews: number;
  image: string;
  alt: string;
  alternate: string;
  badge?: { kind: "new" | "sale" | "low-stock" | "sold-out"; text: string };
  colors?: { name: string; value: string }[];
  material: string;
}

const products: Product[] = [
  {
    id: "field-watch",
    name: "Meridian Field Watch 38",
    eyebrow: "Timekeeping",
    description: "Hand-wound, 38 mm steel",
    price: 420,
    rating: 4.7,
    reviews: 128,
    image: art("watch"),
    alt: "Field watch with a cream dial and black hands",
    alternate: art("watch-back", paper.sand),
    badge: { kind: "new", text: "New" },
    colors: [
      { name: "Bone dial", value: paper.bone },
      { name: "Ink dial", value: paper.ink },
      { name: "Moss dial", value: paper.moss },
    ],
    material: "Steel",
  },
  {
    id: "dot-notebook",
    name: "Ledger Notebook, Dot Grid",
    eyebrow: "Paper",
    description: "A5, 192 pages, lay-flat",
    price: 19.2,
    compareAt: 24,
    rating: 4.8,
    reviews: 412,
    image: art("notebook", paper.sand),
    alt: "Closed notebook with an elastic band and a blank label",
    alternate: art("notebook-open", paper.sand),
    badge: { kind: "sale", text: "−20%" },
    colors: [
      { name: "Sand", value: paper.sand },
      { name: "Slate", value: paper.slate },
      { name: "Ink", value: paper.ink },
      { name: "Moss", value: paper.moss },
      { name: "Brass", value: paper.brass },
      { name: "Bone", value: paper.bone },
      { name: "Oxblood", value: "#5b2a26" },
    ],
    material: "Paper",
  },
  {
    id: "brass-loupe",
    name: "Brass Loupe 10×",
    eyebrow: "Optics",
    description: "Folding, glass lens",
    price: 64,
    rating: 4.5,
    reviews: 32,
    image: art("loupe", paper.slate),
    alt: "Round brass loupe with a short handle",
    alternate: art("loupe", paper.bone),
    badge: { kind: "low-stock", text: "3 left" },
    material: "Brass",
  },
  {
    id: "dividers",
    name: "Drafting Dividers 150",
    eyebrow: "Drawing",
    description: "Fine-adjust, 150 mm",
    price: 48,
    rating: 4.3,
    reviews: 19,
    image: art("divider"),
    alt: "Pair of steel dividers, legs open",
    alternate: art("divider", paper.slate),
    material: "Steel",
  },
  {
    id: "pencil",
    name: "Graphite Pencil, HB",
    eyebrow: "Drawing",
    description: "Cedar, set of 6",
    price: 12,
    rating: 4.6,
    reviews: 88,
    image: art("pencil", paper.sand),
    alt: "Cedar pencil, sharpened",
    alternate: art("pencil", paper.bone),
    material: "Wood",
  },
  {
    id: "rule",
    name: "Steel Rule 300",
    eyebrow: "Measuring",
    description: "Etched, millimetre scale",
    price: 28,
    rating: 4.9,
    reviews: 57,
    image: art("rule", paper.slate),
    alt: "Steel ruler with etched graduations",
    alternate: art("rule", paper.bone),
    badge: { kind: "sold-out", text: "Sold out" },
    material: "Steel",
  },
];

const eur = { currency: "EUR", locale: "en-IE" } as const;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function DemoProductCard({ product, variant = "vertical" }: { product: Product; variant?: "vertical" | "horizontal" | "compact" }) {
  const soldOut = product.badge?.kind === "sold-out";
  return (
    <ProductCard variant={variant}>
      <ProductCardMedia>
        <ProductCardImage src={product.image} alt={product.alt} />
        {variant !== "compact" ? <ProductCardImage layer="secondary" src={product.alternate} alt="" /> : null}
        {product.badge && variant !== "compact" ? (
          <ProductCardBadges>
            <ProductCardBadge kind={product.badge.kind}>
              {product.badge.kind === "low-stock" ? <ClockIcon aria-hidden="true" strokeWidth={1.75} /> : null}
              {product.badge.text}
            </ProductCardBadge>
          </ProductCardBadges>
        ) : null}
        {variant === "vertical" ? (
          <ProductCardCorner>
            <WishlistButton productName={product.name} />
          </ProductCardCorner>
        ) : null}
        {variant === "vertical" && !soldOut ? (
          <ProductCardActions overlay>
            <AddToCartButton size="sm" productName={product.name} onAdd={() => wait(700)}>
              Quick add
            </AddToCartButton>
          </ProductCardActions>
        ) : null}
      </ProductCardMedia>
      <ProductCardBody>
        {variant !== "compact" ? <ProductCardEyebrow>{product.eyebrow}</ProductCardEyebrow> : null}
        <ProductCardTitle href={`#${product.id}`}>{product.name}</ProductCardTitle>
        {variant === "horizontal" ? <ProductCardDescription>{product.description}</ProductCardDescription> : null}
        {variant !== "compact" ? <ProductCardRating value={product.rating} count={product.reviews} /> : null}
        <ProductCardPrice>
          <Price amount={product.price} compareAt={product.compareAt} size={variant === "compact" ? "sm" : "md"} {...eur} />
        </ProductCardPrice>
        {variant === "vertical" && product.colors ? <ProductCardSwatches colors={product.colors} max={4} /> : null}
        {variant === "horizontal" ? (
          <ProductCardActions className="pt-2">
            <AddToCartButton size="sm" productName={product.name} soldOut={soldOut} onAdd={() => wait(700)} />
            <WishlistButton productName={product.name} variant="button" />
          </ProductCardActions>
        ) : null}
      </ProductCardBody>
    </ProductCard>
  );
}

/* -------------------------------------------------------------------------- */

function PriceDemo() {
  return (
    <dl className="grid gap-x-10 gap-y-5 sm:grid-cols-2">
      {[
        ["Regular", <Price key="a" amount={420} {...eur} size="lg" />],
        ["On sale", <Price key="b" amount={19.2} compareAt={24} showDiscount {...eur} size="lg" />],
        ["Range", <Price key="c" amount={40} maxAmount={120} currency="USD" locale="en-US" trimZeros size="lg" />],
        ["From", <Price key="d" amount={40} maxAmount={120} rangeDisplay="from" currency="GBP" locale="en-GB" size="lg" />],
        ["Unit price", <Price key="e" amount={12} unit={{ amount: 2, per: "pencil" }} {...eur} size="lg" />],
        ["Other locales", <Price key="f" amount={1234.5} currency="JPY" locale="ja-JP" size="lg" />],
      ].map(([label, node]) => (
        <div key={label as string} className="grid gap-1">
          <dt className="text-overline text-muted-foreground">{label}</dt>
          <dd>{node}</dd>
        </div>
      ))}
    </dl>
  );
}

function ProductCardDemo() {
  return (
    <div className="grid gap-10">
      <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-6">
        {products.slice(0, 3).map((p) => (
          <DemoProductCard key={p.id} product={p} />
        ))}
      </div>
      <div className="grid gap-8 md:grid-cols-[1.4fr_1fr]">
        <DemoProductCard product={products[0]!} variant="horizontal" />
        <div className="grid content-start gap-4">
          <p className="text-overline text-muted-foreground">Recently viewed</p>
          {products.slice(3, 6).map((p) => (
            <DemoProductCard key={p.id} product={p} variant="compact" />
          ))}
        </div>
      </div>
    </div>
  );
}

const watchImages = [
  { src: art("watch"), alt: "Field watch, front, cream dial" },
  { src: art("watch-back", paper.sand), alt: "Field watch, engraved caseback" },
  { src: art("watch", paper.slate), alt: "Field watch on a slate background" },
  { src: art("watch", paper.sand, paper.moss), alt: "Field watch with the moss dial" },
];

function ProductGalleryDemo() {
  return (
    <div className="grid gap-10 md:grid-cols-2">
      <ProductGallery images={watchImages} label="Meridian Field Watch images" />
      <ProductGallery images={watchImages} thumbnails="left" zoom="hover" label="Field watch, hover zoom" />
    </div>
  );
}

function VariantPickerDemo() {
  const [dial, setDial] = useState("bone");
  const [size, setSize] = useState("38");
  const stock: Record<string, number> = { "36": 0, "38": 14, "40": 3, "42": 9 };
  return (
    <div className="grid max-w-md gap-6">
      <VariantPicker label="Dial" type="swatch" value={dial} onValueChange={setDial}>
        <VariantOption value="bone" label="Bone" swatch={paper.bone} />
        <VariantOption value="ink" label="Ink" swatch={paper.ink} />
        <VariantOption value="moss" label="Moss" swatch={paper.moss} />
        <VariantOption value="brass" label="Brass" swatch={paper.brass} unavailable />
      </VariantPicker>
      <VariantPicker
        label="Case"
        value={size}
        onValueChange={setSize}
        aside={
          <a href="#size-guide" className="underline decoration-border underline-offset-4 hover:decoration-foreground">
            Size guide
          </a>
        }
      >
        {Object.entries(stock).map(([mm, q]) => (
          <VariantOption key={mm} value={mm} label={`${mm} mm`} unavailable={q === 0} />
        ))}
        <VariantOption value="44" label="44 mm" disabled />
      </VariantPicker>
      <StockIndicator quantity={stock[size]} variant="gauge" />
      <VariantPicker label="Engraving" defaultValue="none" size="sm">
        <VariantOption value="none" label="None" />
        <VariantOption value="initials" label="Initials">
          <PenLineIcon aria-hidden="true" strokeWidth={1.75} />
          Initials
        </VariantOption>
        <VariantOption value="gift" label="Gift message">
          <GiftIcon aria-hidden="true" strokeWidth={1.75} />
          Gift message
        </VariantOption>
      </VariantPicker>
      <VariantPicker label="Strap" type="image" defaultValue="canvas" size="sm">
        <VariantOption value="canvas" label="Canvas" image={art("notebook", paper.moss, paper.bone)} />
        <VariantOption value="leather" label="Leather" image={art("notebook", paper.brass, paper.ink)} />
        <VariantOption value="steel" label="Steel" image={art("rule", paper.slate)} />
      </VariantPicker>
    </div>
  );
}

function QuantityInputDemo() {
  const [qty, setQty] = useState(2);
  return (
    <div className="flex flex-wrap items-end gap-8">
      <Field>
        <FieldLabel>Quantity</FieldLabel>
        <QuantityInput value={qty} onValueChange={setQty} max={5} />
      </Field>
      <p className="text-body-sm text-muted-foreground">Limit 5 per order · {qty} selected</p>
      <QuantityInput size="sm" defaultValue={1} itemName="Ledger Notebook" onRemove={() => {}} removeIcon={<XIcon aria-hidden="true" strokeWidth={1.75} />} />
    </div>
  );
}

function AddToCartButtonDemo() {
  return (
    <div className="grid max-w-sm gap-4">
      <AddToCartButton productName="Meridian Field Watch 38" onAdd={() => wait(900)} className="w-full" icon={<ShoppingBagIcon aria-hidden="true" strokeWidth={1.75} />}>
        Add to cart · €420
      </AddToCartButton>
      <div className="flex flex-wrap gap-3">
        <AddToCartButton size="md" onAdd={() => wait(700).then(() => Promise.reject(new Error("Network")))} />
        <AddToCartButton size="md" soldOut />
      </div>
    </div>
  );
}

function WishlistButtonDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      <WishlistButton productName="Brass Loupe 10×" onMedia={false} />
      <WishlistButton productName="Brass Loupe 10×" variant="button" defaultPressed />
      <WishlistButton productName="Brass Loupe 10×" variant="button" icon={<BookmarkIcon aria-hidden="true" strokeWidth={1.75} />} labels={{ save: "Bookmark", saved: "Bookmarked" }} />
    </div>
  );
}

function StockIndicatorDemo() {
  return (
    <div className="grid gap-3">
      <StockIndicator quantity={24} />
      <StockIndicator quantity={3} />
      <StockIndicator quantity={0} />
      <StockIndicator status="preorder" icon={<CalendarClockIcon aria-hidden="true" strokeWidth={1.75} />}>Pre-order · ships 12 January</StockIndicator>
      <div className="mt-2 flex flex-wrap gap-6">
        <StockIndicator quantity={24} variant="gauge" />
        <StockIndicator quantity={6} variant="gauge" />
        <StockIndicator quantity={2} variant="gauge" />
      </div>
    </div>
  );
}

function DeliveryEstimateDemo() {
  const { from, to, express, cutoff } = useMemo(() => {
    const day = (n: number) => {
      const d = new Date();
      // noon, so a time-zone gap between server and browser never moves the day
      d.setHours(12, 0, 0, 0);
      d.setDate(d.getDate() + n);
      return d;
    };
    const c = new Date();
    c.setHours(c.getHours() + 3, c.getMinutes() + 12, 0, 0);
    return { from: day(2), to: day(4), express: day(1), cutoff: c };
  }, []);
  return (
    <div className="grid max-w-md gap-4">
      <DeliveryEstimate from={from} to={to} method="Standard" cost="Free" cutoff={cutoff} />
      <DeliveryEstimate from={express} method="Express" icon={<ZapIcon aria-hidden="true" strokeWidth={1.75} />} cost={<Price amount={9.5} {...eur} size="sm" />} />
    </div>
  );
}

function PromoBannerDemo() {
  const [shown, setShown] = useState(true);
  return (
    <div className="grid gap-6">
      {shown ? (
        <PromoBanner icon={<TruckIcon aria-hidden="true" strokeWidth={1.75} />}>
          <PromoBannerContent>
            <PromoBannerEyebrow>Winter dispatch</PromoBannerEyebrow>
            Free shipping on orders over €80, until 31 December.
          </PromoBannerContent>
          <PromoBannerAction href="#shipping">Details</PromoBannerAction>
          <PromoBannerDismiss onClick={() => setShown(false)} />
        </PromoBanner>
      ) : (
        <Button variant="outline" size="sm" className="w-fit" onClick={() => setShown(true)}>
          Show banner again
        </Button>
      )}
      <PromoBanner variant="inline" tone="inverted" label="First-order promotion">
        <PromoBannerContent>10% off your first notebook.</PromoBannerContent>
        <PromoBannerCode code="LEDGER10" />
      </PromoBanner>
    </div>
  );
}

interface Line {
  id: string;
  product: Product;
  variant: string;
  qty: number;
}

const initialLines: Line[] = [
  { id: "a", product: products[0]!, variant: "Bone dial · 38 mm", qty: 1 },
  { id: "b", product: products[1]!, variant: "Sand · A5", qty: 2 },
  { id: "c", product: products[2]!, variant: "10×", qty: 1 },
];

function useCart() {
  const [lines, setLines] = useState(initialLines);
  const [removed, setRemoved] = useState<{ line: Line; index: number } | null>(null);
  const subtotal = lines.reduce((sum, l) => sum + l.product.price * l.qty, 0);
  const count = lines.reduce((sum, l) => sum + l.qty, 0);
  const remove = (id: string) => {
    const index = lines.findIndex((l) => l.id === id);
    setRemoved({ line: lines[index]!, index });
    setLines(lines.filter((l) => l.id !== id));
  };
  const undo = () => {
    if (!removed) return;
    const next = [...lines];
    next.splice(removed.index, 0, removed.line);
    setLines(next);
    setRemoved(null);
  };
  const setQty = (id: string, qty: number) => setLines(lines.map((l) => (l.id === id ? { ...l, qty } : l)));
  return { lines, removed, subtotal, count, remove, undo, setQty, reset: () => setLines(initialLines) };
}

function CartLines({ cart }: { cart: ReturnType<typeof useCart> }) {
  const items = cart.lines.map((line) => (
    <CartItem key={line.id}>
      <CartItemImage src={line.product.image} />
      <CartItemInfo>
        <CartItemTitle href={`#${line.product.id}`}>{line.product.name}</CartItemTitle>
        <CartItemVariant>{line.variant}</CartItemVariant>
      </CartItemInfo>
      <CartItemPrice>
        <Price amount={line.product.price * line.qty} {...eur} size="sm" />
      </CartItemPrice>
      <CartItemQuantity value={line.qty} max={5} onValueChange={(q) => cart.setQty(line.id, q)} onRemove={() => cart.remove(line.id)} />
      <CartItemRemove onClick={() => cart.remove(line.id)} />
    </CartItem>
  ));
  if (cart.removed) {
    items.splice(
      Math.min(cart.removed.index, items.length),
      0,
      <CartItemRemoved key="removed" title={cart.removed.line.product.name} onUndo={cart.undo} />,
    );
  }
  return <CartList>{items}</CartList>;
}

function CartDemo() {
  const cart = useCart();
  return (
    <div className="max-w-lg">
      {cart.lines.length === 0 && !cart.removed ? (
        <CartEmpty action={<Button variant="outline" onClick={cart.reset}>Continue shopping</Button>} />
      ) : (
        <Cart>
          <CartShippingProgress amount={cart.subtotal} threshold={500} {...eur} />
          <CartLines cart={cart} />
          <CartSubtotal amount={cart.subtotal} itemCount={cart.count} {...eur} className="border-t border-border pt-4" />
          <Button size="lg" className="w-full">Checkout</Button>
        </Cart>
      )}
    </div>
  );
}

function CartSheetDemo() {
  const cart = useCart();
  return (
    <header className="flex items-center justify-between rounded-2xl border border-border bg-card py-2 ps-5 pe-2">
      <span className="font-display text-heading-4">Meridian</span>
      <CartSheet>
        <CartSheetTrigger count={cart.count} label="Cart" />
        <CartSheetContent count={cart.count}>
          <CartSheetBody>
            {cart.lines.length === 0 && !cart.removed ? <CartEmpty /> : <CartLines cart={cart} />}
          </CartSheetBody>
          {cart.lines.length > 0 ? (
            <CartSheetFooter>
              <CartShippingProgress amount={cart.subtotal} threshold={500} {...eur} />
              <CartSubtotal amount={cart.subtotal} itemCount={cart.count} {...eur} />
              <Button size="lg" className="w-full">Checkout</Button>
              <CartSheetClose asChild>
                <Button variant="ghost" className="w-full">Continue shopping</Button>
              </CartSheetClose>
            </CartSheetFooter>
          ) : null}
        </CartSheetContent>
      </CartSheet>
    </header>
  );
}

function totals(code?: string) {
  const subtotal = 420 + 19.2 * 2 + 64;
  const discount = code ? Math.round(subtotal * 10) / 100 : 0;
  const total = subtotal - discount;
  return { subtotal, discount, shipping: 0, total, vat: (total * 21) / 121 };
}

function SummaryCard({ code, setCode }: { code?: string; setCode: (c?: string) => void }) {
  const { subtotal, discount, shipping, total, vat } = totals(code);
  return (
    <OrderSummary {...eur}>
      <OrderSummaryTitle>Order summary</OrderSummaryTitle>
      <OrderSummaryItems>
        <OrderSummaryItem image={products[0]!.image} title={products[0]!.name} meta="Bone dial · 38 mm" amount={420} />
        <OrderSummaryItem image={products[1]!.image} title={products[1]!.name} meta="Sand · A5" quantity={2} amount={38.4} />
        <OrderSummaryItem image={products[2]!.image} title={products[2]!.name} meta="10×" amount={64} />
      </OrderSummaryItems>
      <OrderSummaryRows>
        <OrderSummaryRow label="Subtotal" amount={subtotal} />
        {code ? <OrderSummaryRow label={`Discount · ${code}`} amount={discount} kind="discount" /> : null}
        <OrderSummaryRow label="Shipping" amount={shipping} hint="Standard, 2–4 days" />
        <OrderSummaryRow label="Total" amount={total + shipping} kind="total" hint={`Includes ${new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }).format(vat)} VAT`} />
      </OrderSummaryRows>
      <PromoCodeField
        appliedCode={code}
        appliedDescription="10% off the order"
        onRemove={() => setCode(undefined)}
        onApply={async (c) => {
          await wait(600);
          if (c.toUpperCase() !== "LEDGER10") throw new Error(`“${c.toUpperCase()}” is not a valid code. Try LEDGER10.`);
          setCode("LEDGER10");
        }}
      />
    </OrderSummary>
  );
}

function OrderSummaryDemo() {
  const [code, setCode] = useState<string>();
  return (
    <div className="max-w-sm">
      <SummaryCard code={code} setCode={setCode} />
    </div>
  );
}

const checkoutSteps = [
  { id: "cart", label: "Cart", summary: "4 items" },
  { id: "shipping", label: "Shipping", summary: "Madrid, Standard" },
  { id: "payment", label: "Payment" },
  { id: "review", label: "Review" },
];

function CheckoutDemo() {
  const [step, setStep] = useState("shipping");
  const [code, setCode] = useState<string>();
  const [card, setCard] = useState<CardChange>();
  const [method, setMethod] = useState("card");
  const canPay = method !== "card" || card?.valid === true;
  return (
    <div className="grid gap-8">
      <CheckoutSteps steps={checkoutSteps} current={step} onStepChange={setStep} />
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_22rem]">
        <form className="grid gap-6" onSubmit={(e) => e.preventDefault()}>
          {step === "shipping" || step === "cart" ? (
            <>
              <AddressForm legend="Shipping address" defaultValue={{ country: "ES", city: "Madrid" }} hide={["company"]} />
              <Button size="lg" className="w-fit" onClick={() => setStep("payment")}>
                Continue to payment
              </Button>
            </>
          ) : null}
          {step === "payment" ? (
            <>
              <fieldset className="grid gap-3">
                <legend className="mb-1 text-heading-4">Payment</legend>
                <PaymentMethodPicker value={method} onValueChange={setMethod}>
                  <PaymentMethodCardOption value="card" onCardChange={setCard} />
                  <PaymentMethodOption
                    value="wallet"
                    title="Digital wallet"
                    description="Confirm on your phone after review."
                    icon={<PaymentMethodGlyph kind="wallet" />}
                  />
                  <PaymentMethodOption value="bank" title="Bank transfer" description="Ships when the transfer arrives." icon={<PaymentMethodGlyph kind="bank" />}>
                    <p className="text-body-sm text-muted-foreground">We email the account details after you place the order. Reserved for 5 days.</p>
                  </PaymentMethodOption>
                </PaymentMethodPicker>
              </fieldset>
              <p className="text-caption text-muted-foreground">
                Demo only. Real checkouts take card details in their payment provider&apos;s hosted fields.
              </p>
              <Button size="lg" className="w-fit" disabled={!canPay} onClick={() => setStep("review")}>
                Review order
              </Button>
            </>
          ) : null}
          {step === "review" ? (
            <div className="grid gap-4">
              <h3 className="text-heading-4">Review and pay</h3>
              <p className="text-body-sm text-muted-foreground">Arrives in 2–4 days at Calle de la Princesa 12, Madrid.</p>
              <Button size="lg" className="w-fit">
                {`Pay ${formatPrice(totals(code).total, eur)}`}
              </Button>
            </div>
          ) : null}
        </form>
        <SummaryCard code={code} setCode={setCode} />
      </div>
    </div>
  );
}

function AddressFormDemo() {
  const [value, setValue] = useState<Record<string, string>>({ country: "GB" });
  return (
    <div className="max-w-lg">
      <AddressForm
        value={value}
        onValueChange={(v) => setValue(v as Record<string, string>)}
        countries={["GB", "US", "CA", "ES", "FR", "DE", "IT", "JP", "AU"]}
        errors={value.postalCode && !/^[A-Za-z0-9 ]{5,8}$/.test(value.postalCode) && value.country === "GB" ? { postalCode: "Enter a full postcode, like SW1A 1AA." } : {}}
      />
    </div>
  );
}

function CardInputDemo() {
  const [status, setStatus] = useState<CardChange>();
  return (
    <div className="grid max-w-md gap-10">
      <div className="grid gap-2">
        <CardField onChange={setStatus} />
        <p className="text-caption text-muted-foreground">
          {status ? `${status.brand} · ${status.complete ? "complete" : "incomplete"} · ${status.valid ? "valid" : "not valid yet"}` : "Try 4242 4242 4242 4242 or 3782 822463 10005"}
        </p>
      </div>
      <CardField layout="stacked" withName label="Card details (stacked)" />
      <div className="grid gap-4">
        <p className="text-overline text-muted-foreground">Separate inputs</p>
        <Field>
          <FieldLabel>Name on card</FieldLabel>
          <CardholderNameInput />
        </Field>
        <Field>
          <FieldLabel>Card number</FieldLabel>
          <CardNumberInput />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field>
            <FieldLabel>Expiry</FieldLabel>
            <CardExpiryInput />
          </Field>
          <Field>
            <FieldLabel>Security code</FieldLabel>
            <CardCvcInput />
          </Field>
        </div>
      </div>
    </div>
  );
}

function PaymentMethodPickerDemo() {
  return (
    <div className="max-w-lg">
      <PaymentMethodPicker defaultValue="card">
        <PaymentMethodCardOption value="card" />
        <PaymentMethodOption value="wallet" title="Digital wallet" description="Confirm on your phone." icon={<PaymentMethodGlyph kind="wallet" />} />
        <PaymentMethodOption value="bank" title="Bank transfer" description="Ships when the transfer arrives." icon={<PaymentMethodGlyph kind="bank" />}>
          <p className="text-body-sm text-muted-foreground">Account details arrive by email.</p>
        </PaymentMethodOption>
        <PaymentMethodOption value="invoice" title="Invoice" description="Business accounts only." disabled />
      </PaymentMethodPicker>
    </div>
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
    ["steel", "Steel", 31],
    ["brass", "Brass", 12],
    ["paper", "Paper", 38],
    ["wood", "Wood", 9],
  ],
} as const;

function useFilters() {
  const [checked, setChecked] = useState<Record<string, boolean>>({ "material:brass": true });
  const [price, setPrice] = useState<[number, number]>([0, 500]);
  const active = [
    ...Object.entries(checked)
      .filter(([, v]) => v)
      .map(([id]) => {
        const [group, value] = id.split(":") as [keyof typeof facets, string];
        const label = facets[group].find(([v]) => v === value)?.[1] ?? value;
        return { id, label, group: group === "category" ? "Category" : "Material" };
      }),
    ...(price[0] > 0 || price[1] < 500 ? [{ id: "price", label: `€${price[0]}–€${price[1]}`, group: "Price" }] : []),
  ];
  const groups = (["category", "material"] as const).map((group) => (
    <FilterGroup
      key={group}
      title={group === "category" ? "Category" : "Material"}
      activeCount={facets[group].filter(([v]) => checked[`${group}:${v}`]).length}
      limit={group === "category" ? 5 : undefined}
    >
      {facets[group].map(([value, label, count]) => (
        <FilterOption
          key={value}
          label={label}
          count={count}
          icon={value === "gift" ? <GiftIcon aria-hidden="true" strokeWidth={1.75} /> : undefined}
          swatch={group === "material" ? ({ steel: paper.slate, brass: paper.brass, paper: paper.bone, wood: "#8a6a48" } as Record<string, string>)[value] : undefined}
          checked={Boolean(checked[`${group}:${value}`])}
          onCheckedChange={(v) => setChecked((c) => ({ ...c, [`${group}:${value}`]: v === true }))}
        />
      ))}
    </FilterGroup>
  ));
  const priceGroup = (
    <FilterGroup key="price" title="Price">
      <FilterPriceRange min={0} max={500} step={10} value={price} onValueChange={setPrice} {...eur} />
    </FilterGroup>
  );
  const remove = (id: string) => (id === "price" ? setPrice([0, 500]) : setChecked((c) => ({ ...c, [id]: false })));
  const clear = () => {
    setChecked({});
    setPrice([0, 500]);
  };
  return { groups: [...groups, priceGroup], active, remove, clear };
}

function FilterPanelDemo() {
  const f = useFilters();
  return (
    <div className="grid gap-6 md:grid-cols-[16rem_1fr]">
      <FilterPanel className="max-md:hidden">{f.groups}</FilterPanel>
      <div className="grid content-start gap-4">
        <div className="md:hidden">
          <FilterSheet activeCount={f.active.length} resultCount={24} onClearAll={f.clear}>
            {f.groups}
          </FilterSheet>
        </div>
        <ActiveFilters filters={f.active} onRemove={f.remove} onClearAll={f.clear} />
        <p className="text-body-sm text-muted-foreground">24 instruments match.</p>
      </div>
    </div>
  );
}

function SortSelectDemo() {
  const [sort, setSort] = useState("featured");
  return (
    <div className="flex items-center gap-4">
      <SortSelect value={sort} onValueChange={setSort} icon={<ArrowUpDownIcon aria-hidden="true" strokeWidth={1.75} />} />
      <span className="font-mono text-caption text-muted-foreground">sort={sort}</span>
    </div>
  );
}

function ProductGridDemo() {
  const [state, setState] = useState<"loaded" | "loading" | "empty">("loaded");
  const [sort, setSort] = useState("featured");
  const sorted = useMemo(() => {
    const list = [...products];
    if (sort === "price-asc") list.sort((a, b) => a.price - b.price);
    if (sort === "price-desc") list.sort((a, b) => b.price - a.price);
    if (sort === "rating") list.sort((a, b) => b.rating - a.rating);
    return list;
  }, [sort]);
  return (
    <div className="grid gap-6">
      <div className="flex gap-2">
        {(["loaded", "loading", "empty"] as const).map((s) => (
          <Button key={s} size="sm" variant={state === s ? "secondary" : "ghost"} aria-pressed={state === s} onClick={() => setState(s)}>
            {s[0]!.toUpperCase() + s.slice(1)}
          </Button>
        ))}
      </div>
      <ProductGridHeader count={state === "empty" ? 0 : state === "loading" ? undefined : products.length}>
        <SortSelect value={sort} onValueChange={setSort} />
      </ProductGridHeader>
      {state === "empty" ? (
        <ProductGridEmpty icon={<SearchXIcon aria-hidden="true" strokeWidth={1.75} />} action={<Button variant="outline" onClick={() => setState("loaded")}>Clear filters</Button>} />
      ) : (
        <ProductGrid loading={state === "loading"} minItemWidth="12rem">
          {state === "loading" ? (
            <ProductGridSkeleton count={6} />
          ) : (
            sorted.map((p) => (
              <ProductGridItem key={p.id}>
                <DemoProductCard product={p} />
              </ProductGridItem>
            ))
          )}
        </ProductGrid>
      )}
    </div>
  );
}

const reviews = [
  {
    id: 1,
    rating: 5,
    title: "Keeps time with the tide tables",
    body: ["Six weeks in, it runs four seconds fast a day. The lume is modest and honest; the crown is easy to wind with cold hands."],
    author: "Inés R.",
    date: new Date(2026, 10, 2),
    verified: true,
    yes: 24,
    no: 1,
  },
  {
    id: 2,
    rating: 4,
    title: "Smaller than the photos suggest",
    body: ["Beautifully made. At 38 mm it wears small on my wrist, which I have come to like. Strap is stiff for the first week."],
    author: "Tomás K.",
    date: new Date(2026, 9, 18),
    verified: true,
    yes: 11,
    no: 2,
  },
  {
    id: 3,
    rating: 3,
    title: "Lovely dial, slow shipping",
    body: ["The watch is lovely. It took nine days to arrive instead of four, and nobody told me why."],
    author: "Ade O.",
    date: new Date(2026, 8, 30),
    verified: false,
    yes: 3,
    no: 0,
  },
];

function ReviewListDemo() {
  const [stars, setStars] = useState<number>();
  const shown = stars ? reviews.filter((r) => r.rating === stars) : reviews;
  return (
    <div className="grid max-w-2xl gap-8">
      <ReviewSummary
        average={4.7}
        count={128}
        distribution={{ 5: 98, 4: 21, 3: 6, 2: 2, 1: 1 }}
        onSelect={(s: number) => setStars(stars === s ? undefined : s)}
        selected={stars}
      />
      <ReviewList>
        {shown.map((r) => (
          <Review key={r.id}>
            <ReviewHeader>
              <ReviewRating value={r.rating} />
              <ReviewTitle>{r.title}</ReviewTitle>
            </ReviewHeader>
            <ReviewBody>
              {r.body.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </ReviewBody>
            <ReviewMeta>
              <ReviewAuthor>{r.author}</ReviewAuthor>
              <span aria-hidden="true">·</span>
              <ReviewDate date={r.date} />
              {r.verified ? (
                <>
                  <span aria-hidden="true">·</span>
                  <ReviewVerified />
                </>
              ) : null}
            </ReviewMeta>
            <ReviewHelpful yes={r.yes} no={r.no} />
          </Review>
        ))}
      </ReviewList>
      {shown.length === 0 ? <p className="text-body-sm text-muted-foreground">No reviews with {stars} stars yet.</p> : null}
    </div>
  );
}

/** slug → demo for the commerce area. */
export const demos: Record<string, { Demo: ComponentType; timed?: boolean }> = {
  price: { Demo: PriceDemo },
  "product-card": { Demo: ProductCardDemo },
  "product-gallery": { Demo: ProductGalleryDemo },
  "variant-picker": { Demo: VariantPickerDemo },
  "quantity-input": { Demo: QuantityInputDemo },
  "add-to-cart-button": { Demo: AddToCartButtonDemo },
  "wishlist-button": { Demo: WishlistButtonDemo },
  "stock-indicator": { Demo: StockIndicatorDemo },
  "delivery-estimate": { Demo: DeliveryEstimateDemo },
  "promo-banner": { Demo: PromoBannerDemo },
  cart: { Demo: CartDemo },
  "cart-sheet": { Demo: CartSheetDemo },
  "order-summary": { Demo: OrderSummaryDemo },
  "checkout-steps": { Demo: CheckoutDemo },
  "address-form": { Demo: AddressFormDemo },
  "card-input": { Demo: CardInputDemo },
  "payment-method-picker": { Demo: PaymentMethodPickerDemo },
  "filter-panel": { Demo: FilterPanelDemo },
  "sort-select": { Demo: SortSelectDemo },
  "product-grid": { Demo: ProductGridDemo },
  "review-list": { Demo: ReviewListDemo },
};
