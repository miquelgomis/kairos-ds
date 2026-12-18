import * as React from "react";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CountryFlag, CountryLabel, FlagGroup, getCountryOptions, getCountryName, getFlagName } from "../src/components/country-flag.tsx";
import { hasCountryName, sortCountriesByName, getCountryRegion, resolveCountryCodes } from "../src/lib/countries.ts";

describe("CountryFlag with a missing code", () => {
  it.each([null, undefined, 42, ""])("code=%s renders the unknown-region placeholder", (code) => {
    const { container } = render(<CountryFlag code={code as unknown as string} />);
    const flag = container.querySelector('[data-slot="country-flag"]')!;
    expect(flag.getAttribute("aria-label")).toMatch(/unknown region/i);
    expect(flag.hasAttribute("data-missing")).toBe(true);
  });

  it("CountryLabel and FlagGroup don't throw on null codes", () => {
    expect(() => render(<CountryLabel code={null as unknown as string} />)).not.toThrow();
    const { container } = render(<FlagGroup codes={["FR", null as unknown as string]} />);
    expect(container.querySelectorAll('[data-slot="flag-group-item"]').length).toBe(1);
  });

  it("the helpers read a missing code as unknown, never throw", () => {
    const bad = null as unknown as string;
    expect(getCountryName(bad)).toMatch(/unknown region/i);
    expect(getFlagName(bad)).toMatch(/unknown region/i);
    expect(hasCountryName(bad)).toBe(false);
    expect(getCountryRegion(bad)).toBeUndefined();
    expect(resolveCountryCodes(["FR", bad])).toEqual(["FR"]);
  });
});

describe("Invalid locales fall back instead of throwing", () => {
  it("getCountryOptions with a locale Intl can't read", () => {
    const options = getCountryOptions({ allow: ["DE", "FR"], locale: "not_a_locale!!" });
    expect(options.map((o) => o.label)).toEqual(["France", "Germany"]);
  });

  it("sortCountriesByName and getCountryName", () => {
    expect(sortCountriesByName(["DE", "FR"], "not_a_locale!!")).toEqual(["FR", "DE"]);
    expect(getCountryName("DE", "not_a_locale!!")).toBe("Germany");
  });
});
