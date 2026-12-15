import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import {
  CsvImport,
  Leaderboard,
  autoMapColumns,
  csvErrorReport,
  parseCsv,
  rankEntries,
  sniffDelimiter,
  toCsv,
  validateCsvRows,
  type CsvImportField,
} from "../src/areas/forms-admin.ts";
import {
  RepeaterField,
  compactRepeaterFormData,
  readRepeaterRows,
} from "../src/dnd.ts";
import { Field, FieldError, FieldLabel } from "../src/components/field.tsx";
import { Form, FormErrorSummary } from "../src/components/form.tsx";
import { Input } from "../src/components/input.tsx";
import {
  Timeline,
  TimelineActor,
  TimelineContent,
  TimelineGroup,
  TimelineItem,
  TimelineMarker,
  TimelineObject,
  TimelineShowMore,
  TimelineTime,
  TimelineTitle,
  foldByType,
  groupByDay,
  isFoldedRun,
} from "../src/components/timeline.tsx";
import { axeViolations } from "./axe.ts";

/* ------------------------------------------------------------------------------------------------
 * CSV
 * ----------------------------------------------------------------------------------------------*/

describe("parseCsv", () => {
  it("reads quotes, escaped quotes, line breaks in quotes, CRLF and a BOM", () => {
    const text = '﻿Name,Note\r\n"Ortiz, Lena","Said ""hi""\nthen left"\r\nSam,plain\r\n';
    const result = parseCsv(text);
    expect(result.delimiter).toBe(",");
    expect(result.headers).toEqual(["Name", "Note"]);
    expect(result.rows).toEqual([
      ["Ortiz, Lena", 'Said "hi"\nthen left'],
      ["Sam", "plain"],
    ]);
    expect(result.records[0]).toEqual({ Name: "Ortiz, Lena", Note: 'Said "hi"\nthen left' });
    expect(result.errors).toEqual([]);
  });

  it("sniffs semicolons and tabs", () => {
    expect(sniffDelimiter("a;b;c\n1;2,5;3\n4;5;6")).toBe(";");
    expect(sniffDelimiter("a\tb\n1\t2")).toBe("\t");
    expect(parseCsv("Name;Price\nTea;2,50").records).toEqual([{ Name: "Tea", Price: "2,50" }]);
  });

  it("skips blank lines, names blank headers, reports ragged rows and unclosed quotes", () => {
    const result = parseCsv("a,,a\n1,2,3\n\n4,5\n");
    expect(result.headers).toEqual(["a", "Column 2", "a (2)"]);
    expect(result.rows).toHaveLength(2);
    expect(result.errors.map((e) => e.code)).toEqual(["field-count"]);
    expect(parseCsv('a\n"open').errors[0]?.code).toBe("unclosed-quote");
  });

  it("stops at maxRows and says so", () => {
    const result = parseCsv("a\n1\n2\n3", { maxRows: 2 });
    expect(result.rows).toEqual([["1"], ["2"]]);
    expect(result.truncated).toBe(true);
  });

  it("writes CSV that reads back the same, escaping formulas", () => {
    const rows = [["Name", "Note"], ["Ortiz, Lena", 'a "quote"\nnew line'], ["=SUM(A1)", "x"]];
    const text = toCsv(rows);
    expect(parseCsv(text, { header: false }).rows).toEqual([rows[0], rows[1], ["'=SUM(A1)", "x"]]);
  });
});

const contactFields: CsvImportField[] = [
  { id: "name", label: "Name", required: true },
  { id: "email", label: "Email", type: "email", required: true, unique: true, aliases: ["e-mail"] },
  { id: "plan", label: "Plan", type: "enum", options: ["Free", "Pro", "Team"] },
  { id: "seats", label: "Seats", type: "integer" },
];

