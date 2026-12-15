import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import * as React from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { buildIcs } from "../src/components/add-to-calendar.tsx";
import { CsvImport } from "../src/components/csv-import.tsx";
import { useDataTableEngine, type DataTableColumn } from "../src/components/data-table-core.tsx";
import { DatePicker } from "../src/components/date-picker.tsx";
import { DateField } from "../src/components/date-field.tsx";
import { checkFiles } from "../src/components/dropzone.tsx";
import { EmbedBlock } from "../src/components/embed-block.tsx";
import { Field, FieldLabel } from "../src/components/field.tsx";
import { Form } from "../src/components/form.tsx";
import { Input } from "../src/components/input.tsx";
import { Link } from "../src/components/link.tsx";
import { NumberField } from "../src/components/number-field.tsx";
import { markdownToHtml } from "../src/components/rich-text-editor.tsx";
import { themeScript } from "../src/components/theme-toggle.tsx";
import { BasicMarkdown } from "../src/lib/basic-markdown.tsx";
import { isFormulaLike, parseCsv, toCsv } from "../src/lib/csv.ts";
import { matchesAccept, RASTER_IMAGE_TYPES } from "../src/lib/files.ts";
import { hiddenDateValue } from "../src/lib/format.ts";
import { isExternalUrl, sanitizeUrl } from "../src/lib/url.ts";

describe("CSV formulas", () => {
  it("DataTable's export escapes formulas in cells and headers, and keeps numbers", () => {
    const rows = [
      { name: "=2+5+cmd|' /C calc'!A0", note: "+2+5", amount: -3 },
      { name: "@SUM(1+1)", note: "\t=2+5", amount: 4 },
      { name: ' =HYPERLINK("https://evil","x")', note: "-2+5", amount: 0 },
    ];
    type Row = (typeof rows)[number];
    const columns: DataTableColumn<Row>[] = [
      { id: "name", header: "Name", accessor: (r: (typeof rows)[number]) => r.name },
      { id: "note", header: "=Label", accessor: (r: (typeof rows)[number]) => r.note },
      { id: "amount", header: "Amount", accessor: (r: (typeof rows)[number]) => r.amount },
    ];
    const { result } = renderHook(() => useDataTableEngine({ columns, data: rows }));
    const lines = result.current.toCsv().split("\r\n");
    expect(lines[0]).toBe("Name,'=Label,Amount");
    expect(lines[1]).toBe("'=2+5+cmd|' /C calc'!A0,'+2+5,-3");
    expect(lines[2]).toBe("'@SUM(1+1),'\t=2+5,4");
    expect(lines[3]).toBe(`"' =HYPERLINK(""https://evil"",""x"")",'-2+5,0`);
  });

  it("lib/csv escapes after leading spaces and no-break spaces, and pipes", () => {
    for (const text of [" =2+5", "  +2+5", "\u00a0=2+5", "|2+5", "\t1"]) expect(isFormulaLike(text)).toBe(true);
    for (const text of ["2+5", "%20 off", "hello = world", ""]) expect(isFormulaLike(text)).toBe(false);
    expect(toCsv([["\u00a0=1+1"]])).toBe("'\u00a0=1+1");
  });

  it("parseCsv keeps a column named __proto__", () => {
    const { records } = parseCsv("a,__proto__\n1,2\n");
    expect(Object.keys(records[0]!)).toEqual(["a", "__proto__"]);
    expect(records[0]!["__proto__"]).toBe("2");
    expect(Object.getPrototypeOf(records[0]!)).toBe(Object.prototype);
  });
});

