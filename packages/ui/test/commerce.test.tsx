import { act, render, screen, within } from "@testing-library/react";
import { useState as useStateShim } from "react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  ActiveFilters,
  AddToCartButton,
  AddressForm,
  CardExpiryInput,
  CardField,
  CardNumberInput,
  Cart,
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
  CartEmpty,
  CartSheet,
  CartSheetBody,
  CartSheetContent,
  CartSheetTrigger,
  CartShippingProgress,
  CartSubtotal,
  CheckoutSteps,
  DeliveryEstimate,
  FilterGroup,
  FilterOption,
  FilterPanel,
  FilterPriceRange,
  OrderSummary,
  OrderSummaryRow,
  OrderSummaryRows,
  OrderSummaryTitle,
  PaymentMethodCardOption,
  PaymentMethodOption,
  PaymentMethodPicker,
  Price,
  ProductCard,
  ProductCardActions,
  ProductCardBadge,
  ProductCardBadges,
  ProductCardBody,
  ProductCardCorner,
  ProductCardImage,
  ProductCardMedia,
  ProductCardPrice,
  ProductCardRating,
  ProductCardTitle,
  ProductGallery,
  ProductGrid,
  ProductGridEmpty,
  ProductGridHeader,
  ProductGridItem,
  ProductGridSkeleton,
  PromoBanner,
  PromoBannerCode,
  PromoBannerContent,
  PromoBannerDismiss,
  PromoCodeField,
  QuantityInput,
  Review,
  ReviewBody,
  ReviewHeader,
  ReviewHelpful,
  ReviewList,
  ReviewMeta,
  ReviewAuthor,
  ReviewRating,
  ReviewSummary,
  ReviewTitle,
  ReviewVerified,
  SortSelect,
  StockIndicator,
  VariantOption,
  VariantPicker,
  WishlistButton,
  cardNumberReadyToAdvance,
  detectCardBrand,
  discountPercent,
  formatCardNumber,
  formatExpiry,
  formatPrice,
  luhnCheck,
  validateExpiry,
} from "../src/areas/commerce.ts";
import { Field, FieldLabel } from "../src/components/field.tsx";
import { LocaleProvider } from "../src/components/locale-provider.tsx";
import { axeViolations } from "./axe.ts";

// jsdom lacks IntersectionObserver; Embla feature-detects nothing and needs a stub.
globalThis.IntersectionObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
} as unknown as typeof IntersectionObserver;

const img = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 5'/>";

describe("Price", () => {
  it("formats currency by locale and reads sale prices aloud", async () => {
    expect(formatPrice(1234.5, { currency: "EUR", locale: "de-DE" })).toMatch(/^1\.234,50\s€$/);
    expect(formatPrice(120, { currency: "USD", locale: "en-US", trimZeros: true })).toBe("$120");
    expect(discountPercent(120, 96)).toBe(20);
    const { container } = render(<Price amount={96} compareAt={120} currency="EUR" locale="en-IE" showDiscount />);
    const root = container.querySelector("[data-slot=price]")!;
    expect(root).toHaveAttribute("data-state", "sale");
    expect(root.textContent).toContain("Now €96.00");
    expect(root.textContent).toContain("Was €120.00");
    expect(root.textContent).toContain("20%");
    expect(await axeViolations(container)).toEqual([]);
  });

  it("renders ranges, unit prices and free", () => {
    const { container } = render(
      <>
        <Price amount={40} maxAmount={120} currency="USD" locale="en-US" />
        <Price amount={0} freeLabel />
        <Price amount={12} unit={{ amount: 2.4, per: "100 g" }} currency="EUR" locale="en-IE" />
      </>,
    );
    const [range, free, unit] = container.querySelectorAll("[data-slot=price]");
    expect(range).toHaveAttribute("data-state", "range");
    expect(range!.textContent).toMatch(/\$40\.00.*to.*\$120\.00/);
    expect(free).toHaveAttribute("data-state", "free");
    expect(unit!.querySelector("[data-slot=price-unit]")!.textContent).toContain("€2.40");
  });

  it("defaults to the LocaleProvider locale, never the runtime one, so server and client agree", () => {
    expect(formatPrice(1234.5)).toBe("€1,234.50");
    const { container } = render(
      <>
        <Price amount={1234.5} />
        <LocaleProvider locale="de-DE">
          <Price amount={1234.5} />
          <Price amount={1234.5} locale="en-GB" currency="GBP" />
        </LocaleProvider>
      </>,
    );
    const [plain, german, override] = container.querySelectorAll("[data-slot=price-current]");
    expect(plain!.textContent).toBe("€1,234.50");
    expect(german!.textContent).toMatch(/^1\.234,50\s€$/);
    expect(override!.textContent).toBe("£1,234.50");
  });
});

