import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  KONAMI,
  KONAMI_TOUCH,
  SecretCode,
  KonamiCode,
  confetti,
  createSequenceMatcher,
  parseSequence,
  partyMode,
  swipesFor,
  useHotkey,
  useKeySequence,
  type KeySequenceOptions,
} from "../src/index.ts";
import { axeViolations } from "./axe.ts";

// --- canvas, rAF and WAAPI mocks (confetti draws on a canvas) --------------
const animations: { el: Element; cancel: ReturnType<typeof vi.fn> }[] = [];
beforeEach(() => {
  animations.length = 0;
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    () =>
      new Proxy({ getImageData: () => ({ data: [255, 128, 184, 255] }) } as Record<string, unknown>, {
        get: (t, k: string) => (k in t ? t[k] : () => undefined),
        set: (t, k: string, v) => ((t[k] = v), true),
      }) as never,
  );
  vi.stubGlobal("requestAnimationFrame", () => 1);
  vi.stubGlobal("cancelAnimationFrame", () => {});
  (Element.prototype as unknown as { animate: unknown }).animate = function (this: Element) {
    const cancel = vi.fn();
    animations.push({ el: this, cancel });
    return { cancel } as unknown as Animation;
  };
  document.documentElement.removeAttribute("data-motion");
  document.documentElement.removeAttribute("style");
});

afterEach(() => {
  confetti.reset();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  delete (Element.prototype as unknown as { animate?: unknown }).animate;
});

const konami = (target: Window | Element = window) => {
  for (const key of KONAMI) fireEvent.keyDown(target, { key });
};

function Probe({ sequence = KONAMI, onMatch, ...options }: { sequence?: string | readonly string[]; onMatch: () => void } & KeySequenceOptions) {
  const s = useKeySequence(sequence, onMatch, options);
  return (
    <div>
      <output data-testid="progress">{s.progress}</output>
      <button type="button" onClick={() => s.feed("ArrowUp")}>
        Up
      </button>
    </div>
  );
}

describe("sequence parsing and matching", () => {
  it("parses arrays, spaced keys, words and arrows", () => {
    expect(parseSequence("kairos")).toEqual(["k", "a", "i", "r", "o", "s"]);
    expect(parseSequence("ArrowUp ArrowUp B a")).toEqual(["arrowup", "arrowup", "b", "a"]);
    expect(parseSequence("↑↑↓↓←→←→ba")).toEqual(parseSequence(KONAMI));
    expect(swipesFor(KONAMI)).toEqual([...KONAMI_TOUCH]);
  });

  it("keeps the longest tail that still starts the sequence", () => {
    const m = createSequenceMatcher<string, string>(parseSequence(KONAMI), (a, b) => a === b, { timeout: 0 });
    // ↑ ↑ ↑ ↓ ↓ … : the third ↑ is not a mistake that throws everything away.
    const input = ["arrowup", ...parseSequence(KONAMI)];
    const results = input.map((k) => m.push(k));
    expect(results.at(-1)).toEqual({ progress: 10, matched: true });
    expect(results[2]).toEqual({ progress: 2, matched: false });
    expect(m.progress).toBe(0);
  });

  it("useHotkey still matches sequences after a false start", () => {
    const handler = vi.fn();
    const P = () => {
      useHotkey("g i", handler);
      return null;
    };
    render(<P />);
    for (const key of ["g", "g", "i"]) fireEvent.keyDown(window, { key });
    expect(handler).toHaveBeenCalledTimes(1);
  });
});

