import * as React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BookingWidget } from "../src/components/booking-widget.tsx";
import { CancellationPolicy } from "../src/components/cancellation-policy.tsx";
import { FavouritesBoard } from "../src/components/favourites-board.tsx";
import { GuestPicker, formatGuestSummary } from "../src/components/guest-picker.tsx";
import { LocationMap } from "../src/components/location-map.tsx";
import { MapPricePins } from "../src/components/map-price-pins.tsx";
import { OrderTracker } from "../src/components/order-tracker.tsx";
import { PhotoManager } from "../src/components/photo-manager.tsx";
import { PricingRulesEditor } from "../src/components/pricing-rules-editor.tsx";
import { ProcessTracker } from "../src/components/process-tracker.tsx";

// Audit round 2 · 17 Booking.

const checkIn = new Date(2026, 11, 20);
const checkOut = new Date(2026, 11, 22);

describe("an invalid currency never takes a booking view down", () => {
  it("BookingWidget, CancellationPolicy and PricingRulesEditor render with currency EURO", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(() => render(<BookingWidget nightlyPrice={100} currency="EURO" dates={{ from: checkIn, to: checkOut }} />)).not.toThrow();
    expect(() => render(<CancellationPolicy currency="EURO" total={100} checkIn={checkOut} tiers={[{ until: checkIn, refund: 1 }] as never} />)).not.toThrow();
    expect(() => render(<PricingRulesEditor currency="EURO" value={{ basePrice: 100 }} onValueChange={() => {}} />)).not.toThrow();
    warn.mockRestore();
  });
});

describe("OrderTracker / ProcessTracker with an invalid ETA", () => {
  it("renders without the ETA instead of throwing", () => {
    for (const variant of ["card", "page", "compact"] as const) {
      const { container, unmount } = render(<OrderTracker variant={variant} current="ordered" eta={{ from: new Date(NaN) }} />);
      expect(container.querySelector("[data-slot=order-tracker-eta]")).toBeNull();
      unmount();
    }
    expect(() => render(<ProcessTracker stages={[{ id: "a", label: "A" }]} current="a" eta={{ from: new Date(NaN) }} />)).not.toThrow();
  });

  it("an invalid end keeps the start", () => {
    const { container } = render(<OrderTracker current="ordered" eta={{ from: new Date(2026, 11, 20, 10), to: new Date(NaN) }} />);
    expect(container.querySelector("[data-slot=order-tracker-eta]")).not.toBeNull();
  });
});

describe("BookingWidget with a broken price", () => {
  for (const nightlyPrice of [-100, NaN]) {
    it(`nightlyPrice ${nightlyPrice}: no total, no Reserve to click`, () => {
      const onReserve = vi.fn();
      const { container } = render(<BookingWidget nightlyPrice={nightlyPrice} dates={{ from: checkIn, to: checkOut }} onReserve={onReserve} />);
      expect(container.textContent).not.toMatch(/-\$|NaN/);
      expect(container.querySelector("[data-slot=booking-widget-breakdown]")).toBeNull();
      expect(screen.getByRole("button", { name: "Reserve" })).toBeDisabled();
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });
  }

  it("a valid price still offers Reserve", () => {
    render(<BookingWidget nightlyPrice={100} dates={{ from: checkIn, to: checkOut }} />);
    expect(screen.getByRole("button", { name: "Reserve" })).toBeEnabled();
  });
});

describe("impossible numbers are not printed", () => {
  it("GuestPicker and formatGuestSummary", () => {
    const counts = { adults: NaN, children: -1, infants: Infinity, pets: NaN };
    const { container } = render(<GuestPicker value={counts} />);
    expect(container.textContent).not.toMatch(/NaN|-1|∞|Infinity/);
    expect(formatGuestSummary(counts)).not.toMatch(/NaN|-1|∞|Infinity/);
  });

  it("MapPricePins", () => {
    const { container } = render(<MapPricePins items={[{ id: "a", name: "Casa", price: NaN, position: { lat: 40, lng: -3 } }]} />);
    expect(container.innerHTML).not.toMatch(/NaN/);
  });

  it("FavouritesBoard", () => {
    const { container } = render(<FavouritesBoard lists={[{ id: "l", name: "Summer", photos: [], count: NaN }]} />);
    expect(container.textContent).not.toMatch(/NaN/);
  });

  it("LocationMap with a NaN position draws no NaN shapes", () => {
    const { container } = render(<LocationMap position={{ lat: NaN, lng: NaN }} title="Sóller" />);
    expect(container.innerHTML).not.toMatch(/NaN/);
    expect(container.textContent).toContain("Sóller");
  });
});

describe("unsafe URLs from data", () => {
  it("LocationMap never links a data: or javascript: href", () => {
    const { container } = render(
      <LocationMap
        position={{ lat: 40, lng: -3 }}
        links={[
          { label: "Data", href: "data:text/html,x" },
          { label: "Js", href: "javascript:alert(1)" },
          { label: "Maps", href: "https://maps.example.com/?q=1" },
        ]}
      />,
    );
    const hrefs = [...container.querySelectorAll("a")].map((a) => a.getAttribute("href"));
    expect(hrefs).toEqual(["https://maps.example.com/?q=1"]);
    expect(container.textContent).toContain("Data");
  });

  it("PhotoManager never renders a javascript: src", () => {
    const { container } = render(
      <PhotoManager
        groups={[
          {
            id: "g",
            title: "Kitchen",
            photos: [
              { id: "p1", src: "javascript:alert(1)" },
              { id: "p2", src: "/kitchen.jpg" },
            ],
          },
        ]}
        onGroupsChange={() => {}}
      />,
    );
    const srcs = [...container.querySelectorAll("img")].map((i) => i.getAttribute("src"));
    expect(srcs).not.toContain("javascript:alert(1)");
    expect(srcs).toContain("/kitchen.jpg");
  });
});

describe("LocationMap keeps map-app links", () => {
  it("geo: and maps: stay links, javascript: does not", () => {
    const { container } = render(
      <LocationMap
        title="Venue"
        position={{ lat: 41.38, lng: 2.17 }}
        links={[
          { label: "Open in maps", href: "geo:41.38,2.17" },
          { label: "Apple Maps", href: "maps:?q=41.38,2.17" },
          { label: "Bad", href: "javascript:alert(1)" },
        ]}
      />,
    );
    const hrefs = [...container.querySelectorAll("a")].map((a) => a.getAttribute("href"));
    expect(hrefs).toContain("geo:41.38,2.17");
    expect(hrefs).toContain("maps:?q=41.38,2.17");
    expect(hrefs.some((h) => h?.startsWith("javascript"))).toBe(false);
  });
});