describe("Icon contract", () => {
  it("lets every icon host take icons from any source", () => {
    const glyph = (name: string) => <span data-icon="" aria-hidden="true">{name}</span>;
    render(
      <>
        <QuantityInput defaultValue={2} incrementIcon={glyph("add")} decrementIcon={glyph("remove")} />
        <AddToCartButton icon={glyph("shopping_bag")} />
        <WishlistButton productName="Loupe" icon={glyph("bookmark")} />
        <StockIndicator quantity={9} icon={glyph("inventory")} />
        <PromoBanner icon={glyph("local_shipping")}>Free shipping</PromoBanner>
        <CartSheet>
          <CartSheetTrigger count={2} icon={glyph("shopping_cart")} />
        </CartSheet>
      </>,
    );
    for (const name of ["add", "remove", "shopping_bag", "bookmark", "inventory", "local_shipping", "shopping_cart"]) {
      expect(screen.getByText(name)).toHaveAttribute("data-icon");
    }
    expect(screen.getByRole("button", { name: "Save Loupe" })).toHaveTextContent("bookmark");
    expect(screen.getByRole("button", { name: "2 items in cart" })).toHaveTextContent("shopping_cart");
  });
});

describe("QuantityInput", () => {
  it("steps with keys, clamps typed values and offers remove at the minimum", async () => {
    const onChange = vi.fn();
    const onRemove = vi.fn();
    const { container } = render(<QuantityInput defaultValue={2} max={5} itemName="Field Notebook" onValueChange={onChange} onRemove={onRemove} />);
    const spin = screen.getByRole("spinbutton", { name: "Quantity of Field Notebook" });
    await userEvent.tab();
    expect(spin).toHaveFocus();
    await userEvent.keyboard("{ArrowUp}");
    expect(spin).toHaveAttribute("aria-valuenow", "3");
    await userEvent.keyboard("{End}");
    expect(spin).toHaveAttribute("aria-valuenow", "5");
    expect(screen.getByRole("button", { name: "Increase quantity of Field Notebook" })).toBeDisabled();
    await userEvent.clear(spin);
    await userEvent.type(spin, "40{Enter}");
    expect(spin).toHaveAttribute("aria-valuenow", "5");
    await userEvent.keyboard("{Home}");
    expect(onChange).toHaveBeenLastCalledWith(1);
    await userEvent.click(screen.getByRole("button", { name: "Remove Field Notebook" }));
    expect(onRemove).toHaveBeenCalled();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("takes its name from a Field label", () => {
    render(
      <Field>
        <FieldLabel>Quantity</FieldLabel>
        <QuantityInput />
      </Field>,
    );
    expect(screen.getByRole("spinbutton", { name: "Quantity" })).toBeInTheDocument();
  });
});

describe("AddToCartButton", () => {
  it("moves through adding and added without changing its name mid-state", async () => {
    let resolve!: () => void;
    const onAdd = vi.fn(() => new Promise<void>((r) => (resolve = r)));
    const { container } = render(<AddToCartButton productName="Brass Loupe" onAdd={onAdd} resetAfter={0} />);
    const button = screen.getByRole("button", { name: "Add to cart" });
    button.focus();
    await userEvent.keyboard("{Enter}");
    expect(button).toHaveAttribute("data-status", "adding");
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toHaveFocus();
    await act(async () => resolve());
    expect(button).toHaveAttribute("data-status", "added");
    expect(button).toHaveAccessibleName("Added to cart");
    expect(await axeViolations(container)).toEqual([]);
  });

  it("goes back to idle after resetAfter even when the parent re-renders with inline labels", async () => {
    vi.useFakeTimers();
    try {
      const onAdd = vi.fn(() => Promise.resolve());
      // A new labels object on every render, as an inline prop gives.
      const view = () => <AddToCartButton productName="Loupe" labels={{ added: "Added to cart" }} onAdd={onAdd} resetAfter={1000} />;
      const { rerender } = render(view());
      const button = screen.getByRole("button", { name: "Add to cart" });
      await act(async () => button.click());
      expect(button).toHaveAttribute("data-status", "added");
      act(() => vi.advanceTimersByTime(600));
      rerender(view());
      act(() => vi.advanceTimersByTime(600));
      expect(button).toHaveAttribute("data-status", "idle");
    } finally {
      vi.useRealTimers();
    }
  });

  it("shows error and sold out", async () => {
    render(
      <>
        <AddToCartButton onAdd={() => Promise.reject(new Error("x"))} />
        <AddToCartButton soldOut />
      </>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Add to cart" }));
    expect(await screen.findByRole("button", { name: "Try again" })).toHaveAttribute("data-status", "error");
    expect(screen.getByRole("button", { name: "Sold out" })).toBeDisabled();
  });
});

describe("WishlistButton", () => {
  it("toggles with the keyboard and keeps its name", async () => {
    const { container } = render(<WishlistButton productName="Field Watch" />);
    const button = screen.getByRole("button", { name: "Save Field Watch" });
    button.focus();
    await userEvent.keyboard(" ");
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(button).toHaveAccessibleName("Save Field Watch");
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("StockIndicator and DeliveryEstimate", () => {
  it("states stock and dates in text", async () => {
    const { container } = render(
      <>
        <StockIndicator quantity={3} />
        <StockIndicator quantity={0} variant="gauge" />
        <DeliveryEstimate from={new Date(2026, 11, 16)} to={new Date(2026, 11, 18)} method="Standard" cost="Free" locale="en-GB" />
      </>,
    );
    expect(screen.getByText("Only 3 left")).toBeInTheDocument();
    expect(screen.getByText("Out of stock").closest("[data-slot=stock-indicator]")).toHaveAttribute("data-status", "out");
    expect(container.querySelector("time")).toHaveAttribute("dateTime", expect.stringMatching(/^2026-12-1[56]$/));
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("PromoBanner", () => {
  it("is a named landmark with a copyable code and dismiss", async () => {
    const onDismiss = vi.fn();
    const { container } = render(
      <PromoBanner>
        <PromoBannerContent>Free shipping over €80.</PromoBannerContent>
        <PromoBannerCode code="LEDGER10" />
        <PromoBannerDismiss onClick={onDismiss} />
      </PromoBanner>,
    );
    expect(screen.getByRole("complementary", { name: "Promotion" })).toBeInTheDocument();
    const code = screen.getByRole("button", { name: "Copy code LEDGER10" });
    // Only a clipboard that accepts the code turns it "copied" (audit 16 MEDIA 1): jsdom has none, so stub one.
    Object.defineProperty(navigator, "clipboard", { value: { writeText: vi.fn().mockResolvedValue(undefined) }, configurable: true });
    code.focus();
    await userEvent.keyboard("{Enter}");
    expect(code).toHaveAttribute("data-state", "copied");
    await userEvent.click(screen.getByRole("button", { name: "Dismiss promotion" }));
    expect(onDismiss).toHaveBeenCalled();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("VariantPicker", () => {
  it("is a labelled radio group with a selected readout and sold-out names", async () => {
    const onChange = vi.fn();
    const { container } = render(
      <VariantPicker label="Size" defaultValue="40" onValueChange={onChange}>
        <VariantOption value="38" label="38 mm" />
        <VariantOption value="40" label="40 mm" />
        <VariantOption value="42" label="42 mm" unavailable />
        <VariantOption value="44" label="44 mm" disabled />
      </VariantPicker>,
    );
    const group = screen.getByRole("radiogroup", { name: "Size" });
    expect(within(group).getByRole("radio", { name: "42 mm, out of stock" })).toBeInTheDocument();
    expect(container.querySelector("[data-slot=variant-picker-selected]")!.textContent).toContain("40 mm");
    await userEvent.tab();
    expect(within(group).getByRole("radio", { name: "40 mm" })).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    const sold = within(group).getByRole("radio", { name: "42 mm, out of stock" });
    expect(sold).toHaveFocus();
    await userEvent.keyboard(" ");
    expect(onChange).toHaveBeenCalledWith("42");
    expect(await axeViolations(container)).toEqual([]);
  });

  it("renders swatches named by their label", async () => {
    const { container } = render(
      <VariantPicker label="Colour" type="swatch" defaultValue="graphite">
        <VariantOption value="graphite" label="Graphite" swatch="black" />
        <VariantOption value="bone" label="Bone" swatch="white" />
      </VariantPicker>,
    );
    expect(screen.getByRole("radio", { name: "Bone" })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("ProductCard", () => {
  it("has one stretched link and separately reachable actions", async () => {
    const { container } = render(
      <ProductCard>
        <ProductCardMedia>
          <ProductCardImage src={img} alt="Brass loupe, folded" />
          <ProductCardImage layer="secondary" src={img} alt="ignored" />
          <ProductCardBadges>
            <ProductCardBadge kind="new">New</ProductCardBadge>
          </ProductCardBadges>
          <ProductCardCorner>
            <WishlistButton productName="Brass Loupe" />
          </ProductCardCorner>
        </ProductCardMedia>
        <ProductCardBody>
          <ProductCardTitle href="/p/loupe">Brass Loupe 10×</ProductCardTitle>
          <ProductCardRating value={4.5} count={32} />
          <ProductCardPrice>
            <Price amount={64} />
          </ProductCardPrice>
        </ProductCardBody>
        <ProductCardActions>
          <AddToCartButton size="sm" />
        </ProductCardActions>
      </ProductCard>,
    );
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getByRole("img", { name: "Brass loupe, folded" })).toBeInTheDocument();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Save Brass Loupe" })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("link", { name: "Brass Loupe 10×" })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Add to cart" })).toHaveFocus();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("ProductGallery", () => {
  const images = [
    { src: `${img}#1`, alt: "Watch dial" },
    { src: `${img}#2`, alt: "Watch caseback" },
    { src: `${img}#3`, alt: "Watch on wrist" },
  ];

  it("browses with arrow keys and thumbnails", async () => {
    const onIndex = vi.fn();
    const { container } = render(<ProductGallery images={images} onIndexChange={onIndex} />);
    const viewport = container.querySelector("[data-slot=product-gallery-viewport]") as HTMLElement;
    viewport.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(onIndex).toHaveBeenLastCalledWith(1);
    const thumbs = screen.getAllByRole("button", { name: /^Image \d:/ });
    expect(thumbs[1]).toHaveAttribute("aria-current", "true");
    await userEvent.keyboard("{End}");
    expect(thumbs[2]).toHaveAttribute("aria-current", "true");
    thumbs[2]!.focus();
    await userEvent.keyboard("{ArrowLeft}");
    expect(thumbs[1]).toHaveFocus();
    expect(thumbs[1]).toHaveAttribute("aria-current", "true");
    expect(await axeViolations(container)).toEqual([]);
  });

  it("toggles zoom with Enter and leaves with Escape", async () => {
    const { container } = render(<ProductGallery images={images} />);
    const viewport = container.querySelector("[data-slot=product-gallery-viewport]") as HTMLElement;
    viewport.focus();
    await userEvent.keyboard("{Enter}");
    expect(container.querySelector("[data-slot=product-gallery-zoom]")).toHaveAttribute("data-state", "on");
    await userEvent.keyboard("{Escape}");
    expect(container.querySelector("[data-slot=product-gallery-zoom]")).toHaveAttribute("data-state", "off");
  });
});

describe("Cart", () => {
  it("names lines, removes with undo focus, and shows the subtotal", async () => {
    const onUndo = vi.fn();
    const { container, rerender } = render(
      <Cart>
        <CartList>
          <CartItem>
            <CartItemImage src={img} />
            <CartItemInfo>
              <CartItemTitle href="/p/notebook">Field Notebook</CartItemTitle>
              <CartItemVariant>Dot grid · A5</CartItemVariant>
            </CartItemInfo>
            <CartItemPrice>
              <Price amount={24} />
            </CartItemPrice>
            <CartItemQuantity defaultValue={2} />
            <CartItemRemove />
          </CartItem>
        </CartList>
        <CartShippingProgress amount={48} threshold={80} currency="EUR" locale="en-IE" />
        <CartSubtotal amount={48} itemCount={2} currency="EUR" locale="en-IE" />
      </Cart>,
    );
    expect(screen.getByRole("listitem", { name: "Field Notebook" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove Field Notebook" })).toBeInTheDocument();
    expect(screen.getByRole("spinbutton", { name: "Quantity of Field Notebook" })).toBeInTheDocument();
    expect(screen.getByRole("meter", { name: "Progress to free shipping" })).toHaveAttribute("aria-valuetext", "€32.00 to go");
    expect(await axeViolations(container)).toEqual([]);

    rerender(
      <Cart>
        <CartList>
          <CartItemRemoved title="Field Notebook" onUndo={onUndo} />
        </CartList>
      </Cart>,
    );
    const undo = screen.getByRole("button", { name: "Undo" });
    expect(undo).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(onUndo).toHaveBeenCalled();
  });

  it("has an empty state", async () => {
    const { container } = render(<CartEmpty />);
    expect(screen.getByRole("heading", { name: "Your cart is empty." })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("CartSheet", () => {
  it("opens from a counted trigger and returns focus on Escape", async () => {
    render(
      <CartSheet>
        <CartSheetTrigger count={3} />
        <CartSheetContent count={3}>
          <CartSheetBody>
            <CartEmpty />
          </CartSheetBody>
        </CartSheetContent>
      </CartSheet>,
    );
    const trigger = screen.getByRole("button", { name: "3 items in cart" });
    trigger.focus();
    await userEvent.keyboard("{Enter}");
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveAccessibleName(/Cart/);
    expect(await axeViolations(dialog)).toEqual([]);
    await userEvent.keyboard("{Escape}");
    expect(trigger).toHaveFocus();
  });
});

describe("OrderSummary and PromoCodeField", () => {
  it("reads rows as terms and applies a code with an error first", async () => {
    const onApply = vi.fn(async (code: string) => {
      if (code !== "LEDGER10") throw new Error("This code has expired.");
    });
    const { container } = render(
      <OrderSummary currency="EUR" locale="en-IE">
        <OrderSummaryTitle>Order summary</OrderSummaryTitle>
        <OrderSummaryRows>
          <OrderSummaryRow label="Subtotal" amount={148} />
          <OrderSummaryRow label="Discount" amount={14.8} kind="discount" />
          <OrderSummaryRow label="Shipping" amount={0} />
          <OrderSummaryRow label="Total" amount={133.2} kind="total" />
        </OrderSummaryRows>
        <PromoCodeField onApply={onApply} />
      </OrderSummary>,
    );
    expect(screen.getByRole("region", { name: "Order summary" })).toBeInTheDocument();
    expect(screen.getByText("Free")).toBeInTheDocument();
    expect(screen.getByText("€133.20")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Have a promo code?" }));
    const input = await screen.findByRole("textbox", { name: "Promo code" });
    await userEvent.type(input, "WINTER{Enter}");
    expect(await screen.findByText("This code has expired.")).toBeInTheDocument();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(await axeViolations(container)).toEqual([]);
  });

  it("shows an applied code that can be removed", async () => {
    const onRemove = vi.fn();
    render(<PromoCodeField onApply={() => {}} appliedCode="LEDGER10" onRemove={onRemove} />);
    await userEvent.click(screen.getByRole("button", { name: "Remove code LEDGER10" }));
    expect(onRemove).toHaveBeenCalled();
  });
});

describe("CheckoutSteps", () => {
  it("links back to completed steps only", async () => {
    const onStep = vi.fn();
    const { container } = render(
      <CheckoutSteps
        steps={[
          { id: "cart", label: "Cart" },
          { id: "shipping", label: "Shipping" },
          { id: "payment", label: "Payment" },
          { id: "review", label: "Review" },
        ]}
        current="payment"
        onStepChange={onStep}
      />,
    );
    expect(screen.getByRole("navigation", { name: "Checkout progress" })).toBeInTheDocument();
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(2);
    buttons[1]!.focus();
    await userEvent.keyboard("{Enter}");
    expect(onStep).toHaveBeenCalledWith("shipping");
    expect(container.querySelector("[aria-current=step]")!.textContent).toContain("Payment");
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("AddressForm", () => {
  it("changes labels and autocomplete with the country", async () => {
    const { container, rerender } = render(<AddressForm value={{ country: "US" }} onValueChange={() => {}} />);
    expect(screen.getByLabelText("ZIP code")).toHaveAttribute("autocomplete", "section-shipping shipping postal-code");
    expect(screen.getByText("State")).toBeInTheDocument();
    rerender(<AddressForm value={{ country: "GB" }} section="billing" errors={{ postalCode: "Enter a postcode." }} onValueChange={() => {}} />);
    const postcode = screen.getByLabelText("Postcode");
    expect(postcode).toHaveAttribute("autocomplete", "section-billing billing postal-code");
    expect(postcode).toHaveAttribute("aria-invalid", "true");
    expect(postcode).toHaveAccessibleDescription(/Enter a postcode/);
    expect(screen.getByRole("group", { name: "Shipping address" })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("Card input", () => {
  it("detects brands, formats, validates Luhn and expiry", () => {
    expect(detectCardBrand("4242")).toBe("visa");
    expect(detectCardBrand("5555")).toBe("mastercard");
    expect(detectCardBrand("2221")).toBe("mastercard");
    expect(detectCardBrand("3782")).toBe("amex");
    expect(detectCardBrand("6011")).toBe("discover");
    expect(detectCardBrand("3530")).toBe("jcb");
    expect(detectCardBrand("9999")).toBe("unknown");
    expect(formatCardNumber("4242424242424242")).toBe("4242 4242 4242 4242");
    expect(formatCardNumber("378282246310005")).toBe("3782 822463 10005");
    expect(luhnCheck("4242 4242 4242 4242")).toBe(true);
    expect(luhnCheck("4242 4242 4242 4241")).toBe(false);
    expect(cardNumberReadyToAdvance("378282246310005")).toBe(true);
    expect(formatExpiry("4")).toBe("04 / ");
    expect(formatExpiry("1228")).toBe("12 / 28");
    expect(formatExpiry("12", true)).toBe("12");
    const now = new Date(2026, 11, 14);
    expect(validateExpiry("12 / 26", now)).toBeNull();
    expect(validateExpiry("11 / 26", now)).toBe("past");
    expect(validateExpiry("13 / 30", now)).toBe("month");
    expect(validateExpiry("1", now)).toBe("incomplete");
  });

  it("formats as you type and reports status without the number", async () => {
    const onChange = vi.fn();
    const { container } = render(
      <Field>
        <FieldLabel>Card number</FieldLabel>
        <CardNumberInput onChange={onChange} />
      </Field>,
    );
    const input = screen.getByRole("textbox", { name: "Card number" });
    expect(input).toHaveAttribute("autocomplete", "cc-number");
    expect(input).toHaveAttribute("inputmode", "numeric");
    await userEvent.type(input, "378282246310005");
    expect(input).toHaveValue("3782 822463 10005");
    expect(container.querySelector("[data-slot=card-number-input]")).toHaveAttribute("data-brand", "amex");
    const last = onChange.mock.lastCall![0];
    expect(last).toEqual({ brand: "amex", complete: true, valid: true, errors: {} });
    expect(JSON.stringify(onChange.mock.calls)).not.toContain("3782");
    expect(await axeViolations(container)).toEqual([]);
  });

  it("rejects past expiry dates", async () => {
    render(
      <Field>
        <FieldLabel>Expiry</FieldLabel>
        <CardExpiryInput />
      </Field>,
    );
    const input = screen.getByRole("textbox", { name: "Expiry" });
    await userEvent.type(input, "0120");
    expect(input).toHaveValue("01 / 20");
    expect(input).toHaveAttribute("aria-invalid", "true");
  });

  it("CardField moves focus forward on completion and back on Backspace", async () => {
    const onChange = vi.fn();
    const { container } = render(<CardField onChange={onChange} />);
    const number = screen.getByRole("textbox", { name: "Card number" });
    const expiry = screen.getByRole("textbox", { name: "Expiry date, MM / YY" });
    const cvc = screen.getByRole("textbox", { name: "Security code" });
    expect(screen.getByRole("group", { name: "Card details" })).toBeInTheDocument();
    await userEvent.type(number, "4242424242424242");
    expect(expiry).toHaveFocus();
    await userEvent.keyboard("1230");
    expect(cvc).toHaveFocus();
    await userEvent.keyboard("{Backspace}");
    expect(expiry).toHaveFocus();
    cvc.focus();
    await userEvent.keyboard("123");
    expect(onChange.mock.lastCall![0]).toMatchObject({ brand: "visa", complete: true, valid: true });
    expect(await axeViolations(container)).toEqual([]);
  });

  it("does not advance on an invalid number", async () => {
    render(<CardField />);
    const number = screen.getByRole("textbox", { name: "Card number" });
    await userEvent.type(number, "4242424242424241");
    expect(number).toHaveFocus();
    expect(number).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText(/not valid/)).toBeInTheDocument();
  });
});

describe("PaymentMethodPicker", () => {
  it("chooses with arrows and opens the card fields", async () => {
    const { container } = render(
      <PaymentMethodPicker defaultValue="wallet">
        <PaymentMethodOption value="wallet" title="Digital wallet" description="Confirm on your phone." />
        <PaymentMethodCardOption value="card" />
        <PaymentMethodOption value="bank" title="Bank transfer" disabled />
      </PaymentMethodPicker>,
    );
    const group = screen.getByRole("radiogroup", { name: "Payment method" });
    await userEvent.tab();
    expect(within(group).getByRole("radio", { name: /Digital wallet/ })).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    const card = within(group).getByRole("radio", { name: /Card/ });
    expect(card).toHaveFocus();
    await userEvent.keyboard(" ");
    expect(card).toBeChecked();
    expect(await screen.findByRole("textbox", { name: "Card number" })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("FilterPanel", () => {
  it("toggles options, folds long lists and removes chips keeping focus", async () => {
    const onCheck = vi.fn();
    function Chips() {
      const [filters, setFilters] = useStateShim([
        { id: "brass", label: "Brass", group: "Material" },
        { id: "under-100", label: "Under €100", group: "Price" },
      ]);
      return <ActiveFilters filters={filters} onRemove={(id) => setFilters(filters.filter((f) => f.id !== id))} onClearAll={() => setFilters([])} />;
    }
    const { container } = render(
      <>
        <FilterPanel>
          <FilterGroup title="Material" activeCount={1} limit={2}>
            <FilterOption label="Brass" count={12} onCheckedChange={onCheck} />
            <FilterOption label="Steel" count={8} />
            <FilterOption label="Walnut" count={0} />
          </FilterGroup>
          <FilterGroup title="Price">
            <FilterPriceRange min={0} max={400} currency="EUR" locale="en-IE" />
          </FilterGroup>
        </FilterPanel>
        <Chips />
      </>,
    );
    const brass = screen.getByRole("checkbox", { name: /Brass/ });
    brass.focus();
    await userEvent.keyboard(" ");
    expect(onCheck).toHaveBeenCalledWith(true);
    expect(screen.queryByRole("checkbox", { name: /Walnut/ })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Show 1 more" }));
    expect(screen.getByRole("checkbox", { name: /Walnut/ })).toBeDisabled();
    const toggle = screen.getByRole("button", { name: /^Material/ });
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(screen.getByRole("button", { name: "Remove filter Material: Brass" }));
    expect(screen.getByRole("button", { name: "Remove filter Price: Under €100" })).toHaveFocus();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("SortSelect", () => {
  it("reads as a sentence and changes with the keyboard", async () => {
    const onChange = vi.fn();
    const { container } = render(<SortSelect onValueChange={onChange} />);
    const trigger = screen.getByRole("combobox", { name: "Sort by Featured" });
    expect(await axeViolations(container)).toEqual([]);
    trigger.focus();
    await userEvent.keyboard("{Enter}");
    await userEvent.click(await screen.findByRole("option", { name: "Price, low to high" }));
    expect(onChange).toHaveBeenCalledWith("price-asc");
  });
});

describe("ProductGrid", () => {
  it("marks loading, counts results and has an empty state", async () => {
    const { container, rerender } = render(
      <>
        <ProductGridHeader count={24} />
        <ProductGrid loading>
          <ProductGridSkeleton count={3} />
        </ProductGrid>
      </>,
    );
    expect(screen.getByRole("list", { name: "Products" })).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("24 results")).toHaveAttribute("role", "status");
    expect(await axeViolations(container)).toEqual([]);
    rerender(
      <>
        <ProductGrid>
          <ProductGridItem>One</ProductGridItem>
        </ProductGrid>
        <ProductGridEmpty />
      </>,
    );
    expect(screen.getByRole("heading", { name: "Nothing matches these filters." })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("ReviewList", () => {
  it("summarises, filters by stars and votes once", async () => {
    const onSelect = vi.fn();
    const { container } = render(
      <>
        <ReviewSummary average={4.6} count={128} distribution={{ 5: 98, 4: 21, 3: 6, 2: 2, 1: 1 }} onSelect={onSelect} />
        <ReviewList>
          <Review>
            <ReviewHeader>
              <ReviewRating value={5} />
              <ReviewTitle>Keeps time with the tide tables</ReviewTitle>
            </ReviewHeader>
            <ReviewBody>
              <p>Crisp lume, honest weight.</p>
            </ReviewBody>
            <ReviewMeta>
              <ReviewAuthor>Ines R.</ReviewAuthor>
              <ReviewVerified />
            </ReviewMeta>
            <ReviewHelpful yes={12} no={1} />
          </Review>
        </ReviewList>
      </>,
    );
    expect(screen.getByRole("img", { name: "5 out of 5 stars" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /^4 stars/ }));
    expect(onSelect).toHaveBeenCalledWith(4);
    const yes = screen.getByRole("button", { name: /Yes/ });
    yes.focus();
    await userEvent.keyboard("{Enter}");
    expect(yes).toHaveAttribute("aria-pressed", "true");
    expect(yes).toHaveTextContent("13");
    await userEvent.keyboard("{Enter}");
    expect(yes).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByText("Verified purchase")).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });
});