describe("useKeySequence", () => {
  it("matches the Konami code, ignoring modifiers and case, with partial restarts", () => {
    const onMatch = vi.fn();
    render(<Probe onMatch={onMatch} />);
    fireEvent.keyDown(window, { key: "ArrowUp" });
    fireEvent.keyDown(window, { key: "Shift" });
    konami();
    expect(onMatch).toHaveBeenCalledTimes(1);
    // Capital letters and a ⌘ shortcut in the middle
    for (const key of KONAMI.slice(0, 8)) fireEvent.keyDown(window, { key });
    fireEvent.keyDown(window, { key: "r", metaKey: true });
    fireEvent.keyDown(window, { key: "B", shiftKey: true });
    fireEvent.keyDown(window, { key: "A", shiftKey: true });
    expect(onMatch).toHaveBeenCalledTimes(2);
  });

  it("reports progress and starts over after the timeout", () => {
    vi.useFakeTimers();
    const onProgress = vi.fn();
    const onMatch = vi.fn();
    render(<Probe onMatch={onMatch} onProgress={onProgress} timeout={1000} />);
    fireEvent.keyDown(window, { key: "ArrowUp" });
    fireEvent.keyDown(window, { key: "ArrowUp" });
    expect(screen.getByTestId("progress")).toHaveTextContent("2");
    expect(onProgress).toHaveBeenLastCalledWith(2, 10);
    act(() => void vi.advanceTimersByTime(1100));
    expect(screen.getByTestId("progress")).toHaveTextContent("0");
    expect(onProgress).toHaveBeenLastCalledWith(0, 10);
    // A slow typist misses the window between two keys.
    for (const key of KONAMI.slice(0, 5)) fireEvent.keyDown(window, { key });
    act(() => void vi.advanceTimersByTime(1600));
    for (const key of KONAMI.slice(5)) fireEvent.keyDown(window, { key });
    expect(onMatch).not.toHaveBeenCalled();
  });

  it("ignores typing in fields unless allowed, and words work", async () => {
    const onMatch = vi.fn();
    const { rerender } = render(
      <>
        <input aria-label="Name" />
        <Probe sequence="kairos" onMatch={onMatch} />
      </>,
    );
    await userEvent.type(screen.getByRole("textbox"), "kairos");
    expect(onMatch).not.toHaveBeenCalled();
    rerender(
      <>
        <input aria-label="Name" />
        <Probe sequence="kairos" onMatch={onMatch} allowInInputs />
      </>,
    );
    await userEvent.type(screen.getByRole("textbox"), "kairos");
    expect(onMatch).toHaveBeenCalledTimes(1);
  });

  it("fires once with once, and feed() enters steps from buttons", () => {
    const onMatch = vi.fn();
    render(<Probe sequence={["ArrowUp", "ArrowUp"]} onMatch={onMatch} once />);
    fireEvent.click(screen.getByRole("button", { name: "Up" }));
    fireEvent.click(screen.getByRole("button", { name: "Up" }));
    expect(onMatch).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(window, { key: "ArrowUp" });
    fireEvent.keyDown(window, { key: "ArrowUp" });
    expect(onMatch).toHaveBeenCalledTimes(1);
  });

  it("Enter on a focused pad button presses it without breaking the code", () => {
    const onMatch = vi.fn();
    render(<Probe sequence={["ArrowUp", "ArrowUp"]} onMatch={onMatch} />);
    const up = screen.getByRole("button", { name: "Up" });
    fireEvent.keyDown(up, { key: "Enter" });
    fireEvent.click(up);
    fireEvent.keyDown(up, { key: "Enter" });
    fireEvent.click(up);
    expect(onMatch).toHaveBeenCalledWith("feed");
  });

  it("scopes to an element", () => {
    const onMatch = vi.fn();
    const Scoped = () => {
      const ref = React.useRef<HTMLDivElement>(null);
      useKeySequence("ab", onMatch, { target: ref });
      return (
        <div ref={ref}>
          <button type="button">Inside</button>
        </div>
      );
    };
    render(<Scoped />);
    fireEvent.keyDown(window, { key: "a" });
    fireEvent.keyDown(window, { key: "b" });
    expect(onMatch).not.toHaveBeenCalled();
    const inside = screen.getByRole("button", { name: "Inside" });
    fireEvent.keyDown(inside, { key: "a" });
    fireEvent.keyDown(inside, { key: "b" });
    expect(onMatch).toHaveBeenCalledTimes(1);
  });

  it("matches swipes and taps on touch screens", () => {
    const onMatch = vi.fn();
    render(<Probe onMatch={onMatch} touch />);
    const swipe = (dx: number, dy: number) => {
      fireEvent.touchStart(document.body, { touches: [{ clientX: 200, clientY: 300 }], changedTouches: [{ clientX: 200, clientY: 300 }] });
      fireEvent.touchEnd(document.body, { touches: [], changedTouches: [{ clientX: 200 + dx, clientY: 300 + dy }] });
    };
    const moves: Record<string, [number, number]> = { up: [0, -80], down: [0, 80], left: [-80, 0], right: [80, 0], tap: [2, 1] };
    for (const step of KONAMI_TOUCH) swipe(...moves[step]!);
    expect(onMatch).toHaveBeenCalledTimes(1);
    expect(onMatch).toHaveBeenCalledWith("touch");
  });

  it("does nothing during server rendering", () => {
    expect(() => renderToString(<SecretCode effect={["celebration", "party", "takeover"]} hint />)).not.toThrow();
    const html = renderToString(<Probe onMatch={() => {}} />);
    expect(html).toContain("0");
  });
});

