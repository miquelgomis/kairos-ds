import * as React from "react";
import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Cart, CartItemImage, CartSubtotal } from "../src/components/cart.tsx";
import { DeliveryEstimate } from "../src/components/delivery-estimate.tsx";
import { FilterOption, FilterPriceRange } from "../src/components/filter-panel.tsx";
import { PriceRange } from "../src/components/price-range.tsx";

// Audit round 2 · 16 Commerce.

describe("PriceRange and FilterPriceRange", () => {
  it("an invalid currency doesn't throw (falls back with a warning)", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(() => render(<PriceRange min={0} max={100} currency="EURO" />)).not.toThrow();
    expect(() => render(<FilterPriceRange min={0} max={100} currency="EURO" />)).not.toThrow();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it("NaN bounds, values and count are never shown or announced", () => {
    const { container } = render(<PriceRange min={NaN} max={NaN} defaultValue={[NaN, NaN]} resultCount={NaN} />);
    expect(container.innerHTML).not.toMatch(/NaN/);
    expect(container.querySelector("[data-slot=price-range-count]")).toBeNull();
  });

  it("a valid currency and count still render", () => {
    const { container } = render(<PriceRange min={0} max={500} currency="EUR" resultCount={12} />);
    expect(container.querySelector("[data-slot=price-range-count]")?.textContent).toMatch(/12/);
  });
});

describe("Cart", () => {
  it("CartItemImage never renders a javascript: src", () => {
    const { container } = render(
      <Cart>
        <CartItemImage src="javascript:alert(1)" alt="" />
      </Cart>,
    );
    expect(container.querySelector("img")).toBeNull();
  });

  it("CartItemImage keeps a safe src", () => {
    const { container } = render(<CartItemImage src="/shoe.jpg" alt="" />);
    expect(container.querySelector("img")?.getAttribute("src")).toBe("/shoe.jpg");
  });

  it("CartSubtotal and FilterOption print no NaN count", () => {
    const { container } = render(
      <>
        <CartSubtotal amount={NaN} itemCount={NaN} />
        <FilterOption label="Red" count={NaN} />
      </>,
    );
    expect(container.textContent).not.toMatch(/NaN/);
  });
});

describe("DeliveryEstimate", () => {
  it("a reversed range shows only the earliest day", () => {
    const { container } = render(<DeliveryEstimate from={new Date(2026, 11, 18)} to={new Date(2026, 11, 16)} />);
    const text = container.querySelector("time")?.textContent ?? "";
    expect(text).toMatch(/18/);
    expect(text).not.toMatch(/16/);
  });
});
