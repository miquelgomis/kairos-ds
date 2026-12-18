import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { readFileSync } from "node:fs";
import * as React from "react";
import { toCsv } from "../src/lib/csv.ts";
import { sanitizeImageSrc } from "../src/lib/url.ts";
import { toEmailColor } from "../src/lib/email-tokens.ts";
import { logicalKey } from "../src/lib/direction.ts";
import { scrollRegionFocus } from "../src/components/scroll-area.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "../src/components/popover.tsx";
import { themeScript } from "../src/index.ts";
import { LocaleProvider } from "../src/components/locale-provider.tsx";
import { ReviewDate } from "../src/components/review-list.tsx";
import { UnitInput } from "../src/components/unit-input.tsx";
import { PercentInput } from "../src/components/percent-input.tsx";
import { Gallery } from "../src/components/gallery.tsx";
import { Combobox } from "../src/components/combobox.tsx";
import { Gauge } from "../src/components/gauge.tsx";
import { ProgressRing } from "../src/components/progress-ring.tsx";
import { EmailButton, EmailLayout } from "../src/components/email-kit.tsx";
import { renderToStaticMarkup } from "react-dom/server";

describe("0.4.7 fixes", () => {
  it("focus outlines set a style, since outline-none clears it in Tailwind 4", () => {
    expect(scrollRegionFocus).toContain("focus-visible:outline-solid");
  });

  it("Tab past the last control of a non-modal popover goes on after the trigger", async () => {
    render(
      <>
        <Popover>
          <PopoverTrigger>Open</PopoverTrigger>
          <PopoverContent>
            <button type="button">Inside</button>
          </PopoverContent>
        </Popover>
        <button type="button">After</button>
      </>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    const inside = await screen.findByRole("button", { name: "Inside" });
    inside.focus();
    await userEvent.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "After" }));
  });

  it("themeScript lives in a module without 'use client' and is what the root entry exports", async () => {
    const source = readFileSync("src/lib/theme-script.ts", "utf8");
    expect(source).not.toMatch(/^\s*["']use client["']/m);
    const lib = await import("../src/lib/theme-script.ts");
    expect(themeScript).toBe(lib.themeScript);
  });

  it("ReviewDate prints the instant in the provider's zone", () => {
    render(
      <LocaleProvider locale="es-ES" timeZone="Europe/Madrid">
        <ReviewDate date={new Date("2026-12-14T23:00:00Z")} />
      </LocaleProvider>,
    );
    expect(document.querySelector("[data-slot=review-date]")?.textContent).toMatch(/15/);
    expect(document.querySelector("[data-slot=review-date]")?.getAttribute("datetime")).toBe("2026-12-15");
  });

  it("UnitInput posts the unit and PercentInput posts in its value mode", () => {
    const { container } = render(
      <form>
        <UnitInput name="dist" units={["kilometer", "mile"]} defaultValue={{ amount: 5, unit: "mile" }} />
        <PercentInput name="pct" valueMode="percent" defaultValue={25} />
      </form>,
    );
    const data = new FormData(container.querySelector("form")!);
    expect(data.get("dist")).toBe("5");
    expect(data.get("dist.unit")).toBe("mile");
    expect(data.getAll("pct")).toEqual(["25"]);
  });

  it("email theme colours can't close the <style>; EmailButton's VML drops javascript:", () => {
    expect(() => toEmailColor("red}</style><script>alert(1)</script><style>")).toThrow();
    expect(toEmailColor("#ff0000")).toBe("#ff0000");
    expect(toEmailColor("rgb(1 2 3 / 50%)")).toBe("rgb(1 2 3 / 50%)");
    const html = renderToStaticMarkup(
      <EmailLayout preheader="p">
        <EmailButton href="javascript:alert(3)">Go</EmailButton>
      </EmailLayout>,
    );
    expect(html).not.toMatch(/href="javascript:/i);
  });

  it("Gallery returns focus to the thumbnail and reads the arrows in RTL", async () => {
    const images = [
      { src: "/a.jpg", alt: "A" },
      { src: "/b.jpg", alt: "B" },
      { src: "/c.jpg", alt: "C" },
    ];
    render(<Gallery images={images} />);
    const thumbs = document.querySelectorAll<HTMLElement>("[data-slot=gallery-trigger]");
    await userEvent.click(thumbs[0]!);
    const dialog = await screen.findByRole("dialog");
    dialog.style.direction = "rtl";
    fireEvent.keyDown(dialog, { key: "ArrowLeft" });
    await waitFor(() => expect(screen.getByRole("dialog", { name: "B" })).toBeTruthy());
    fireEvent.keyDown(dialog, { key: "Escape" });
    await waitFor(() => expect(document.activeElement).toBe(thumbs[1]));
  });

  it("logicalKey swaps the horizontal arrows in RTL only", () => {
    const el = document.createElement("div");
    document.body.append(el);
    expect(logicalKey({ key: "ArrowLeft", currentTarget: el })).toBe("ArrowLeft");
    el.style.direction = "rtl";
    expect(logicalKey({ key: "ArrowLeft", currentTarget: el })).toBe("ArrowRight");
    expect(logicalKey({ key: "Home", currentTarget: el })).toBe("Home");
    el.remove();
  });

  it("Combobox points the trigger and the input at elements that exist", async () => {
    const options = [
      { value: "apple", label: "Apple" },
      { value: "banana", label: "Banana" },
    ];
    render(<Combobox aria-label="Fruit" options={options} />);
    const trigger = screen.getByRole("combobox", { name: "Fruit" });
    await userEvent.click(trigger);
    const list = await screen.findByRole("listbox");
    expect(trigger.getAttribute("aria-controls")).toBe(list.id);
    await userEvent.keyboard("{ArrowDown}");
    const input = document.querySelector<HTMLElement>("[cmdk-input]")!;
    await waitFor(() => {
      const id = input.getAttribute("aria-activedescendant");
      expect(id && document.getElementById(id)?.getAttribute("aria-selected")).toBe("true");
    });
    await userEvent.type(input, "ban");
    await waitFor(() => expect(document.getElementById(input.getAttribute("aria-activedescendant")!)?.textContent).toContain("Banana"));
  });

  it("quotes a cell holding ';' so a semicolon spreadsheet doesn't split it into a formula", () => {
    expect(toCsv([[";=2+5"]])).toBe('";=2+5"');
  });

  it("image sources keep only image-safe URLs", () => {
    expect(sanitizeImageSrc("javascript:alert(1)")).toBeNull();
    expect(sanitizeImageSrc("data:text/html,x")).toBeNull();
    expect(sanitizeImageSrc("data:image/png;base64,AAAA")).toBe("data:image/png;base64,AAAA");
    expect(sanitizeImageSrc("/img/a.png")).toBe("/img/a.png");
  });

  it("Gauge and ProgressRing keep aria-valuenow in range and survive NaN", () => {
    const { container } = render(
      <>
        <Gauge label="CPU" value={150} />
        <Gauge label="Disk" value={Number.NaN} />
        <ProgressRing label="Setup" value={150} />
      </>,
    );
    const [over, nan] = screen.getAllByRole("meter");
    expect(over!.getAttribute("aria-valuenow")).toBe("100");
    // Since the 0.4.18 audit, NaN is no reading: no aria-valuenow rather than a false 0.
    expect(nan!.hasAttribute("aria-valuenow")).toBe(false);
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("100");
    expect(container.innerHTML).not.toContain("NaN");
  });
});