describe("URLs", () => {
  it("sanitizeUrl strips control characters before the scheme check", () => {
    expect(sanitizeUrl("\u0001javascript:alert(1)")).toBeNull();
    expect(sanitizeUrl("\u000edata:text/html;base64,AAAA")).toBeNull();
    expect(sanitizeUrl("java\tscript:alert(1)")).toBeNull();
    expect(sanitizeUrl(" javascript:alert(1)")).toBeNull();
    expect(sanitizeUrl("ja\u0001vascript:x")).toBeNull();
    expect(sanitizeUrl("https://example.com/a")).toBe("https://example.com/a");
    expect(sanitizeUrl("/docs#x")).toBe("/docs#x");
    expect(sanitizeUrl("mailto:a@b.c")).toBe("mailto:a@b.c");
  });

  it("markdownToHtml and BasicMarkdown never emit a hidden javascript: link", () => {
    const html = markdownToHtml("[x](\u0001javascript:location='//evil.example')");
    expect(html).not.toContain("href");
    const { container } = render(<BasicMarkdown>{"[x](\u0001javascript:alert(1))"}</BasicMarkdown>);
    expect(container.querySelector("a")).toBeNull();
  });

  it("Link treats /\\host as external and gives any new tab noopener", () => {
    expect(isExternalUrl("/\\evil.example")).toBe(true);
    expect(isExternalUrl("/local")).toBe(false);
    render(
      <>
        <Link href="/local" target="_blank">
          local
        </Link>
        <Link href="/\evil.example">evil</Link>
        <Link href="/x" target="_blank" rel="opener">
          opener
        </Link>
      </>,
    );
    expect(screen.getByText("local").closest("a")).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByText("evil").closest("a")).toHaveAttribute("target", "_blank");
    expect(screen.getByText("opener").closest("a")).toHaveAttribute("rel", "opener");
  });

  it("themeScript can't be closed by a value", () => {
    const script = themeScript("k</script><script>alert(1)//", "system");
    expect(script).not.toContain("</script>");
    expect(script).toContain("\\u003c/script>");
  });
});

describe("Form", () => {
  it("ignores submits while an async onSubmit runs, and survives a rejection", async () => {
    let finish!: (v?: unknown) => void;
    const onSubmit = vi.fn((event: React.FormEvent) => {
      event.preventDefault();
      return new Promise((resolve, reject) => (finish = (v) => (v === "fail" ? reject(new Error("500")) : resolve(v))));
    });
    const onSubmitError = vi.fn();
    render(
      <Form onSubmit={onSubmit} onSubmitError={onSubmitError} aria-label="f">
        <Input aria-label="name" />
        <button type="submit">Send</button>
      </Form>,
    );
    const form = screen.getByRole("form");
    fireEvent.submit(form);
    fireEvent.submit(form);
    fireEvent.submit(form);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(form).toHaveAttribute("data-state", "submitting");
    await act(async () => finish("fail"));
    expect(onSubmitError).toHaveBeenCalledTimes(1);
    expect(form).toHaveAttribute("data-state", "idle");
    fireEvent.submit(form);
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });

  it("shows pending and drops a second submit while a function action runs", async () => {
    let finish!: () => void;
    const action = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    render(
      <Form action={action} aria-label="f">
        <button type="submit">Send</button>
      </Form>,
    );
    const form = screen.getByRole("form");
    const button = screen.getByRole("button");
    await act(async () => fireEvent.click(button));
    expect(form).toHaveAttribute("data-state", "submitting");
    await act(async () => fireEvent.click(button));
    expect(action).toHaveBeenCalledTimes(1);
    await act(async () => finish());
    expect(form).toHaveAttribute("data-state", "idle");
  });
});

describe("Native form values", () => {
  it("date hidden inputs carry the local calendar day", () => {
    const day = new Date(2026, 11, 15);
    expect(hiddenDateValue(day)).toBe("2026-12-15");
    expect(hiddenDateValue(new Date(2026, 11, 15, 23, 30))).toBe("2026-12-15");
    expect(hiddenDateValue(day, "minute")).toBe(day.toISOString());
    const { container } = render(
      <form>
        <DatePicker name="date" defaultValue={day} />
        <DateField name="field" defaultValue={day} aria-label="d" />
      </form>,
    );
    const data = new FormData(container.querySelector("form")!);
    expect(data.get("date")).toBe("2026-12-15");
    expect(data.get("field")).toBe("2026-12-15");
  });

  it("disabled controls send nothing", () => {
    const { container } = render(
      <form>
        <DatePicker name="date" defaultValue={new Date(2026, 0, 2)} disabled />
        <NumberField name="n" defaultValue={42} disabled aria-label="n" />
      </form>,
    );
    const data = new FormData(container.querySelector("form")!);
    expect(data.has("date")).toBe(false);
    expect(data.has("n")).toBe(false);
  });

  it("a control's own id moves the label's htmlFor", () => {
    render(
      <Field>
        <FieldLabel>Name</FieldLabel>
        <Input id="mi-input" />
      </Field>,
    );
    expect(screen.getByText("Name")).toHaveAttribute("for", "mi-input");
    expect(screen.getByLabelText("Name")).toHaveAttribute("id", "mi-input");
  });
});

