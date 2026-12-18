import * as React from "react";
import { render } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Combobox } from "../src/components/combobox.tsx";
import { CurrencyInput } from "../src/components/currency-input.tsx";
import { NumberField } from "../src/components/number-field.tsx";
import { PercentInput } from "../src/components/percent-input.tsx";
import { RangeSlider } from "../src/components/range-slider.tsx";
import { Rating } from "../src/components/rating.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../src/components/select.tsx";
import { Slider } from "../src/components/slider.tsx";
import { UnitInput } from "../src/components/unit-input.tsx";
import { formatCurrency, formatUnit, getCurrencyAffix, getUnitLabel } from "../src/lib/format.ts";

const quiet = () => vi.spyOn(console, "warn").mockImplementation(() => {});

describe("ALTA: an invalid currency or unit never throws in render", () => {
  it("CurrencyInput with currency EURO prerenders and shows the code as given", () => {
    const warn = quiet();
    const html = renderToString(<CurrencyInput aria-label="c" defaultValue={10} currency="EURO" name="c" />);
    expect(html).toContain("EURO");
    expect(() => render(<CurrencyInput aria-label="c" defaultValue={10} currency="EUR" currencies={["EUR", "EURO"]} />)).not.toThrow();
    warn.mockRestore();
  });

  it("UnitInput with an unknown unit prerenders and shows the unit as given", () => {
    const warn = quiet();
    const html = renderToString(<UnitInput aria-label="u" units={["furlong"]} defaultValue={{ amount: 1, unit: "furlong" }} />);
    expect(html).toContain("furlong");
    expect(() => render(<UnitInput aria-label="u" units={["kilometer", "furlong"]} defaultValue={{ amount: 1, unit: "kilometer" }} />)).not.toThrow();
    warn.mockRestore();
  });

  it("the shared helpers fall back instead of throwing; valid input is unchanged", () => {
    const warn = quiet();
    expect(getCurrencyAffix("EURO", "en-US")).toEqual({ symbol: "EURO", position: "prefix" });
    expect(getCurrencyAffix("USD", "en-US")).toEqual({ symbol: "$", position: "prefix" });
    expect(getUnitLabel("furlong", "en-US")).toBe("furlong");
    expect(getUnitLabel("kilometer", "en-US")).toBe("km");
    expect(formatCurrency(5, "EURO", "en-US")).toBe("5.00 EURO");
    expect(formatCurrency(5, "USD", "en-US")).toBe("$5.00");
    expect(formatUnit(2, "furlong", "en-US")).toBe("2 furlong");
    expect(formatUnit(2, "kilometer", "en-US")).toBe("2 km");
    expect(() => formatCurrency(5, "USD", "not_a_locale!!")).not.toThrow();
    warn.mockRestore();
  });
});

describe("The number family never shows, announces or submits NaN/Infinity", () => {
  it("NumberField, CurrencyInput, PercentInput, UnitInput, Slider and RangeSlider", () => {
    const { container } = render(
      <form>
        <NumberField aria-label="n" name="n" defaultValue={NaN} />
        <CurrencyInput aria-label="c" name="c" currency="EUR" defaultValue={NaN} />
        <PercentInput aria-label="p" name="p" defaultValue={Infinity} />
        <UnitInput aria-label="u" name="u" units={["kilometer"]} defaultValue={{ amount: NaN, unit: "kilometer" }} />
        <Slider aria-label="s" name="s" defaultValue={[NaN]} />
        <RangeSlider name="r" defaultValue={[NaN, Infinity]} />
      </form>,
    );
    const html = container.innerHTML;
    expect(html).not.toMatch(/NaN|∞|Infinity/);
    const data = [...new FormData(container.querySelector("form")!).entries()].map(([k, v]) => `${k}=${String(v)}`);
    expect(data.join("&")).not.toMatch(/NaN|Infinity/);
    expect(data).toContain("n=");
    expect(data).toContain("c=");
    expect(data).toContain("s=0");
    expect(data).toEqual(expect.arrayContaining(["r[]=0", "r[]=100"]));
  });

  it("Rating never announces NaN, Infinity or a value past max", () => {
    const label = (value: number) => {
      const { container, unmount } = render(<Rating readOnly value={value} />);
      const text = container.querySelector('[role="img"]')?.getAttribute("aria-label") ?? "";
      unmount();
      return text;
    };
    expect(label(NaN)).not.toMatch(/NaN/);
    expect(label(NaN)).toMatch(/no rating/i);
    expect(label(Infinity)).toBe("5 out of 5 stars");
    expect(label(99)).toBe("5 out of 5 stars");
    expect(label(3)).toBe("3 out of 5 stars");
  });
});

describe("Selections that match no option", () => {
  const options = [
    { value: "a", label: "Alpha" },
    { value: "b", label: "Beta" },
  ];

  it("Combobox multiple: a ghost id isn't submitted nor counted for maxSelected", () => {
    const { container } = render(
      <form>
        <Combobox multiple maxSelected={1} defaultValue={["ghost"]} name="m" options={options} aria-label="m" />
        <Combobox defaultValue="ghost" name="s" options={options} aria-label="s" />
      </form>,
    );
    const data = [...new FormData(container.querySelector("form")!).entries()].map(([k, v]) => `${k}=${String(v)}`);
    expect(data).not.toContain("m=ghost");
    expect(data).not.toContain("s=ghost");
  });

  it("Combobox shows the id once its option arrives", () => {
    const { container, rerender } = render(
      <form>
        <Combobox defaultValue="c" name="s" options={options} aria-label="s" />
      </form>,
    );
    expect(new FormData(container.querySelector("form")!).get("s")).toBe("");
    rerender(
      <form>
        <Combobox defaultValue="c" name="s" options={[...options, { value: "c", label: "Gamma" }]} aria-label="s" />
      </form>,
    );
    expect(new FormData(container.querySelector("form")!).get("s")).toBe("c");
  });

  it("Select with a value that matches no item submits nothing, not the first option", () => {
    const { container } = render(
      <form>
        <Select defaultValue="ghost" name="sel">
          <SelectTrigger aria-label="sel">
            <SelectValue placeholder="Pick" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="a">Alpha</SelectItem>
            <SelectItem value="b">Beta</SelectItem>
          </SelectContent>
        </Select>
        <Select defaultValue="b" name="ok">
          <SelectTrigger aria-label="ok">
            <SelectValue placeholder="Pick" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="a">Alpha</SelectItem>
            <SelectItem value="b">Beta</SelectItem>
          </SelectContent>
        </Select>
      </form>,
    );
    const form = new FormData(container.querySelector("form")!);
    expect(form.get("sel") ?? "").toBe("");
    expect(form.get("ok")).toBe("b");
    expect(container.textContent).toContain("Beta");
  });
});
