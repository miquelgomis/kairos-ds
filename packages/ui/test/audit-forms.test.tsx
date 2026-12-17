import * as React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

const announced = vi.hoisted(() => [] as string[]);
vi.mock("../src/lib/announce.ts", () => ({
  announce: (message: string) => {
    announced.push(message);
  },
}));

import { Form, FormErrorSummary, LocaleProvider, Price, SaveBar, resolveLocale, useLocale } from "../src/index.ts";
import { RepeaterField } from "../src/dnd.ts";
import * as root from "../src/index.ts";
import * as format from "../src/lib/format.ts";

async function frames(n = 3) {
  for (let i = 0; i < n; i++) {
    await act(async () => {
      await new Promise((r) => requestAnimationFrame(() => r(null)));
    });
  }
}

afterEach(() => {
  vi.restoreAllMocks();
  announced.length = 0;
});

// ── A1 ───────────────────────────────────────────────────────────────────
describe("A1 LocaleProvider with an unusable currency or time zone", () => {
  it("falls back to the locale's currency instead of crashing the first Price", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const html = renderToString(
      <LocaleProvider locale="es-ES" currency="EURO">
        <Price amount={100} />
      </LocaleProvider>,
    );
    expect(html).toContain("€");
    expect(warn).toHaveBeenCalled();
    expect(resolveLocale({ locale: "es-ES", currency: "EU" }).currency).toBe("EUR");
    expect(resolveLocale({ locale: "en-US", currency: "" }).currency).toBe("USD");
    expect(resolveLocale({ locale: "en-US", currency: "eur" }).currency).toBe("EUR");
    expect(resolveLocale({ locale: "ja-JP", currency: "GBP" }).currency).toBe("GBP");
  });

  it("drops a time zone Intl can't read", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    let zone: string | undefined = "unset";
    function Probe() {
      zone = useLocale().timeZone;
      return null;
    }
    render(
      <LocaleProvider locale="es-ES" timeZone="Foo/Bar">
        <Probe />
      </LocaleProvider>,
    );
    expect(zone).toBeUndefined();
  });
});

