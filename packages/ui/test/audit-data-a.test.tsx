import * as React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { NumberFormat } from "../src/components/number-format.tsx";
import { Countdown, countdownParts } from "../src/components/countdown.tsx";
import { DataTablePagination } from "../src/components/data-table-pagination.tsx";

describe("Data display audit", () => {
  it("NumberFormat: an invalid currency or unit prints instead of throwing", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { container } = render(
      <>
        <NumberFormat value={1} format="currency" currency="EURO" />
        <NumberFormat value={2} format="unit" unit="banana" />
      </>,
    );
    const texts = [...container.querySelectorAll("data")].map((d) => d.textContent);
    expect(texts[0]).toMatch(/1/);
    expect(texts[1]).toMatch(/2/);
  });

  it("Countdown: an invalid date never prints NaN", () => {
    expect(countdownParts(Number.NaN)).toEqual({ total: 0, days: 0, hours: 0, minutes: 0, seconds: 0 });
    const { container } = render(<Countdown to="not-a-date" />);
    expect(container.textContent).not.toMatch(/NaN/);
  });

  it("DataTablePagination: a page past the end shows the last page's range", () => {
    render(<DataTablePagination pageIndex={99} pageSize={20} rowCount={30} onPageChange={() => {}} />);
    expect(screen.getByText(/Page 2 of 2/)).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/1,981/);
  });
});
