// Audit 16 · Commerce: invalid values never throw or state false data (MEDIA 3).
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  CheckoutSteps,
  DeliveryEstimate,
  Price,
  QuantityInput,
  StockIndicator,
  formatPrice,
} from "../src/areas/commerce.ts";
import { LocaleProvider } from "../src/components/locale-provider.tsx";

describe("MEDIA 3: Price", () => {
  it("an unknown currency code does not throw and falls back to the locale's currency", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(() => formatPrice(12, { currency: "EURO", locale: "en-US" })).not.toThrow();
    expect(formatPrice(12, { currency: "EURO", locale: "en-US" })).toBe("$12.00");
    const { container } = render(<Price amount={12} currency="EURO" locale="de-DE" />);
    expect(container.querySelector("[data-slot=price-current]")?.textContent).toMatch(/^12,00\s€$/);
    warn.mockRestore();
  });

  it("an unknown currency prop gives way to the LocaleProvider's", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { container } = render(
      <LocaleProvider locale="en-GB" currency="GBP">
        <Price amount={5} currency="POUNDS" />
      </LocaleProvider>,
    );
    expect(container.querySelector("[data-slot=price-current]")).toHaveTextContent("£5.00");
    warn.mockRestore();
  });

  it("a malformed locale does not throw", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(formatPrice(3, { currency: "USD", locale: "en_US!" })).toBe("$3.00");
    warn.mockRestore();
  });

  it("NaN never prints as a price", () => {
    expect(formatPrice(Number.NaN)).toBe("\u2014");
    const { container } = render(<Price amount={Number.NaN} currency="EUR" />);
    expect(container.textContent).not.toContain("NaN");
  });
});

describe("MEDIA 3: DeliveryEstimate", () => {
  it("an invalid from renders nothing instead of throwing", () => {
    const { container } = render(<DeliveryEstimate from={new Date("nope")} />);
    expect(container.querySelector("[data-slot=delivery-estimate]")).toBeNull();
  });

  it("an invalid to or cutoff falls back to the single day", () => {
    const { container } = render(
      <DeliveryEstimate from={new Date(Date.UTC(2026, 11, 16, 12))} to={new Date("nope")} cutoff={new Date("nope")} locale="en-GB" />,
    );
    expect(container.querySelector("time")).toHaveTextContent(/16 Dec/);
    expect(container.querySelector("[data-slot=delivery-estimate-cutoff]")).toBeNull();
  });
});

describe("MEDIA 3: StockIndicator", () => {
  it("quantity NaN does not claim In stock", () => {
    const { container } = render(<StockIndicator quantity={Number.NaN} />);
    expect(container.textContent).not.toContain("In stock");
  });

  it("quantity NaN with an explicit low status never prints NaN", () => {
    const { container } = render(<StockIndicator status="low" quantity={Number.NaN} />);
    expect(container.textContent).toBe("Low stock");
  });
});

describe("MEDIA 3: CheckoutSteps", () => {
  const steps = [
    { id: "cart", label: "Cart" },
    { id: "shipping", label: "Shipping" },
    { id: "payment", label: "Payment" },
  ];

  it("an unknown current marks no step as current", () => {
    const { container } = render(<CheckoutSteps steps={steps} current="nope" />);
    expect(container.querySelector("[aria-current=step]")).toBeNull();
    expect(container.querySelector("[data-slot=checkout-steps-compact]")).toBeNull();
  });

  it("a known current is still marked", () => {
    const { container } = render(<CheckoutSteps steps={steps} current="shipping" />);
    expect(container.querySelectorAll("[aria-current=step]")).toHaveLength(1);
  });
});

describe("MEDIA 3: QuantityInput", () => {
  it("value NaN never reaches aria-valuenow or the field", () => {
    render(<QuantityInput value={Number.NaN} min={1} max={5} />);
    const spin = screen.getByRole("spinbutton");
    expect(spin).toHaveAttribute("aria-valuenow", "1");
    expect(spin).toHaveValue("1");
  });
});