describe("CSV import helpers", () => {
  it("auto-matches headers by id, label, alias and containment", () => {
    expect(autoMapColumns(["Full name", "E-mail", "PLAN", "Notes"], contactFields)).toEqual({
      name: "Full name",
      email: "E-mail",
      plan: "PLAN",
      seats: null,
    });
  });

  it("validates types, required, enums and duplicates, and reports them as CSV", () => {
    const rows = validateCsvRows(
      [
        { N: "Lena", E: "lena@example.com", P: "pro", S: "3" },
        { N: "", E: "nope", P: "Gold", S: "2.5" },
        { N: "Sam", E: "LENA@example.com", P: "", S: "" },
      ],
      { name: "N", email: "E", plan: "P", seats: "S" },
      contactFields,
    );
    expect(rows[0]!.errors).toEqual({});
    expect(rows[1]!.errors).toEqual({
      name: "Name is required.",
      email: "“nope” is not an email address.",
      plan: "“Gold” is not one of Free, Pro, or Team.",
      seats: "“2.5” is not a whole number.",
    });
    expect(rows[2]!.errors).toEqual({ email: "Email repeats row 1." });
    const report = parseCsv(csvErrorReport(rows, contactFields));
    expect(report.headers).toEqual(["Row", "Name", "Email", "Plan", "Seats", "Problems"]);
    expect(report.records.map((r) => r.Row)).toEqual(["2", "3"]);
  });
});

