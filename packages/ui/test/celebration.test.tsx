import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Confetti, ConfettiButton, confetti, confettiMotion, useConfetti } from "../src/index.ts";
import { axeViolations } from "./axe.ts";

// --- canvas and rAF mocks ---------------------------------------------------
const calls: string[] = [];
function fakeContext(): CanvasRenderingContext2D {
  const target: Record<string, unknown> = {
    getImageData: () => ({ data: [255, 128, 184, 255] }),
  };
  return new Proxy(target, {
    get(t, key: string) {
      if (key in t) return t[key];
      return (...args: unknown[]) => {
        calls.push(key);
        return args;
      };
    },
    set(t, key: string, value) {
      t[key] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
}

let frames: FrameRequestCallback[] = [];
let now = 0;
function runFrames(count: number, step = 16.7) {
  for (let i = 0; i < count; i++) {
    const queue = frames;
    frames = [];
    now += step;
    for (const cb of queue) cb(now);
    if (!frames.length) break;
  }
}
async function flush() {
  await act(async () => {
    await Promise.resolve();
  });
}

beforeEach(() => {
  calls.length = 0;
  frames = [];
  now = 0;
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => fakeContext() as never);
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
    frames.push(cb);
    return frames.length;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
  document.documentElement.removeAttribute("data-motion");
});

afterEach(() => {
  confetti.reset();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.documentElement.removeAttribute("data-motion");
  document.querySelector("[data-kairos-announcer]")?.remove();
});

const canvases = () => document.querySelectorAll("[data-slot=confetti-canvas]");

describe("confetti()", () => {
  it("adds one decorative full-screen canvas, draws, and resolves and cleans up when done", async () => {
    const done = vi.fn();
    void confetti({ particleCount: 20, duration: 300 }).then(done);
    const canvas = canvases()[0] as HTMLCanvasElement;
    expect(canvases()).toHaveLength(1);
    expect(canvas.getAttribute("aria-hidden")).toBe("true");
    expect(canvas.style.pointerEvents).toBe("none");
    expect(canvas.style.position).toBe("fixed");
    expect(canvas.style.zIndex).toBe("var(--z-max, 9999)");
    expect(canvas.tabIndex).toBe(-1);
    runFrames(3);
    expect(calls).toContain("fill");
    runFrames(200);
    await flush();
    expect(done).toHaveBeenCalled();
    expect(canvases()).toHaveLength(0);
    expect(frames).toHaveLength(0);
  });

  it("shares one canvas between calls and sets zIndex", () => {
    void confetti({ particleCount: 5, zIndex: 40 });
    void confetti({ preset: "pop", origin: { clientX: 10, clientY: 10 } });
    expect(canvases()).toHaveLength(1);
    expect((canvases()[0] as HTMLElement).style.zIndex).toBe("40");
  });

  it("draws inside a container, positioned absolutely, and restores the container's position", async () => {
    const box = document.createElement("div");
    document.body.append(box);
    const done = vi.fn();
    void confetti({ container: box, particleCount: 10, duration: 200 }).then(done);
    const canvas = box.querySelector("[data-slot=confetti-canvas]") as HTMLElement;
    expect(canvas).not.toBeNull();
    expect(canvas.style.position).toBe("absolute");
    expect(box.style.position).toBe("relative");
    runFrames(200);
    await flush();
    expect(done).toHaveBeenCalled();
    expect(box.querySelector("canvas")).toBeNull();
    expect(box.style.position).toBe("");
    box.remove();
  });

  it("accepts every preset, origin kind and custom shapes", async () => {
    const el = document.createElement("button");
    document.body.append(el);
    const shapes = [{ path: "M0 0L24 0L12 24Z" }, { text: "🎉" }, "★", "ribbon", "half"] as const;
    const results = [
      confetti({ preset: "burst", origin: el, shapes: [...shapes], duration: 200 }),
      confetti({ preset: "cannons", duration: 200 }),
      confetti({ preset: "shower", duration: 200 }),
      confetti({ preset: "fireworks", origin: { current: el }, duration: 200 }),
      confetti({ preset: "pop", origin: { x: 0.5, y: 0.5 }, colors: ["highlight", "#ff0", "rgb(0 0 0)"], duration: 200 }),
    ];
    runFrames(600);
    await act(async () => {
      await Promise.all(results);
    });
    expect(calls).toContain("fillText");
    expect(calls).toContain("stroke");
    expect(canvases()).toHaveLength(0);
    el.remove();
  });

  it("stops a call through its AbortSignal", async () => {
    const controller = new AbortController();
    const done = vi.fn();
    void confetti({ signal: controller.signal, duration: 5000 }).then(done);
    runFrames(3);
    controller.abort();
    await flush();
    expect(done).toHaveBeenCalled();
    expect(canvases()).toHaveLength(0);
  });

  it("reset() clears everything and resolves", async () => {
    const done = vi.fn();
    void confetti({ duration: 5000 }).then(done);
    runFrames(2);
    confetti.reset();
    await flush();
    expect(done).toHaveBeenCalled();
    expect(canvases()).toHaveLength(0);
  });

  it("pauses while the tab is hidden", () => {
    void confetti({ duration: 5000 });
    runFrames(2);
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(frames).toHaveLength(0);
    hidden.mockReturnValue(false);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(frames).toHaveLength(1);
  });

  it("announces through the shared live region", async () => {
    vi.useFakeTimers();
    void confetti({ announce: "Order placed", motion: "off" });
    vi.advanceTimersByTime(100);
    vi.useRealTimers();
    expect(document.querySelector("[data-kairos-announcer]")?.textContent).toBe("Order placed");
  });
});

describe("motion tiers", () => {
  it("off draws nothing and resolves at once", async () => {
    document.documentElement.setAttribute("data-motion", "off");
    const done = vi.fn();
    void confetti().then(done);
    await flush();
    expect(done).toHaveBeenCalled();
    expect(canvases()).toHaveLength(0);
  });

  it("reduced shows a few still stickers that fade", async () => {
    const wrap = document.createElement("div");
    wrap.setAttribute("data-motion", "reduced");
    const button = document.createElement("button");
    wrap.append(button);
    document.body.append(wrap);
    expect(confettiMotion(button)).toBe("reduced");
    const done = vi.fn();
    void confetti({ origin: button, preset: "cannons" }).then(done);
    runFrames(1);
    const fills = calls.filter((c) => c === "fill").length;
    expect(fills).toBeGreaterThan(0);
    expect(fills).toBeLessThanOrEqual(7);
    runFrames(100);
    await flush();
    expect(done).toHaveBeenCalled();
    wrap.remove();
  });

  it("follows prefers-reduced-motion unless data-motion=full", () => {
    vi.spyOn(window, "matchMedia").mockImplementation((q: string) => ({ matches: q.includes("reduce") }) as MediaQueryList);
    expect(confettiMotion()).toBe("reduced");
    document.documentElement.setAttribute("data-motion", "full");
    expect(confettiMotion()).toBe("full");
  });
});

describe("<Confetti>", () => {
  it("fires on mount when fire is truthy and on each new value", async () => {
    const onComplete = vi.fn();
    const { rerender, container } = render(<Confetti fire={1} duration={200} onComplete={onComplete} />);
    const marker = container.querySelector("[data-slot=confetti]")!;
    expect(marker).toHaveAttribute("aria-hidden", "true");
    expect(marker).toHaveAttribute("data-state", "playing");
    expect(canvases()).toHaveLength(1);
    act(() => runFrames(300));
    await flush();
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(marker).toHaveAttribute("data-state", "idle");
    rerender(<Confetti fire={2} duration={200} onComplete={onComplete} />);
    expect(canvases()).toHaveLength(1);
    expect(await axeViolations(container)).toEqual([]);
  });

  it("does nothing while fire is falsy", () => {
    render(<Confetti fire={false} />);
    expect(canvases()).toHaveLength(0);
  });

  it("reads the motion tier from where it is placed", () => {
    render(
      <div data-motion="off">
        <Confetti fire />
      </div>,
    );
    expect(canvases()).toHaveLength(0);
  });
});

describe("useConfetti", () => {
  it("merges defaults with call options", () => {
    function Demo() {
      const fire = useConfetti({ motion: "off", announce: "Saved" });
      return <button onClick={() => void fire({ motion: "full" })}>Go</button>;
    }
    render(<Demo />);
    fireEvent.click(screen.getByRole("button", { name: "Go" }));
    expect(canvases()).toHaveLength(1);
  });
});

describe("<ConfettiButton>", () => {
  it("bursts from itself on click and keeps focus", async () => {
    const onClick = vi.fn();
    render(<ConfettiButton onClick={onClick}>Publish</ConfettiButton>);
    const button = screen.getByRole("button", { name: "Publish" });
    button.focus();
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalled();
    expect(canvases()).toHaveLength(1);
    expect(button).toHaveAttribute("data-slot", "confetti-button");
    expect(button).toHaveAttribute("data-state", "celebrating");
    expect(document.activeElement).toBe(button);
    expect(await axeViolations(document.body)).toEqual([]);
  });

  it("waits for an async onClick and celebrates only on success", async () => {
    let resolve!: () => void;
    let reject!: (e: Error) => void;
    const { rerender } = render(<ConfettiButton onClick={() => new Promise<void>((r) => (resolve = r))}>Pay</ConfettiButton>);
    const button = screen.getByRole("button", { name: "Pay" });
    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(canvases()).toHaveLength(0);
    await act(async () => resolve());
    expect(canvases()).toHaveLength(1);
    confetti.reset();
    rerender(<ConfettiButton onClick={() => new Promise<void>((_, r) => (reject = r))}>Pay</ConfettiButton>);
    fireEvent.click(button);
    await act(async () => reject(new Error("declined")));
    expect(canvases()).toHaveLength(0);
    expect(button).not.toHaveAttribute("aria-busy");
  });

  it("skips the burst when shouldFire returns false or the click is prevented", () => {
    render(
      <>
        <ConfettiButton shouldFire={() => false}>Unlike</ConfettiButton>
        <ConfettiButton onClick={(e) => e.preventDefault()}>Cancel</ConfettiButton>
      </>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Unlike" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(canvases()).toHaveLength(0);
  });
});

describe("server rendering", () => {
  it("renders the marker to a string without touching the DOM", async () => {
    const { renderToString } = await import("react-dom/server");
    const html = renderToString(<Confetti fire />);
    expect(html).toContain('data-slot="confetti"');
  });
});
