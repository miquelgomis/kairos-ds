import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Every announcement goes through the shared announcer: spy on it, keep its behaviour.
const announceSpy = vi.hoisted(() => vi.fn());
vi.mock("../src/lib/announce.ts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../src/lib/announce.ts")>();
  return {
    ...actual,
    announce: (...args: Parameters<typeof actual.announce>) => {
      announceSpy(...args);
      actual.announce(...args);
    },
  };
});

import {
  Announcer,
  BannerAction,
  Confetti,
  ConfettiButton,
  LoadingBar,
  LoadingOverlay,
  LocaleProvider,
  NotificationCenter,
  Progress,
  SecretCode,
  Skeleton,
  SkeletonTable,
  SkeletonText,
  Toaster,
  confetti,
  relativeTime,
  toast,
} from "../src/index.ts";

// --- canvas and rAF mocks (confetti draws on a canvas) ----------------------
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

beforeEach(() => {
  announceSpy.mockClear();
  frames = [];
  now = 0;
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    () =>
      new Proxy({ getImageData: () => ({ data: [255, 128, 184, 255] }) } as Record<string, unknown>, {
        get: (t, k: string) => (k in t ? t[k] : () => undefined),
        set: (t, k: string, v) => ((t[k] = v), true),
      }) as never,
  );
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
    frames.push(cb);
    return frames.length;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  confetti.reset();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const announced = () => announceSpy.mock.calls.map((c) => c[0] as string);

describe("NotificationCenter (ALTA 1, MEDIA 1)", () => {
  it("an invalid time renders the row without a time instead of throwing", () => {
    expect(() =>
      render(
        <NotificationCenter
          defaultOpen
          notifications={[
            { id: "1", title: "Bad date", time: new Date("x") },
            { id: "2", title: "NaN", time: NaN },
          ]}
        />,
      ),
    ).not.toThrow();
    expect(screen.getByText("Bad date")).toBeInTheDocument();
    expect(document.querySelectorAll("[data-slot=notification] time")).toHaveLength(0);
  });

  it("relativeTime survives an invalid locale, time zone and time", () => {
    const t = Date.UTC(2026, 0, 1);
    expect(() => relativeTime(t - 3_600_000, t, "not_a_locale!!")).not.toThrow();
    expect(relativeTime(t - 3_600_000, t, "not_a_locale!!")).toMatch(/hour|hr/);
    expect(() => relativeTime(t - 86_400_000 * 60, t, "en-US", "Foo/Bar")).not.toThrow();
    expect(relativeTime(new Date("x"), t)).toBe("");
    expect(relativeTime(NaN, t)).toBe("");
  });

  it("an unsafe href makes the row a button, not a link", () => {
    render(
      <NotificationCenter
        defaultOpen
        notifications={[
          { id: "1", title: "Data", time: Date.now(), href: "data:text/html,<script>alert(1)</script>" },
          { id: "2", title: "Safe", time: Date.now(), href: "/inbox/2" },
        ]}
      />,
    );
    expect(screen.getByText("Data").closest("[data-slot=notification]")?.tagName).toBe("BUTTON");
    expect(screen.getByText("Safe").closest("a")).toHaveAttribute("href", "/inbox/2");
  });

  it("announces only notifications with new ids, not the first load or a read one marked unread", () => {
    const a = { id: "a", title: "A", time: Date.now() };
    const b = { id: "b", title: "B", time: Date.now() };
    const { rerender } = render(<NotificationCenter notifications={[]} />);
    rerender(<NotificationCenter notifications={[a, b]} />);
    expect(announced().filter((m) => /new notification/.test(m))).toEqual([]);
    rerender(<NotificationCenter notifications={[{ ...a, read: true }, b]} />);
    rerender(<NotificationCenter notifications={[a, b]} />);
    expect(announced().filter((m) => /new notification/.test(m))).toEqual([]);
    rerender(<NotificationCenter notifications={[{ id: "c", title: "C", time: Date.now() }, a, b]} />);
    expect(announced().filter((m) => /new notification/.test(m))).toEqual(["1 new notification"]);
  });
});

describe("Announcer (MEDIA 2)", () => {
  it("speaks the same message again after it was cleared", async () => {
    const { rerender } = render(<Announcer message="Saved" />);
    await waitFor(() => expect(announced().filter((m) => m === "Saved")).toHaveLength(1));
    rerender(<Announcer message={null} />);
    rerender(<Announcer message="Saved" />);
    await waitFor(() => expect(announced().filter((m) => m === "Saved")).toHaveLength(2));
  });
});

describe("NaN numbers (MEDIA 3)", () => {
  it("LoadingBar with progress NaN has no NaN value or scale", () => {
    vi.useFakeTimers();
    render(<LoadingBar loading progress={NaN} />);
    act(() => vi.advanceTimersByTime(200));
    const bar = screen.getByRole("progressbar");
    expect(bar.getAttribute("aria-valuenow")).toBeNull();
    expect((bar.firstElementChild as HTMLElement).style.scale).not.toContain("NaN");
  });

  it("LoadingOverlay with progress NaN is indeterminate", () => {
    vi.useFakeTimers();
    render(
      <LoadingOverlay loading progress={NaN}>
        <p>Content</p>
      </LoadingOverlay>,
    );
    act(() => vi.advanceTimersByTime(200));
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBeNull();
    expect(document.body.innerHTML).not.toContain("NaN");
  });

  it("Progress with eta NaN prints and speaks no ETA", () => {
    render(<Progress value={40} label="Indexing" eta={NaN} />);
    expect(document.body.textContent).not.toContain("NaN");
    expect(screen.getByRole("progressbar").getAttribute("aria-valuetext") ?? "").not.toContain("left");
  });

  it("a toast with duration 0 or NaN runs its timer line on the default 5 s it closes on", () => {
    // Radix already closes such a toast after its 5 s default; the hairline said 0 ms / NaN ms.
    render(<Toaster />);
    act(() => {
      toast("Zero", { duration: 0 });
      toast("Not a number", { duration: NaN });
    });
    const timers = [...document.querySelectorAll<HTMLElement>("[data-slot=toast-timer]")];
    expect(timers).toHaveLength(2);
    for (const t of timers) expect(t.style.animationDuration).toBe("5000ms");
  });

  it("confetti with duration NaN and no velocity or gravity finishes; particleCount 0 draws nothing", async () => {
    const done = vi.fn();
    void confetti({ duration: NaN, velocity: 0, gravity: 0 }).then(done);
    runFrames(600);
    await Promise.resolve();
    await Promise.resolve();
    expect(done).toHaveBeenCalled();
    expect(document.querySelectorAll("[data-slot=confetti-canvas]")).toHaveLength(0);

    const none = vi.fn();
    void confetti({ particleCount: 0, preset: "shower" }).then(none);
    expect(document.querySelectorAll("[data-slot=confetti-canvas]")).toHaveLength(0);
    await Promise.resolve();
    expect(none).toHaveBeenCalled();
  });
});

describe("Confetti and ConfettiButton (MEDIA 4, 5)", () => {
  it("fire going false lets a full-screen burst finish: idle and onComplete", async () => {
    const onComplete = vi.fn();
    const { container, rerender } = render(<Confetti fire={1} duration={300} motion="full" onComplete={onComplete} />);
    const marker = container.querySelector("[data-slot=confetti]")!;
    expect(marker).toHaveAttribute("data-state", "playing");
    rerender(<Confetti fire={false} duration={300} motion="full" onComplete={onComplete} />);
    runFrames(200);
    await act(async () => {
      await Promise.resolve();
    });
    expect(marker).toHaveAttribute("data-state", "idle");
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("a rejected onClick is announced and handed to onError", async () => {
    const onError = vi.fn();
    const error = new Error("save failed");
    render(
      <ConfettiButton onError={onError} onClick={() => Promise.reject(error)}>
        Save
      </ConfettiButton>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(onError).toHaveBeenCalledWith(error);
    expect(announceSpy).toHaveBeenCalledWith(expect.any(String), "assertive");
  });
});

describe("SecretCode reset (MEDIA 6)", () => {
  it("reset clears the shown progress, so the next key counts again", () => {
    const onProgress = vi.fn();
    const { container } = render(
      <SecretCode effect="custom" sequence="ab" onProgress={onProgress}>
        {({ reset }) => (
          <button type="button" onClick={reset}>
            Reset
          </button>
        )}
      </SecretCode>,
    );
    const root = container.querySelector("[data-slot=secret-code]")!;
    fireEvent.keyDown(window, { key: "a" });
    expect(root).toHaveAttribute("data-progress", "1");
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(root).toHaveAttribute("data-progress", "0");
    onProgress.mockClear();
    fireEvent.keyDown(window, { key: "a" });
    expect(root).toHaveAttribute("data-progress", "1");
    expect(onProgress).toHaveBeenCalledWith(1, 2);
  });

  it("reset closes the takeover", async () => {
    render(
      <SecretCode effect="takeover" sequence="ab" motion="off">
        {({ trigger, reset }) => (
          <>
            <button type="button" onClick={trigger}>
              Trigger
            </button>
            <button type="button" id="reset" onClick={reset}>
              Reset
            </button>
          </>
        )}
      </SecretCode>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Trigger" }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    act(() => (document.getElementById("reset") as HTMLButtonElement).click());
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

describe("Skeleton (MEDIA 7, 8)", () => {
  it("children without loading stay visible to assistive tech", () => {
    render(
      <Skeleton>
        <h2>Visible heading</h2>
      </Skeleton>,
    );
    expect(screen.getByRole("heading", { name: "Visible heading" })).toBeInTheDocument();
  });

  it("NaN and negative counts fall back instead of emptying the shape", () => {
    const { container } = render(
      <>
        <SkeletonText lines={NaN} />
        <SkeletonTable rows={-2} columns={NaN} />
      </>,
    );
    expect(container.querySelectorAll("[data-slot=skeleton-text] [data-slot=skeleton-line]")).toHaveLength(3);
    expect(container.innerHTML).not.toContain("NaN");
    const header = container.querySelector("[data-slot=skeleton-table] .grid") as HTMLElement;
    expect(header.children).toHaveLength(4);
  });

  it("the mask gives focus back to the control that had it", () => {
    const view = (loading: boolean) => (
      <Skeleton loading={loading}>
        <div>
          <button type="button">Refresh</button>
        </div>
      </Skeleton>
    );
    const { rerender } = render(view(false));
    screen.getByRole("button", { name: "Refresh" }).focus();
    rerender(view(true));
    rerender(view(false));
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Refresh" }));
  });

  it("LoadingOverlay gives focus back after inert", () => {
    const view = (loading: boolean) => (
      <LoadingOverlay loading={loading} delay={0}>
        <button type="button">Refresh</button>
      </LoadingOverlay>
    );
    const { rerender } = render(view(false));
    const button = screen.getByRole("button", { name: "Refresh" });
    button.focus();
    rerender(view(true));
    // What a browser does when the focused element becomes inert.
    button.blur();
    expect(document.activeElement).toBe(document.body);
    rerender(view(false));
    expect(document.activeElement).toBe(button);
  });
});

describe("RTL and the toast cap (MEDIA 9, 10)", () => {
  it("BannerAction and the toast viewport use logical sides", () => {
    render(
      <LocaleProvider locale="ar">
        <BannerAction>Act</BannerAction>
        <Toaster />
      </LocaleProvider>,
    );
    expect(screen.getByText("Act").className).toContain("sm:ms-auto");
    const viewport = document.querySelector("[data-slot=toast-viewport]")!;
    expect(viewport.className).toContain("end-0");
    expect(viewport.className).not.toMatch(/(^|\s)right-0/);
  });

  it("a sixth toast never drops one that carries an action", () => {
    render(<Toaster />);
    const onClick = vi.fn();
    act(() => {
      toast("With action", { action: { label: "Undo", altText: "Undo from history", onClick }, duration: Infinity });
      for (let i = 1; i <= 6; i++) toast(`Plain ${i}`, { duration: Infinity });
    });
    expect(screen.getByText("With action")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Undo" })).toBeInTheDocument();
  });
});
