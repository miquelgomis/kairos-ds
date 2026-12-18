import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FavouritesBoard, ListingCard, ListingCardBody, ListingCardMedia, ListingCardTitle, ReservationCard } from "../src/areas/booking.ts";

// Audit 0.4.17, theme 17 (Booking): catalogue and backend URLs are sanitised before they become links or image sources.

const svg = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 5'/>";
const unsafe = /^\s*(javascript|vbscript|data:text)/i;

function expectSafe(container: HTMLElement) {
  for (const a of container.querySelectorAll("a")) expect(a.getAttribute("href") ?? "").not.toMatch(unsafe);
  for (const img of container.querySelectorAll("img")) expect(img.getAttribute("src") ?? "").not.toMatch(unsafe);
}

describe("ListingCard", () => {
  it("drops data:, vbscript: and javascript: hrefs and photo sources, keeps safe photos", () => {
    const { container } = render(
      <ListingCard>
        <ListingCardMedia
          name="Casa Azul"
          href="data:text/html,<script>alert(1)</script>"
          images={[
            { src: "javascript:alert(1)", alt: "Bad" },
            { src: svg, alt: "Living room" },
          ]}
        />
        <ListingCardBody>
          <ListingCardTitle href="vbscript:x">Sóller</ListingCardTitle>
        </ListingCardBody>
      </ListingCard>,
    );
    expectSafe(container);
    expect(container.querySelector("a")).toBeNull();
    expect([...container.querySelectorAll("img")].map((i) => i.getAttribute("src"))).toEqual([svg]);
  });
});

describe("ReservationCard", () => {
  it("drops an unsafe href and image", () => {
    const { container } = render(
      <ReservationCard
        title="Casa Azul"
        image="javascript:alert(1)"
        checkIn={new Date(2030, 4, 12)}
        checkOut={new Date(2030, 4, 17)}
        status="upcoming"
        href="data:text/html,<script>alert(1)</script>"
      />,
    );
    expectSafe(container);
    expect(container.querySelector("a")).toBeNull();
    expect(container.textContent).toContain("Casa Azul");
  });

  it("does not throw on an invalid check-in", () => {
    expect(() =>
      render(<ReservationCard title="Casa Azul" checkIn={new Date(Number.NaN)} checkOut={new Date(2030, 4, 17)} status="upcoming" />),
    ).not.toThrow();
  });
});

describe("FavouritesBoard", () => {
  it("drops an unsafe list href and photo", () => {
    const { container } = render(
      <FavouritesBoard lists={[{ id: "a", name: "Summer", href: "vbscript:x", photos: ["javascript:alert(1)", svg], count: 2 }]} />,
    );
    expectSafe(container);
    expect(container.querySelector("a")).toBeNull();
  });
});