describe("SecretCode effects", () => {
  it("celebration: fires confetti, announces and calls onMatch", async () => {
    const onMatch = vi.fn();
    render(<SecretCode onMatch={onMatch} />);
    konami();
    expect(onMatch).toHaveBeenCalledWith({ source: "keyboard", count: 1 });
    expect(document.querySelector("[data-slot=confetti-canvas]")).not.toBeNull();
    await waitFor(() => expect(document.querySelector("[data-kairos-announcer]")).toHaveTextContent("Secret code unlocked"));
    expect(document.querySelector("[data-slot=secret-code]")).toHaveAttribute("data-state", "unlocked");
  });

  it("party: paints the tokens, wiggles, and restores exactly", async () => {
    vi.useFakeTimers();
    const root = document.documentElement;
    root.style.setProperty("--primary", "red");
    render(
      <SecretCode effect="party" duration={2000} colors={["green", "blue"]}>
        <button type="button" data-slot="button">
          Wiggle
        </button>
      </SecretCode>,
    );
    // jsdom has no layout: give the button a box so it counts as visible.
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ width: 80, height: 32, top: 10, left: 10, right: 90, bottom: 42, x: 10, y: 10, toJSON() {} } as DOMRect);
    konami();
    expect(root.getAttribute("data-party")).toBe("full");
    expect(root.style.getPropertyValue("--primary")).not.toBe("red");
    expect(root.style.getPropertyValue("--highlight")).not.toBe("");
    expect(animations.some((a) => a.el.textContent === "Wiggle")).toBe(true);
    await act(async () => void vi.advanceTimersByTime(2100));
    expect(root.hasAttribute("data-party")).toBe(false);
    expect(root.style.getPropertyValue("--primary")).toBe("red");
    expect(root.style.getPropertyValue("--highlight")).toBe("");
    expect(animations.every((a) => a.cancel.mock.calls.length > 0)).toBe(true);
  });

  it("party: reduced motion swaps the palette once without movement; unmount restores", () => {
    document.documentElement.setAttribute("data-motion", "reduced");
    const { unmount } = render(
      <SecretCode effect="party">
        <button type="button" data-slot="button">
          Still
        </button>
      </SecretCode>,
    );
    konami();
    expect(document.documentElement.getAttribute("data-party")).toBe("reduced");
    expect(document.documentElement.style.getPropertyValue("--sun")).not.toBe("");
    expect(animations).toHaveLength(0);
    unmount();
    expect(document.documentElement.hasAttribute("data-party")).toBe(false);
    expect(document.documentElement.style.getPropertyValue("--sun")).toBe("");
  });

  it("off: no visuals, but onMatch and the announcement still happen", async () => {
    document.documentElement.setAttribute("data-motion", "off");
    const onMatch = vi.fn();
    render(<SecretCode effect={["celebration", "party", "rain"]} onMatch={onMatch} message="Unlocked" />);
    konami();
    expect(onMatch).toHaveBeenCalledTimes(1);
    expect(document.querySelector("[data-slot=confetti-canvas]")).toBeNull();
    expect(document.documentElement.hasAttribute("data-party")).toBe(false);
    await waitFor(() => expect(document.querySelector("[data-kairos-announcer]")).toHaveTextContent("Unlocked"));
  });

  it("rain: showers of the given shapes, stopped on unmount", () => {
    vi.useFakeTimers();
    const { unmount } = render(<SecretCode effect="rain" sequence="ab" duration={3000} shapes={[{ text: "🌸" }]} />);
    fireEvent.keyDown(window, { key: "a" });
    fireEvent.keyDown(window, { key: "b" });
    act(() => void vi.advanceTimersByTime(10));
    expect(document.querySelector("[data-slot=confetti-canvas]")).not.toBeNull();
    unmount();
    act(() => void vi.advanceTimersByTime(3000));
    expect(document.querySelector("[data-slot=confetti-canvas]")).toBeNull();
  });

  it("takeover: a dialog with the code, focus trapped and returned", async () => {
    render(
      <>
        <button type="button">Before</button>
        <SecretCode effect="takeover" sequence="ab" takeover={{ title: "You found it", description: "30% off.", code: "KONAMI30" }} />
      </>,
    );
    const before = screen.getByRole("button", { name: "Before" });
    before.focus();
    fireEvent.keyDown(before, { key: "a" });
    fireEvent.keyDown(before, { key: "b" });
    const dialog = await screen.findByRole("dialog", { name: "You found it" });
    expect(dialog).toHaveAccessibleDescription("30% off.");
    expect(dialog).toHaveTextContent("KONAMI30");
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(await axeViolations(document.body)).toEqual([]);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(before);
  });

  it("custom: render prop, trigger and reset; KonamiCode is the same component", () => {
    expect(KonamiCode).toBe(SecretCode);
    render(
      <SecretCode effect="custom" sequence="xy">
        {({ unlocked, trigger, reset }) => (
          <div>
            <p>{unlocked ? "Debug panel" : "Locked"}</p>
            <button type="button" onClick={trigger}>
              Trigger
            </button>
            <button type="button" onClick={reset}>
              Reset
            </button>
          </div>
        )}
      </SecretCode>,
    );
    expect(screen.getByText("Locked")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "x" });
    fireEvent.keyDown(window, { key: "y" });
    expect(screen.getByText("Debug panel")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(screen.getByText("Locked")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Trigger" }));
    expect(screen.getByText("Debug panel")).toBeInTheDocument();
  });

  it("two instances listen independently; hint dots fill", async () => {
    const a = vi.fn();
    const b = vi.fn();
    const { container } = render(
      <>
        <SecretCode effect="custom" sequence="ab" onMatch={a} hint />
        <SecretCode effect="custom" sequence="cd" onMatch={b} />
      </>,
    );
    fireEvent.keyDown(window, { key: "a" });
    expect(container.querySelectorAll("[data-slot=secret-code-dot][data-state=on]")).toHaveLength(1);
    fireEvent.keyDown(window, { key: "b" });
    expect(a).toHaveBeenCalledTimes(1);
    expect(b).not.toHaveBeenCalled();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("sound plays from the match when given", () => {
    const sound = vi.fn();
    render(<SecretCode effect="custom" sequence="ab" sound={sound} />);
    fireEvent.keyDown(window, { key: "a" });
    expect(sound).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: "b" });
    expect(sound).toHaveBeenCalledTimes(1);
  });

  it("partyMode resolves and restores on abort", async () => {
    const controller = new AbortController();
    const el = document.createElement("div");
    document.body.append(el);
    const done = partyMode({ target: el, motion: "full", signal: controller.signal });
    expect(el.getAttribute("data-party")).toBe("full");
    controller.abort();
    await done;
    expect(el.hasAttribute("data-party")).toBe(false);
    expect(el.hasAttribute("style")).toBe(false);
    el.remove();
  });
});