describe("Files", () => {
  const file = (name: string, type: string, size = 10) => new File([new Uint8Array(size)], name, { type });

  it("image pickers leave SVG out by default", () => {
    expect(matchesAccept(file("a.svg", "image/svg+xml"), RASTER_IMAGE_TYPES)).toBe(false);
    expect(matchesAccept(file("a.png", "image/png"), RASTER_IMAGE_TYPES)).toBe(true);
    expect(checkFiles([file("evil.svg", "image/svg+xml")], { accept: RASTER_IMAGE_TYPES }).rejected).toHaveLength(1);
  });

  it("* and */* accept anything", () => {
    expect(matchesAccept(file("a.bin", "application/octet-stream"), "*/*")).toBe(true);
    expect(matchesAccept(file("a.bin", ""), "*")).toBe(true);
  });

  it("CsvImport reads at most maxRows and says so", async () => {
    const csv = ["email", ...Array.from({ length: 5 }, (_, i) => `a${i}@x.es`)].join("\n");
    render(<CsvImport fields={[{ id: "email", label: "email" }]} onImport={() => {}} defaultCsv={csv} maxRows={3} />);
    // defaultCsv opens on the mapping step.
    expect(document.querySelector("[data-slot=csv-import-truncated]")).toHaveTextContent("Only the first 3 rows were read.");
  });
});

describe("EmbedBlock", () => {
  it("refuses a resolver's frame on the page's own origin or without https", () => {
    const { container, rerender } = render(
      <EmbedBlock url="https://blog.example/post" consent="granted" metadata={{ siteName: "YouTube", embedUrl: "/admin/delete?x=1" }} />,
    );
    expect(container.querySelector("iframe")).toBeNull();
    rerender(
      <EmbedBlock url="https://blog.example/post" consent="granted" metadata={{ siteName: "YouTube", embedUrl: `${window.location.origin}/admin` }} />,
    );
    expect(container.querySelector("iframe")).toBeNull();
    rerender(<EmbedBlock url="https://blog.example/post" consent="granted" metadata={{ siteName: "Spotify", embedUrl: "https://open.spotify.com/embed/x" }} />);
    expect(container.querySelector("iframe")).toHaveAttribute("src", "https://open.spotify.com/embed/x");
  });

  it("renders no resolver frame on the server", () => {
    const html = renderToString(
      <EmbedBlock url="https://blog.example/post" consent="granted" metadata={{ embedUrl: "https://open.spotify.com/embed/x" }} />,
    );
    expect(html).not.toContain("<iframe");
  });
});

describe("ICS", () => {
  it("strips line breaks from values it can't escape", () => {
    const ics = buildIcs({
      title: "Talk",
      start: new Date(Date.UTC(2026, 0, 1, 10)),
      uid: "x\r\nBEGIN:VALARM",
      url: "https://e.x/\r\nATTACH:evil",
      organizer: 'Ana "A"; x <ana@e.x\r\nX-EVIL:1>',
    });
    const lines = ics.replace(/\r\n /g, "").split("\r\n");
    expect(lines.some((l) => l.startsWith("BEGIN:VALARM") || l.startsWith("ATTACH") || l.startsWith("X-EVIL"))).toBe(false);
    expect(lines).toContain('ORGANIZER;CN="Ana A; x":mailto:ana@e.xX-EVIL:1');
  });
});
