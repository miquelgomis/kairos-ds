import * as React from "react";
import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { PeriodGrid } from "../src/components/month-picker.tsx";
import { SaveBar } from "../src/components/save-bar.tsx";

describe("PeriodGrid: arrows toward the disabled end of the page", () => {
  const grid = (disabledFrom: number) => {
    const cells = Array.from({ length: 12 }, (_, i) => ({ key: String(i), label: `C${i}`, fullLabel: `Cell ${i}`, disabled: i >= disabledFrom }));
    render(<PeriodGrid title="T" cells={cells} onSelect={() => {}} onPrevious={() => {}} onNext={() => {}} previousLabel="Prev" nextLabel="Next" canPrevious={false} canNext={false} />);
    return (i: number) => screen.getByRole("button", { name: `C${i}, Cell ${i}` });
  };

  it("Arrow Down past the max lands on the last month that can be picked", () => {
    const cell = grid(6); // months 6–11 are past maxValue
    cell(4).focus();
    fireEvent.keyDown(cell(4), { key: "ArrowDown" });
    expect(document.activeElement).toBe(cell(5));
  });

  it("stays put when nothing ahead can be picked", () => {
    const cell = grid(6);
    cell(5).focus();
    fireEvent.keyDown(cell(5), { key: "ArrowDown" });
    expect(document.activeElement).toBe(cell(5));
  });
});

describe("SaveBar: open from mount on a bare page", () => {
  it("closing never leaves focus on <body>", () => {
    function Page() {
      const [open, setOpen] = React.useState(true);
      return (
        <div>
          <SaveBar open={open} onDiscard={() => setOpen(false)} />
        </div>
      );
    }
    render(<Page />);
    const discard = screen.getByRole("button", { name: "Discard" });
    discard.focus();
    fireEvent.click(discard);
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement?.isConnected).toBe(true);
  });
});
