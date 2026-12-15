"use client";

import {
  AddToCartButton,
  Button,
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
  FilterGroup,
  FilterOption,
  FilterPanel,
  Footer,
  FooterBottom,
  FooterBrand,
  FooterColumn,
  FooterColumns,
  FooterCopyright,
  FooterLegal,
  FooterLink,
  FooterMain,
  MobileNav,
  MobileNavBody,
  MobileNavContent,
  MobileNavLink,
  MobileNavTrigger,
  Price,
  ProductCard,
  ProductCardBadge,
  ProductCardBadges,
  ProductCardBody,
  ProductCardCorner,
  ProductCardEyebrow,
  ProductCardImage,
  ProductCardMedia,
  ProductCardPrice,
  ProductCardRating,
  ProductCardTitle,
  ProductGrid,
  ProductGridEmpty,
  ProductGridHeader,
  ProductGridItem,
  PromoBanner,
  PromoBannerCode,
  PromoBannerContent,
  PromoBannerEyebrow,
  SiteHeader,
  SiteHeaderActions,
  SiteHeaderBrand,
  SiteHeaderLink,
  SiteHeaderMobile,
  SiteHeaderNav,
  SortSelect,
  WishlistButton,
  toast,
} from "@kairos-ds/ui";
import { useMemo, useState } from "react";
import { notebookArt, toolArt } from "../_components/art";

interface Product {
  id: string;
  name: string;
  category: "Notebooks" | "Planners" | "Writing" | "Accessories";
  detail: string;
  price: number;
  compareAt?: number;
  rating: number;
  badge?: { kind: "new" | "sale" | "neutral"; label: string };
  image: string;
  added: number;
}

const products: Product[] = [
  { id: "field-a5", name: "Field notebook, A5", category: "Notebooks", detail: "Dot grid · 96 pages", price: 18, rating: 4.8, image: notebookArt("#2f5d50", "#e8efe9", "#c9a227"), added: 3 },
  { id: "pocket-3", name: "Pocket notebooks, 3-pack", category: "Notebooks", detail: "Ruled · A6", price: 24, compareAt: 30, rating: 4.6, badge: { kind: "sale", label: "Save 20%" }, image: notebookArt("#b3264a", "#f6e6e9", "#1b1b1b", "round"), added: 6 },
  { id: "sketch-a4", name: "Sketchbook, A4", category: "Notebooks", detail: "Blank · 160 g paper", price: 26, rating: 4.9, image: notebookArt("#1d2340", "#e7e9f5", "#f2c14e", "none"), added: 4 },
  { id: "planner-27", name: "Weekly planner 2027", category: "Planners", detail: "Week on two pages", price: 22, rating: 4.7, badge: { kind: "new", label: "New" }, image: notebookArt("#e2725b", "#f7ece6", "#2b2b2b"), added: 1 },
  { id: "daily-27", name: "Daily planner 2027", category: "Planners", detail: "A page a day", price: 28, rating: 4.5, badge: { kind: "new", label: "New" }, image: notebookArt("#6b4fa0", "#efe9f7", "#f2c14e", "round"), added: 2 },
  { id: "pen-green", name: "Fountain pen", category: "Writing", detail: "Medium nib · green", price: 48, rating: 4.8, image: toolArt("pen", "#2f5d50", "#eef1ea"), added: 7 },
  { id: "pencils", name: "Graphite pencils", category: "Writing", detail: "Set of 3 · HB, 2B, 4B", price: 9, rating: 4.4, image: toolArt("pencils", "#b3264a", "#f5efe4"), added: 8 },
  { id: "cover-tan", name: "Leather cover", category: "Accessories", detail: "Fits A5 · tan", price: 64, rating: 4.9, image: toolArt("cover", "#a0673a", "#f4ece2"), added: 5 },
  { id: "clip", name: "Brass clip", category: "Accessories", detail: "Holds 5 mm", price: 8, rating: 4.3, image: toolArt("clip", "#b08d2f", "#f3f0e6"), added: 9 },
];

const categories = ["Notebooks", "Planners", "Writing", "Accessories"] as const;
const FREE_SHIPPING = 60;

