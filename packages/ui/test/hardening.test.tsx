import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  AuditLog,
  Combobox,
  comboboxFilter,
  Field,
  FieldLabel,
  getCountryOptions,
  Input,
  LocaleProvider,
  PendingDeletion,
  Slider,
  toIsoDate,
} from "../src/index.ts";
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from "../src/components/carousel.tsx";
import { axeViolations } from "./axe.ts";

/* -------------------------------------------------------------------------- */
/* Combobox search                                                             */
/* -------------------------------------------------------------------------- */

describe("Combobox filter", () => {
  it("matches accent- and case-insensitively, prefix first, with no fuzzy matches", () => {
    expect(comboboxFilter("AT", "osterr", ["Österreich", "Austria", "AT"])).toBeGreaterThan(0);
    // cmdk's default would score these loose subsequences; ours hides them.
    expect(comboboxFilter("TL", "osterr", ["Osttimor", "Timor-Leste", "TL"])).toBe(0);
    expect(comboboxFilter("DE", "osterr", ["Deutschland", "Germany", "DE"])).toBe(0);
    const prefix = comboboxFilter("ES", "esp", ["España", "Spain", "ES"]);
    const inner = comboboxFilter("x", "esp", ["Desperado"]);
    expect(prefix).toBeGreaterThan(inner);
    expect(inner).toBeGreaterThan(0);
    // Word prefix beats a plain substring; multi-word queries match word starts.
    expect(comboboxFilter("nz", "zea", ["New Zealand"])).toBeGreaterThan(comboboxFilter("x", "eal", ["New Zealand"]));
    expect(comboboxFilter("nz", "new zea", ["New Zealand"])).toBeGreaterThan(0);
    // One letter matches word starts only.
    expect(comboboxFilter("x", "a", ["Spain"])).toBe(0);
    // The value matches by prefix (ISO codes, slugs).
    expect(comboboxFilter("gb", "gb", ["United Kingdom"])).toBeGreaterThan(0);
    expect(comboboxFilter("x", "", ["Anything"])).toBe(1);
  });

  it("lists only real matches in the country picker, prefix matches first", async () => {
    render(<Combobox aria-label="Country" options={getCountryOptions({ locale: "de-DE" })} />);
    await userEvent.click(screen.getByRole("combobox", { name: "Country" }));
    await userEvent.type(screen.getByRole("combobox", { name: "Search…" }), "osterr");
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["Österreich"]);
    await userEvent.clear(screen.getByRole("combobox", { name: "Search…" }));
    await userEvent.type(screen.getByRole("combobox", { name: "Search…" }), "gu");
    const names = screen.getAllByRole("option").map((o) => o.textContent ?? "");
    // Names starting with "Gu" come before names that only contain it.
    const firstInner = names.findIndex((n) => !n.toLowerCase().startsWith("gu"));
    expect(names.slice(0, firstInner).length).toBeGreaterThan(0);
    expect(names.slice(firstInner).every((n) => !n.toLowerCase().startsWith("gu"))).toBe(true);
  });

  it("takes a custom filter", async () => {
    const options = [
      { value: "a", label: "Alpha" },
      { value: "b", label: "Beta" },
    ];
    render(<Combobox aria-label="Pick" options={options} filter={(value, search) => (value === search ? 1 : 0)} />);
    await userEvent.click(screen.getByRole("combobox", { name: "Pick" }));
    await userEvent.type(screen.getByRole("combobox", { name: "Search…" }), "b");
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["Beta"]);
  });
});

/* -------------------------------------------------------------------------- */
/* Carousel direction                                                          */
/* -------------------------------------------------------------------------- */

function Slides({ setApi, ...props }: Partial<React.ComponentProps<typeof Carousel>>) {
  return (
    <Carousel label="Plans" setApi={setApi} {...props}>
      <CarouselContent>
        {["One", "Two", "Three"].map((p, i) => (
          <CarouselItem key={p} index={i}>
            {p}
          </CarouselItem>
        ))}
      </CarouselContent>
    </Carousel>
  );
}