// ── A2 ───────────────────────────────────────────────────────────────────
describe("A2 format helpers from the package root are server-safe", () => {
  it("the root exports the lib/format functions themselves, not the client module's re-exports", () => {
    for (const name of ["formatNumber", "formatCurrency", "formatDate", "formatDateTime", "formatPercent", "parseNumberInput", "getWeekInfo"] as const) {
      expect(root[name], name).toBe(format[name]);
    }
    // The barrel exports them from lib/format explicitly, so a bundler doesn't take them from the "use client" module.
    const barrel = readFileSync(resolve(import.meta.dirname, "../src/areas/forms-inputs.ts"), "utf8");
    const block = /export \{([^}]*)\} from "\.\.\/lib\/format\.ts";/.exec(barrel)?.[1] ?? "";
    expect(block).toMatch(/\bformatNumber\b/);
    expect(block).toMatch(/\bformatCurrency\b/);
    expect(readFileSync(resolve(import.meta.dirname, "../src/lib/format.ts"), "utf8")).not.toMatch(/^\s*["']use client["']/m);
  });
});

// ── M1 ───────────────────────────────────────────────────────────────────
describe("M1 FormErrorSummary autoFocus and re-renders", () => {
  it("doesn't take focus back when the same errors arrive as a new array", async () => {
    function Page() {
      const [text, setText] = React.useState("");
      return (
        <form>
          <FormErrorSummary autoFocus errors={[{ target: "email", message: "Enter an email" }]} />
          <input aria-label="Email" name="email" value={text} onChange={(e) => setText(e.target.value)} />
        </form>
      );
    }
    render(<Page />);
    const input = screen.getByLabelText("Email");
    expect(document.activeElement).toBe(screen.getByRole("alert"));
    const user = userEvent.setup();
    await user.click(input);
    await user.keyboard("abc");
    expect(document.activeElement).toBe(input);
    expect(input).toHaveValue("abc");
  });

  it("takes focus when the list changes, and on each submit inside Form", async () => {
    function Page({ errors }: { errors: { target: string; message: string }[] }) {
      return (
        <Form onSubmit={(e) => e.preventDefault()}>
          <FormErrorSummary autoFocus errors={errors} />
          <input aria-label="Email" name="email" aria-invalid />
          <button type="submit">Send</button>
        </Form>
      );
    }
    const { rerender } = render(<Page errors={[{ target: "email", message: "Enter an email" }]} />);
    const input = screen.getByLabelText("Email");
    input.focus();
    rerender(<Page errors={[{ target: "email", message: "Enter a valid email" }]} />);
    expect(document.activeElement).toBe(screen.getByRole("alert"));
    input.focus();
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    await frames();
    expect(document.activeElement).toBe(screen.getByRole("alert"));
  });
});

// ── M2 ───────────────────────────────────────────────────────────────────
describe("M2 FormErrorSummary with a failing onNavigate", () => {
  it("reports the error and still focuses the field", async () => {
    const report = vi.fn();
    vi.stubGlobal("reportError", report);
    const rejections: unknown[] = [];
    const onRejection = (reason: unknown) => rejections.push(reason);
    process.on("unhandledRejection", onRejection);
    try {
      render(
        <form>
          <FormErrorSummary
            errors={[{ target: "email", message: "Enter an email" }]}
            onNavigate={async () => {
              throw new Error("step failed");
            }}
          />
          <input aria-label="Email" name="email" />
        </form>,
      );
      fireEvent.click(screen.getByRole("link", { name: "Enter an email" }));
      await frames(4);
      expect(document.activeElement).toBe(screen.getByLabelText("Email"));
      expect(report).toHaveBeenCalled();
      expect(rejections).toEqual([]);
    } finally {
      process.off("unhandledRejection", onRejection);
      vi.unstubAllGlobals();
    }
  });

  it("follows the #hash when the field isn't in the page", async () => {
    vi.stubGlobal("reportError", vi.fn());
    try {
      render(
        <FormErrorSummary
          errors={[{ target: "missing", message: "Missing field" }]}
          onNavigate={() => {
            throw new Error("nope");
          }}
        />,
      );
      fireEvent.click(screen.getByRole("link", { name: "Missing field" }));
      await frames(2);
      expect(window.location.hash).toBe("#missing");
    } finally {
      window.location.hash = "";
      vi.unstubAllGlobals();
    }
  });
});

// ── M3 ───────────────────────────────────────────────────────────────────
describe("M3 Form focuses the first focusable invalid control", () => {
  it("skips a disabled and a hidden invalid control", async () => {
    render(
      <Form onSubmit={(e) => e.preventDefault()}>
        <input aria-label="Locked" aria-invalid disabled />
        <div hidden>
          <input aria-label="Hidden" aria-invalid />
        </div>
        <input aria-label="Name" aria-invalid />
        <button type="submit">Send</button>
      </Form>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    await frames();
    expect(document.activeElement).toBe(screen.getByLabelText("Name"));
  });
});

// ── M4 / M5 / M6 RepeaterField ───────────────────────────────────────────
type Guest = { name: string };
function Guests({ value, min, onValueChange }: { value?: Guest[]; min?: number; onValueChange?: (rows: Guest[]) => void }) {
  return (
    <RepeaterField<Guest>
      name="guests"
      legend="Guests"
      value={value}
      defaultValue={value ? undefined : [{ name: "Ana" }]}
      min={min}
      onValueChange={onValueChange}
      createRow={() => ({ name: "" })}
      itemLabel={(_, i) => `Guest ${i + 1}`}
      renderRow={({ row, name }) => <input aria-label={`${name("name")}`} name={name("name")} defaultValue={row.name} />}
    />
  );
}

describe("M4 RepeaterField controlled rows changed by the parent", () => {
  it("removing the first row from outside removes its input, not the last one", () => {
    const ana = { name: "Ana" };
    const ben = { name: "Ben" };
    const { rerender, container } = render(<Guests value={[ana, ben]} />);
    rerender(<Guests value={[ben]} />);
    const inputs = container.querySelectorAll<HTMLInputElement>("input[name^=guests]");
    expect(inputs).toHaveLength(1);
    expect(inputs[0]!.value).toBe("Ben");
  });

  it("swapping rows from outside moves their inputs", () => {
    const ana = { name: "Ana" };
    const ben = { name: "Ben" };
    const { rerender, container } = render(<Guests value={[ana, ben]} />);
    rerender(<Guests value={[ben, ana]} />);
    const values = [...container.querySelectorAll<HTMLInputElement>("input[name^=guests]")].map((i) => i.value);
    expect(values).toEqual(["Ben", "Ana"]);
  });

  it("a row replaced by an edited copy keeps its input (and focus)", () => {
    function Parent() {
      const [rows, setRows] = React.useState<Guest[]>([{ name: "Ana" }, { name: "Ben" }]);
      return (
        <RepeaterField<Guest>
          name="guests"
          value={rows}
          onValueChange={setRows}
          createRow={() => ({ name: "" })}
          renderRow={({ row, index, name }) => (
            <input
              aria-label={name("name")}
              name={name("name")}
              value={row.name}
              onChange={(e) => setRows((prev) => prev.map((r, i) => (i === index ? { ...r, name: e.target.value } : r)))}
            />
          )}
        />
      );
    }
    render(<Parent />);
    const input = screen.getByLabelText("guests[0].name");
    input.focus();
    fireEvent.change(input, { target: { value: "Anna" } });
    expect(screen.getByLabelText("guests[0].name")).toBe(input);
    expect(document.activeElement).toBe(input);
  });
});

describe("M5 RepeaterField and form reset", () => {
  it("goes back to the starting rows", async () => {
    const { container } = render(
      <form>
        <Guests />
      </form>,
    );
    const form = container.querySelector("form")!;
    fireEvent.click(screen.getByRole("button", { name: "Add item" }));
    expect(container.querySelectorAll("[data-slot=repeater-field-row]")).toHaveLength(2);
    act(() => form.reset());
    expect(container.querySelectorAll("[data-slot=repeater-field-row]")).toHaveLength(1);
    // Removing the default row, then resetting, brings it back.
    fireEvent.click(screen.getByRole("button", { name: "Remove Guest 1" }));
    expect(container.querySelectorAll("[data-slot=repeater-field-row]")).toHaveLength(0);
    act(() => form.reset());
    const inputs = container.querySelectorAll<HTMLInputElement>("input[name^=guests]");
    expect(inputs).toHaveLength(1);
    expect(inputs[0]!.value).toBe("Ana");
  });
});

describe("M6 focus after a removal never falls to the page", () => {
  it("RepeaterField: a neighbour with nothing enabled sends focus to Add", () => {
    render(
      <RepeaterField<Guest>
        name="guests"
        min={1}
        defaultValue={[{ name: "a" }, { name: "b" }]}
        createRow={() => ({ name: "" })}
        reorderable={false}
        itemLabel={(_, i) => `Guest ${i + 1}`}
        renderRow={({ row }) => <span>{row.name}</span>}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Remove Guest 1" }));
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Add item" }));
  });

  it("SaveBar: closing with focus on Save returns focus to where it came from", () => {
    function Page() {
      const [open, setOpen] = React.useState(true);
      return (
        <>
          <input aria-label="Title" />
          <SaveBar open={open} onSave={() => setOpen(false)} onDiscard={() => setOpen(false)} />
        </>
      );
    }
    render(<Page />);
    const title = screen.getByLabelText("Title");
    title.focus();
    const save = screen.getByRole("button", { name: "Save" });
    save.focus();
    expect(document.activeElement).toBe(save);
    fireEvent.click(save);
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
    expect(document.activeElement).toBe(title);
  });

  it("SaveBar: with no origin, focus goes to <main>", () => {
    function Page() {
      const [open, setOpen] = React.useState(true);
      return (
        <main>
          <SaveBar open={open} onDiscard={() => setOpen(false)} />
        </main>
      );
    }
    const { container } = render(<Page />);
    const discard = screen.getByRole("button", { name: "Discard" });
    discard.focus();
    fireEvent.click(discard);
    expect(document.activeElement).toBe(container.querySelector("main"));
  });
});

// ── M7 ───────────────────────────────────────────────────────────────────
describe("M7 SaveBar announces once per opening", () => {
  it("doesn't announce again when the message changes while open", () => {
    const { rerender } = render(<SaveBar open message="Unsaved changes" />);
    rerender(<SaveBar open message="Unsaved changes (2 fields)" />);
    rerender(<SaveBar open message="Unsaved changes (3 fields)" />);
    expect(announced.filter((m) => m.startsWith("Unsaved changes"))).toHaveLength(1);
    rerender(<SaveBar open={false} message="Unsaved changes" />);
    rerender(<SaveBar open message="Unsaved changes" />);
    expect(announced.filter((m) => m.startsWith("Unsaved changes"))).toHaveLength(2);
  });
});