/** A small stationery shop: filters, a grid, a wishlist and a cart that slides in. */
export function Storefront() {
  const [picked, setPicked] = useState<string[]>([]);
  const [sort, setSort] = useState("featured");
  const [cart, setCart] = useState<Record<string, number>>({ "field-a5": 1 });
  const [cartOpen, setCartOpen] = useState(false);

  const shown = useMemo(() => {
    const list = products.filter((p) => picked.length === 0 || picked.includes(p.category));
    const by: Record<string, (a: Product, b: Product) => number> = {
      newest: (a, b) => a.added - b.added,
      "price-asc": (a, b) => a.price - b.price,
      "price-desc": (a, b) => b.price - a.price,
      rating: (a, b) => b.rating - a.rating,
    };
    return by[sort] ? [...list].sort(by[sort]) : list;
  }, [picked, sort]);

  const lines = products.filter((p) => cart[p.id]).map((p) => ({ product: p, quantity: cart[p.id]! }));
  const count = lines.reduce((n, l) => n + l.quantity, 0);
  const subtotal = lines.reduce((n, l) => n + l.quantity * l.product.price, 0);
  const setQuantity = (id: string, quantity: number) =>
    setCart((c) => {
      const next = { ...c };
      if (quantity <= 0) delete next[id];
      else next[id] = quantity;
      return next;
    });

  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr_auto]">
      <SiteHeader contained>
        <SiteHeaderBrand href="/demo/store">
          <span className="font-display text-heading-4 font-bold tracking-tight">Quire</span>
        </SiteHeaderBrand>
        <SiteHeaderNav>
          <SiteHeaderLink href="/demo/store" active>Shop</SiteHeaderLink>
          <SiteHeaderLink href="/demo/journal">Journal</SiteHeaderLink>
          <SiteHeaderLink href="/demo/admin">Back office</SiteHeaderLink>
        </SiteHeaderNav>
        <SiteHeaderActions>
          <CartSheet open={cartOpen} onOpenChange={setCartOpen}>
            <CartSheetTrigger count={count} />
            <CartSheetContent count={count}>
              <CartSheetBody>
                {lines.length === 0 ? (
                  <CartEmpty action={<Button variant="outline" onClick={() => setCartOpen(false)}>Keep shopping</Button>} />
                ) : (
                  <Cart>
                    <CartShippingProgress amount={subtotal} threshold={FREE_SHIPPING} currency="EUR" />
                    <CartList>
                      {lines.map(({ product: p, quantity }) => (
                        <CartItem key={p.id}>
                          <CartItemImage src={p.image} />
                          <CartItemInfo>
                            <CartItemTitle>{p.name}</CartItemTitle>
                            <CartItemVariant>{p.detail}</CartItemVariant>
                          </CartItemInfo>
                          <CartItemPrice><Price amount={p.price * quantity} currency="EUR" /></CartItemPrice>
                          <CartItemQuantity value={quantity} min={1} max={9} onValueChange={(q) => setQuantity(p.id, q)} />
                          <CartItemRemove onClick={() => setQuantity(p.id, 0)} />
                        </CartItem>
                      ))}
                    </CartList>
                  </Cart>
                )}
              </CartSheetBody>
              {lines.length ? (
                <CartSheetFooter>
                  <CartSubtotal amount={subtotal} itemCount={count} currency="EUR" />
                  <Button size="lg" onClick={() => toast("This is a demo", { description: "Nothing is charged and nothing ships." })}>Check out</Button>
                </CartSheetFooter>
              ) : null}
            </CartSheetContent>
          </CartSheet>
        </SiteHeaderActions>
        <SiteHeaderMobile>
          <MobileNav>
            <MobileNavTrigger />
            <MobileNavContent brand={<span className="font-display text-heading-4 font-bold">Quire</span>}>
              <MobileNavBody>
                <MobileNavLink href="/demo/store" active>Shop</MobileNavLink>
                <MobileNavLink href="/demo/journal">Journal</MobileNavLink>
                <MobileNavLink href="/demo/admin">Back office</MobileNavLink>
              </MobileNavBody>
            </MobileNavContent>
          </MobileNav>
        </SiteHeaderMobile>
      </SiteHeader>

      <main className="mx-auto grid w-full max-w-7xl grid-cols-[minmax(0,1fr)] content-start gap-8 px-4 py-8 sm:px-8 sm:py-10">
        <PromoBanner>
          <PromoBannerContent>
            <PromoBannerEyebrow>Winter dispatch</PromoBannerEyebrow>
            Free shipping over €{FREE_SHIPPING} until 31 December.
          </PromoBannerContent>
          <PromoBannerCode code="QUIRE10" />
        </PromoBanner>

        <header className="grid max-w-2xl gap-3">
          <h1 className="font-display text-heading-1 text-balance">Notebooks made slowly</h1>
          <p className="text-body-lg text-muted-foreground text-pretty">
            Paper that takes fountain-pen ink without bleeding, bindings that lie flat, and covers that age well. Sewn by
            hand in small batches.
          </p>
        </header>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-8 md:grid-cols-[14rem_minmax(0,1fr)]">
          <FilterPanel aria-label="Filters">
            <FilterGroup title="Category" activeCount={picked.length} defaultOpen>
              {categories.map((c) => (
                <FilterOption
                  key={c}
                  label={c}
                  count={products.filter((p) => p.category === c).length}
                  checked={picked.includes(c)}
                  onCheckedChange={(on) => setPicked((list) => (on ? [...list, c] : list.filter((x) => x !== c)))}
                />
              ))}
            </FilterGroup>
          </FilterPanel>

          <div className="grid min-w-0 content-start gap-4">
            <ProductGridHeader count={shown.length}>
              <SortSelect value={sort} onValueChange={setSort} />
            </ProductGridHeader>
            <ProductGrid label="Products">
              {shown.length === 0 ? (
                <ProductGridEmpty />
              ) : (
                shown.map((p) => (
                  <ProductGridItem key={p.id}>
                    <ProductCard>
                      <ProductCardMedia>
                        <ProductCardImage src={p.image} alt={p.name} />
                        {p.badge ? (
                          <ProductCardBadges>
                            <ProductCardBadge kind={p.badge.kind}>{p.badge.label}</ProductCardBadge>
                          </ProductCardBadges>
                        ) : null}
                        <ProductCardCorner>
                          <WishlistButton productName={p.name} />
                        </ProductCardCorner>
                      </ProductCardMedia>
                      <ProductCardBody>
                        <ProductCardEyebrow>{p.detail}</ProductCardEyebrow>
                        <ProductCardTitle>{p.name}</ProductCardTitle>
                        <ProductCardRating value={p.rating} readOnly />
                        <ProductCardPrice><Price amount={p.price} compareAt={p.compareAt} currency="EUR" /></ProductCardPrice>
                        <AddToCartButton productName={p.name} onAdd={() => setQuantity(p.id, (cart[p.id] ?? 0) + 1)} />
                      </ProductCardBody>
                    </ProductCard>
                  </ProductGridItem>
                ))
              )}
            </ProductGrid>
          </div>
        </div>
      </main>

      <Footer contained>
        <FooterMain>
          <FooterBrand>
            <p className="font-display text-heading-4 font-bold">Quire</p>
            <p>Notebooks made slowly, in small batches.</p>
          </FooterBrand>
          <FooterColumns>
            <FooterColumn title="Shop">
              <FooterLink href="/demo/store">Notebooks</FooterLink>
              <FooterLink href="/demo/store">Planners</FooterLink>
              <FooterLink href="/demo/store">Writing</FooterLink>
            </FooterColumn>
            <FooterColumn title="Read">
              <FooterLink href="/demo/journal">Journal</FooterLink>
            </FooterColumn>
            <FooterColumn title="Help">
              <FooterLink href="/demo/agent">Support</FooterLink>
            </FooterColumn>
          </FooterColumns>
        </FooterMain>
        <FooterBottom>
          <FooterLegal>
            <FooterCopyright>Quire is a made-up shop.</FooterCopyright>
          </FooterLegal>
        </FooterBottom>
      </Footer>
    </div>
  );
}