describe("CsvImport", () => {
  const csv = "Name;E-mail;Plan\nLena Ortiz;lena@example.com;Pro\nSam Okafor;sam@;Free\nMei Tan;mei@example.com;Team\n";

  it("matches columns, reviews rows, imports the valid ones with progress", async () => {
    const onImport = vi.fn(async (rows: Record<string, string>[], ctx: { onProgress: (n: number) => void }) => {
      ctx.onProgress(rows.length);
    });
    const { container } = render(<CsvImport fields={contactFields} defaultCsv={csv} noun={["contact", "contacts"]} onImport={onImport} />);
    expect(container.querySelector("[data-slot=csv-import]")).toHaveAttribute("data-step", "map");
    expect(screen.getAllByText("Matched by name")).toHaveLength(3);
    expect(await axeViolations(container)).toEqual([]);

    await userEvent.click(screen.getByRole("button", { name: "Review rows" }));
    expect(container.querySelector("[data-slot=csv-import]")).toHaveAttribute("data-step", "review");
    const summary = container.querySelector("[data-slot=csv-import-summary]")!;
    expect(summary).toHaveTextContent("Rows3");
    expect(summary).toHaveTextContent("Ready2");
    expect(summary).toHaveTextContent("Problems1");
    expect(screen.getAllByText("“sam@” is not an email address.").length).toBeGreaterThan(0);
    expect(screen.getByText("1 contact with problems will be skipped.")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Import 2 contacts" }));
    await waitFor(() => expect(screen.getByRole("heading", { name: "2 contacts imported" })).toBeInTheDocument());
    expect(onImport).toHaveBeenCalledOnce();
    expect(onImport.mock.calls[0]![0]).toEqual([
      { name: "Lena Ortiz", email: "lena@example.com", plan: "Pro", seats: "" },
      { name: "Mei Tan", email: "mei@example.com", plan: "Team", seats: "" },
    ].map(({ seats: _s, ...r }) => r));
  });

  it("blocks review while a required column is unmatched", async () => {
    render(<CsvImport fields={contactFields} defaultCsv={"Name,Plan\nLena,Pro\n"} onImport={() => {}} />);
    expect(screen.getByRole("button", { name: "Match 1 required column" })).toBeDisabled();
    expect(screen.getByText(/Pick the column with email/)).toBeInTheDocument();
  });

  it("shows a failure and goes back to review", async () => {
    render(
      <CsvImport
        fields={contactFields}
        defaultCsv={"Name,Email\nLena,lena@example.com\n"}
        onImport={async () => {
          throw new Error("The server refused the batch.");
        }}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Review rows" }));
    await userEvent.click(screen.getByRole("button", { name: "Import 1 row" }));
    await waitFor(() => expect(screen.getByText("The server refused the batch.")).toBeInTheDocument());
    await userEvent.click(screen.getByRole("button", { name: "Back to review" }));
    expect(screen.getByRole("heading", { name: "Review before importing" })).toHaveFocus();
  });
});

/* ------------------------------------------------------------------------------------------------
 * RepeaterField
 * ----------------------------------------------------------------------------------------------*/

type Guest = { name: string; email: string };

function Guests(props: Partial<React.ComponentProps<typeof RepeaterField<Guest>>>) {
  return (
    <form aria-label="Invite">
      <RepeaterField<Guest>
        name="guests"
        legend="Guests"
        min={1}
        max={3}
        defaultValue={[{ name: "Lena", email: "lena@example.com" }]}
        createRow={() => ({ name: "", email: "" })}
        itemLabel={(_, i) => `Guest ${i + 1}`}
        addLabel="Add guest"
        renderRow={({ row, name, fieldId }) => (
          <>
            <Field>
              <FieldLabel htmlFor={fieldId("name")}>Name</FieldLabel>
              <Input id={fieldId("name")} name={name("name")} defaultValue={row.name} />
            </Field>
            <Field>
              <FieldLabel htmlFor={fieldId("email")}>Email</FieldLabel>
              <Input id={fieldId("email")} name={name("email")} defaultValue={row.email} />
            </Field>
          </>
        )}
        {...props}
      />
    </form>
  );
}

describe("RepeaterField", () => {
  it("renders named inputs, adds and focuses, respects max and min", async () => {
    const { container } = render(<Guests />);
    expect(container.querySelector("input[name='guests[0].name']")).toHaveValue("Lena");
    expect(screen.getByRole("button", { name: "Remove Guest 1" })).toBeDisabled();
    expect(screen.getByText("1 of 3")).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);

    await userEvent.click(screen.getByRole("button", { name: "Add guest" }));
    const second = within(screen.getByRole("group", { name: "Guest 2" })).getByRole("textbox", { name: "Name" });
    expect(second).toHaveFocus();
    expect(second).toHaveAttribute("name", "guests[1].name");
    await userEvent.click(screen.getByRole("button", { name: "Add guest" }));
    expect(screen.getByRole("button", { name: "Add guest" })).toBeDisabled();
    expect(screen.getByText("You can add up to 3.")).toBeInTheDocument();
  });

  it("removes a row, renumbers names and moves focus to the row that took its place", async () => {
    const { container } = render(
      <Guests
        defaultValue={[
          { name: "Lena", email: "" },
          { name: "Sam", email: "" },
          { name: "Mei", email: "" },
        ]}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Remove Guest 2" }));
    const names = [...container.querySelectorAll<HTMLInputElement>("input[name$='.name']")];
    expect(names.map((i) => [i.name, i.value])).toEqual([
      ["guests[0].name", "Lena"],
      ["guests[1].name", "Mei"],
    ]);
    expect(names[1]).toHaveFocus();
  });

  it("reorders with the move buttons, keeping typed values", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <Guests
        onValueChange={onValueChange}
        defaultValue={[
          { name: "Lena", email: "" },
          { name: "Sam", email: "" },
        ]}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Move Guest 2 up" }));
    const names = [...container.querySelectorAll<HTMLInputElement>("input[name$='.name']")];
    expect(names.map((i) => [i.name, i.value])).toEqual([
      ["guests[0].name", "Sam"],
      ["guests[1].name", "Lena"],
    ]);
    expect(onValueChange).toHaveBeenLastCalledWith([
      { name: "Sam", email: "" },
      { name: "Lena", email: "" },
    ]);
  });

  it("drops blank rows and renumbers in the posted data", () => {
    const data = new FormData();
    data.append("title", "Launch");
    data.append("guests[0].name", "Lena");
    data.append("guests[0].email", "lena@example.com");
    data.append("guests[1].name", " ");
    data.append("guests[1].email", "");
    data.append("guests[2].name", "Mei");
    data.append("guests[2].email", "");
    compactRepeaterFormData(data, "guests");
    expect(readRepeaterRows(data, "guests")).toEqual([
      { name: "Lena", email: "lena@example.com" },
      { name: "Mei", email: "" },
    ]);
    expect(data.get("title")).toBe("Launch");
  });

  it("does not count ignored (hidden) fields when deciding a row is blank", () => {
    const data = new FormData();
    data.append("items[0].price", "");
    data.append("items[0].price.currency", "EUR");
    compactRepeaterFormData(data, "items", undefined, new Set(["items[0].price.currency"]));
    expect(readRepeaterRows(data, "items")).toEqual([]);
  });

  it("works controlled", async () => {
    function Controlled() {
      const [rows, setRows] = React.useState<Guest[]>([{ name: "Ana", email: "" }]);
      return (
        <>
          <Guests
            value={rows}
            onValueChange={setRows}
            defaultValue={undefined}
            renderRow={({ row, name, fieldId, update }) => (
              <Field>
                <FieldLabel htmlFor={fieldId("name")}>Name</FieldLabel>
                <Input id={fieldId("name")} name={name("name")} value={row.name} onChange={(e) => update({ name: e.target.value })} />
              </Field>
            )}
          />
          <output>{rows.map((r) => r.name).join("|")}</output>
        </>
      );
    }
    render(<Controlled />);
    await userEvent.type(screen.getByRole("textbox", { name: "Name" }), "x");
    await userEvent.click(screen.getByRole("button", { name: "Add guest" }));
    await userEvent.keyboard("Bo");
    expect(document.querySelector("output")).toHaveTextContent("Anax|Bo");
  });
});

/* ------------------------------------------------------------------------------------------------
 * FormErrorSummary (extended)
 * ----------------------------------------------------------------------------------------------*/

describe("FormErrorSummary", () => {
  it("takes focus with autoFocus, is labelled by its heading, and Form leaves focus alone", async () => {
    function Demo() {
      const [errors, setErrors] = React.useState<{ target: string; message: string }[]>([]);
      return (
        <Form onSubmit={(e) => (e.preventDefault(), setErrors([{ target: "guests[0].email", message: "Enter Guest 1's email." }]))}>
          <FormErrorSummary autoFocus errors={errors} />
          <Field invalid={errors.length > 0}>
            <FieldLabel>Email</FieldLabel>
            <Input name="guests[0].email" />
            <FieldError>{errors[0]?.message}</FieldError>
          </Field>
          <button type="submit">Send</button>
        </Form>
      );
    }
    const { container } = render(<Demo />);
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    const alert = screen.getByRole("alert", { name: "1 problem to fix" });
    await waitFor(() => expect(alert).toHaveFocus());
    await new Promise((r) => requestAnimationFrame(r));
    expect(alert).toHaveFocus();
    await userEvent.click(screen.getByRole("link", { name: "Enter Guest 1's email." }));
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveFocus();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("opens the step first with onNavigate, then focuses the field", async () => {
    function Steps() {
      const [step, setStep] = React.useState(2);
      return (
        <form>
          <FormErrorSummary
            errors={[{ target: "company", message: "Enter the company name.", step: 1 }]}
            onNavigate={(e) => setStep(Number(e.step))}
          />
          {step === 1 ? <input aria-label="Company" name="company" /> : <input aria-label="Card" name="card" />}
        </form>
      );
    }
    render(<Steps />);
    await userEvent.click(screen.getByRole("link", { name: "Enter the company name." }));
    await waitFor(() => expect(screen.getByRole("textbox", { name: "Company" })).toHaveFocus());
  });
});

/* ------------------------------------------------------------------------------------------------
 * Leaderboard
 * ----------------------------------------------------------------------------------------------*/

describe("Leaderboard", () => {
  const entries = [
    { id: "a", name: "Lena Ortiz", score: 120, previousRank: 2 },
    { id: "b", name: "Sam Okafor", score: 140, previousRank: 1 },
    { id: "c", name: "Mei Tan", score: 120, previousRank: null },
    { id: "d", name: "Ravi Iyer", score: 90, previousRank: 4 },
    { id: "e", name: "Noor Haddad", score: 30, previousRank: 9 },
  ];

  it("ranks with ties, standard and dense", () => {
    expect(rankEntries(entries).map((e) => [e.id, e.rank, e.tied])).toEqual([
      ["b", 1, false],
      ["a", 2, true],
      ["c", 2, true],
      ["d", 4, false],
      ["e", 5, false],
    ]);
    expect(rankEntries(entries, "dense").map((e) => e.rank)).toEqual([1, 2, 2, 3, 4]);
    expect(rankEntries(entries, "standard", "ascending")[0]!.id).toBe("e");
  });

  it("marks medals, movement, and pins the viewer outside the top", async () => {
    const { container } = render(<Leaderboard title="Top sellers" entries={entries} currentId="e" limit={3} scoreLabel="orders" />);
    const rows = container.querySelectorAll("[data-slot=leaderboard-row]");
    expect(rows).toHaveLength(4);
    expect(rows[1]).toHaveTextContent("Rank 2, tied");
    expect(container.querySelectorAll("[data-medal]")).toHaveLength(3);
    expect(rows[0]).toHaveTextContent("No change");
    expect(rows[2]).toHaveTextContent("New");
    const me = rows[3]!;
    expect(me).toHaveAttribute("data-pinned");
    expect(me).toHaveAttribute("aria-current", "true");
    expect(me).toHaveAttribute("value", "5");
    expect(me).toHaveTextContent("You");
    expect(me).toHaveTextContent("Up 4");
    expect(screen.getByRole("region", { name: "Top sellers" })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("shows empty and loading states", () => {
    const { rerender, container } = render(<Leaderboard entries={[]} />);
    expect(screen.getByText("No scores yet for this period.")).toBeInTheDocument();
    rerender(<Leaderboard entries={[]} loading />);
    expect(container.querySelector("[data-slot=leaderboard]")).toHaveAttribute("aria-busy", "true");
  });
});

/* ------------------------------------------------------------------------------------------------
 * Timeline as an activity feed (extension)
 * ----------------------------------------------------------------------------------------------*/

describe("Timeline feed", () => {
  const now = new Date("2026-12-14T15:00:00Z");
  const events = [
    { id: 1, type: "like", at: "2026-12-14T14:50:00Z" },
    { id: 2, type: "like", at: "2026-12-14T14:40:00Z" },
    { id: 3, type: "like", at: "2026-12-14T14:30:00Z" },
    { id: 4, type: "comment", at: "2026-12-13T10:00:00Z" },
    { id: 5, type: "order", at: "2026-12-02T10:00:00Z" },
  ];

  it("groups by day with Today and Yesterday in the locale", () => {
    const groups = groupByDay(events, (e) => e.at, { now, timeZone: "UTC" });
    expect(groups.map((g) => [g.label, g.items.length])).toEqual([
      ["Today", 3],
      ["Yesterday", 1],
      ["Wed, Dec 2", 1],
    ]);
    expect(groupByDay(events, (e) => e.at, { now, timeZone: "UTC", locale: "es" })[0]!.label).toBe("Hoy");
  });

  it("folds runs of one type past the cap", () => {
    const folded = foldByType(events, (e) => e.type, { like: 1 });
    expect(folded).toHaveLength(4);
    expect(isFoldedRun(folded[1]!)).toBe(true);
    expect(isFoldedRun(folded[0]!)).toBe(false);
    expect((folded[1] as { items: unknown[] }).items).toHaveLength(2);
  });

  it("renders groups, inline time, actor and object, and show more", async () => {
    const onMore = vi.fn();
    const { container } = render(
      <>
        <Timeline timePosition="inline" aria-label="Activity">
          <TimelineGroup label="Today">
            <TimelineItem>
              <TimelineMarker />
              <TimelineContent>
                <TimelineTitle>
                  <TimelineActor>Lena</TimelineActor> commented on <TimelineObject href="/orders/1042">Order #1042</TimelineObject>
                </TimelineTitle>
                <TimelineTime dateTime="2026-12-14T14:50:00Z">10 minutes ago</TimelineTime>
              </TimelineContent>
            </TimelineItem>
          </TimelineGroup>
        </Timeline>
        <TimelineShowMore count={12} onClick={onMore} />
      </>,
    );
    expect(container.querySelector("[data-slot=timeline]")).toHaveAttribute("data-time", "inline");
    expect(screen.getByRole("heading", { name: "Today" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Order #1042" })).toHaveAttribute("href", "/orders/1042");
    await userEvent.click(screen.getByRole("button", { name: "Show 12 more" }));
    expect(onMore).toHaveBeenCalledOnce();
    expect(await axeViolations(container)).toEqual([]);
  });
});

