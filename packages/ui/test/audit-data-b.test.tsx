import * as React from "react";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CountryFlag, getCountryOptions, getCountryName } from "../src/components/country-flag.tsx";

describe("Country names never fall back to the raw code", () => {
  it("an unknown code reads as Unknown region", () => {
    expect(getCountryName("XX")).toMatch(/unknown region/i);
    const { container } = render(<CountryFlag code="XX" />);
    expect(container.querySelector("[aria-label]")?.getAttribute("aria-label")).toMatch(/unknown region/i);
  });

  it("getCountryOptions leaves out codes with no name", () => {
    const values = getCountryOptions({ allow: ["FR", "XX"] }).map((o) => o.value);
    expect(values).toContain("FR");
    expect(values).not.toContain("XX");
  });
});
