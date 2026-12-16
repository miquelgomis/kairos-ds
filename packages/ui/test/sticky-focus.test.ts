import { describe, expect, it, vi } from "vitest";
import type * as React from "react";
import { revealPastStickyStart } from "../src/lib/sticky-focus.ts";

const rect = (left: number, right: number, top = 0, bottom = 40) => ({ left, right, top, bottom, x: left, y: top, width: right - left, height: bottom - top, toJSON: () => ({}) }) as DOMRect;

function setup(dir: "ltr" | "rtl", cell: DOMRect) {
  const scroller = document.createElement("div");
  scroller.style.direction = dir;
  const sticky = document.createElement("div");
  sticky.className = "sticky start-0";
  sticky.style.position = "sticky";
  const target = document.createElement("button");
  scroller.append(sticky, target);
  document.body.append(scroller);
  scroller.getBoundingClientRect = () => rect(0, 400);
  sticky.getBoundingClientRect = () => (dir === "ltr" ? rect(0, 120) : rect(280, 400));
  target.getBoundingClientRect = () => cell;
  scroller.scrollBy = vi.fn() as unknown as typeof scroller.scrollBy;
  revealPastStickyStart({ currentTarget: scroller, target } as unknown as React.FocusEvent<HTMLElement>);
  scroller.remove();
  return scroller.scrollBy as unknown as ReturnType<typeof vi.fn>;
}

describe("revealPastStickyStart", () => {
  it("scrolls a cell out from under the sticky start column", () => {
    expect(setup("ltr", rect(60, 160))).toHaveBeenCalledWith({ left: -64 });
    expect(setup("rtl", rect(240, 340))).toHaveBeenCalledWith({ left: 64 });
  });

  it("leaves a cell that is already clear", () => {
    expect(setup("ltr", rect(200, 300))).not.toHaveBeenCalled();
  });
});
