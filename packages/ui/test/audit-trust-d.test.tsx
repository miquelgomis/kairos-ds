// Audit 14 · Trust & control: Interrupt leaves Escape to an open listbox or popover (MEDIA 5).
import { fireEvent, render } from "@testing-library/react";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { Interrupt } from "../src/index.ts";

describe("MEDIA 5: Escape with a listbox or popover open does not stop the agent", () => {
  for (const [name, markup] of [
    ["an open listbox", '<div role="listbox" data-state="open"></div>'],
    ["an expanded combobox", '<input role="combobox" aria-expanded="true" />'],
    ["an open popover", "<div data-radix-popper-content-wrapper><div>Popover</div></div>"],
  ] as const) {
    it(`ignores Escape with ${name}`, () => {
      const stop = vi.fn();
      render(<Interrupt status="running" onStop={stop} />);
      const host = document.createElement("div");
      host.innerHTML = markup;
      document.body.append(host);
      fireEvent.keyDown(document.body, { key: "Escape" });
      expect(stop).not.toHaveBeenCalled();
      host.remove();
      fireEvent.keyDown(document.body, { key: "Escape" });
      expect(stop).toHaveBeenCalledTimes(1);
    });
  }
});