describe("Carousel direction", () => {
  beforeAll(() => {
    class ObserverStub {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    }
    const g = globalThis as unknown as Record<string, unknown>;
    g.IntersectionObserver ??= ObserverStub;
    g.ResizeObserver ??= ObserverStub;
  });

  it("reads dir from an ancestor and passes it to Embla", async () => {
    let api: CarouselApi;
    render(
      <div dir="rtl">
        <Slides setApi={(a) => (api = a)} />
      </div>,
    );
    const root = screen.getByRole("region", { name: "Plans" });
    expect(root).toHaveAttribute("data-direction", "rtl");
    await act(async () => {});
    expect(api!.internalEngine().options.direction).toBe("rtl");
  });

  it("reads dir from <html> and lets the prop win", () => {
    document.documentElement.setAttribute("dir", "rtl");
    try {
      const { unmount } = render(<Slides />);
      expect(screen.getByRole("region", { name: "Plans" })).toHaveAttribute("data-direction", "rtl");
      unmount();
      render(<Slides direction="ltr" />);
      expect(screen.getByRole("region", { name: "Plans" })).toHaveAttribute("data-direction", "ltr");
    } finally {
      document.documentElement.removeAttribute("dir");
    }
  });

  it("defaults to ltr and never widens its parent", () => {
    render(<Slides />);
    const root = screen.getByRole("region", { name: "Plans" });
    expect(root).toHaveAttribute("data-direction", "ltr");
    expect(root).toHaveClass("min-w-0");
    expect(root.querySelector("[data-slot=carousel-viewport]")).toHaveClass("min-w-0", "overflow-hidden");
  });
});

/* -------------------------------------------------------------------------- */
/* Hydration-safe absolute dates                                               */
/* -------------------------------------------------------------------------- */

describe("absolute dates on the server", () => {
  const at = Date.UTC(2026, 11, 14, 23, 30, 5); // late evening UTC: the next day east of UTC, 18:30 in New York
  const clock = (timeZone?: string) => new Intl.DateTimeFormat("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone }).format(at);
  const longDate = (timeZone?: string) => new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone }).format(at);
  let tz: string | undefined;
  beforeEach(() => {
    tz = process.env.TZ;
    process.env.TZ = "America/New_York";
  });
  afterEach(() => {
    if (tz === undefined) delete process.env.TZ;
    else process.env.TZ = tz;
  });

  const entries = [{ id: "1", at, actor: { name: "Ana", type: "human" as const }, action: "Approved refund" }];

  it("prints UTC when no zone is set, whatever the server's zone", () => {
    expect(clock()).not.toBe(clock("UTC")); // the process zone really differs
    const html = renderToString(<AuditLog entries={entries} filterable={false} />);
    expect(html).toContain(clock("UTC"));
    expect(html).not.toContain(clock("America/New_York"));
    const deletion = renderToString(<PendingDeletion date={new Date(at)} />);
    expect(deletion).toContain(longDate("UTC"));
  });

  it("uses the LocaleProvider time zone when set", () => {
    const html = renderToString(
      <LocaleProvider locale="en-US" timeZone="Asia/Tokyo">
        <AuditLog entries={entries} filterable={false} />
        <PendingDeletion date={new Date(at)} />
      </LocaleProvider>,
    );
    expect(html).toContain(clock("Asia/Tokyo"));
    expect(html).toContain(longDate("Asia/Tokyo"));
  });

  it("keeps calendar dates on their day in <time dateTime>", () => {
    expect(toIsoDate(new Date(2026, 9, 14))).toBe("2026-10-14"); // local midnight, any zone
    expect(toIsoDate(at, "UTC")).toBe("2026-12-14");
    expect(toIsoDate(at, "Asia/Tokyo")).toBe("2026-12-15");
  });

  it("switches to the browser zone after hydration", () => {
    render(<AuditLog entries={entries} filterable={false} />);
    expect(screen.getAllByText(clock())[0]).toBeInTheDocument();
  });
});

/* -------------------------------------------------------------------------- */
/* Field label id                                                              */
/* -------------------------------------------------------------------------- */

describe("FieldLabel id", () => {
  it("keeps a custom id and points the control's aria-labelledby at it", async () => {
    const { baseElement } = render(
      <Field>
        <FieldLabel id="email-label">Email</FieldLabel>
        <Input type="email" />
      </Field>,
    );
    const label = screen.getByText("Email");
    expect(label).toHaveAttribute("id", "email-label");
    const input = screen.getByRole("textbox", { name: "Email" });
    expect(input).toHaveAttribute("aria-labelledby", "email-label");
    expect(await axeViolations(baseElement)).toEqual([]);
  });

  it("generates an id otherwise, and an explicit aria-label wins", () => {
    render(
      <>
        <Field>
          <FieldLabel>Name</FieldLabel>
          <Input />
        </Field>
        <Field>
          <FieldLabel>Visible</FieldLabel>
          <Input aria-label="Search orders" />
        </Field>
      </>,
    );
    const name = screen.getByRole("textbox", { name: "Name" });
    expect(name.getAttribute("aria-labelledby")).toBe(screen.getByText("Name").id);
    expect(screen.getByRole("textbox", { name: "Search orders" })).not.toHaveAttribute("aria-labelledby");
  });

  it("names non-labelable controls from the custom id", () => {
    render(
      <Field>
        <FieldLabel id="volume-label">Volume</FieldLabel>
        <Slider defaultValue={[40]} />
      </Field>,
    );
    expect(screen.getByRole("slider")).toHaveAttribute("aria-labelledby", "volume-label");
  });
});
