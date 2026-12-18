"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { normalizeHeader, parseCsv, toCsv, type CsvDelimiter, type CsvParseResult } from "../lib/csv.ts";
import { formatBytes, formatList, formatNumber, parseNumberInput } from "../lib/format.ts";
import { CheckIcon, CircleCheckIcon, DownloadIcon, FileSheetIcon, OctagonAlertIcon, TriangleAlertIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { DataTable } from "./data-table.tsx";
import type { DataTableColumn } from "./data-table-core.tsx";
import { Dropzone } from "./dropzone.tsx";
import { useLocale } from "./locale-provider.tsx";
import { Progress } from "./progress.tsx";
import { SegmentedControl, SegmentedControlItem } from "./segmented-control.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.tsx";
import { Stepper, StepperIndicator, StepperItem, StepperSeparator, StepperText, StepperTitle, StepperTrigger } from "./stepper.tsx";

export { parseCsv, sniffDelimiter, toCsv, normalizeHeader } from "../lib/csv.ts";
export type { CsvDelimiter, CsvParseOptions, CsvParseResult, CsvParseError, CsvStringifyOptions } from "../lib/csv.ts";

/* ------------------------------------------------------------------------------------------------
 * Fields, mapping, validation (pure; usable on the server)
 * ----------------------------------------------------------------------------------------------*/

export type CsvImportFieldType = "text" | "email" | "number" | "integer" | "date" | "url" | "phone" | "boolean" | "enum";

export interface CsvImportField {
  /** Key of the value in the imported rows. */
  id: string;
  /** What people call the column: "Email". */
  label: string;
  required?: boolean;
  /** Built-in check. Default "text" (anything). */
  type?: CsvImportFieldType;
  /** Allowed values for "enum" (matched without case). */
  options?: readonly string[];
  /** Other headers that mean this field: ["e-mail", "correo"]. */
  aliases?: readonly string[];
  /** No two rows may share a value. */
  unique?: boolean;
  /** Example value for the template file and the mapping hint. */
  example?: string;
  /** Your own check; return a sentence that says what to fix. */
  validate?: (value: string, row: Record<string, string>) => string | null | undefined;
}

/** field id → source header (or null: not imported). */
export type CsvImportMapping = Record<string, string | null>;

export interface CsvImportRow {
  /** 1-based data row in the file (the header is not counted). */
  row: number;
  /** Mapped, trimmed values by field id. */
  values: Record<string, string>;
  /** Problems by field id. Empty when the row is ready. */
  errors: Record<string, string>;
}

/**
 * Match file headers to fields: exact (ignoring case, accents, spaces and
 * punctuation) on the id, label or an alias first, then a header that
 * contains one of them. Each header is used once.
 */
export function autoMapColumns(headers: readonly string[], fields: readonly CsvImportField[]): CsvImportMapping {
  const mapping: CsvImportMapping = {};
  const used = new Set<string>();
  const norm = headers.map((h) => ({ header: h, key: normalizeHeader(h) }));
  const names = (f: CsvImportField) => [f.id, f.label, ...(f.aliases ?? [])].map(normalizeHeader).filter(Boolean);
  for (const field of fields) {
    const hit = norm.find((h) => !used.has(h.header) && names(field).includes(h.key));
    mapping[field.id] = hit?.header ?? null;
    if (hit) used.add(hit.header);
  }
  for (const field of fields) {
    if (mapping[field.id]) continue;
    const hit = norm.find((h) => !used.has(h.header) && h.key.length >= 3 && names(field).some((n) => n.length >= 3 && (h.key.includes(n) || n.includes(h.key))));
    if (hit) {
      mapping[field.id] = hit.header;
      used.add(hit.header);
    }
  }
  return mapping;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NUMBERISH = /^[\s+\-−(]*[\d\s.,'’  ]*\d[\d\s.,'’  ]*[\s)]*$/;
const TRUTHY = ["yes", "y", "true", "1", "si", "sí", "oui", "ja"];
const FALSY = ["no", "n", "false", "0", "non", "nein"];

/** The problems a check reports, for translation. `value` arrives quoted and shortened (“…”). */
export interface CsvImportValidationLabels {
  required: (label: string) => string;
  notEmail: (value: string) => string;
  notNumber: (value: string) => string;
  notInteger: (value: string) => string;
  notDate: (value: string) => string;
  notUrl: (value: string) => string;
  notPhone: (value: string) => string;
  notBoolean: (value: string) => string;
  /** `options` is already a localised "a, b or c" list. */
  notOption: (value: string, options: string) => string;
  repeats: (label: string, row: number) => string;
  /** Header of the row number column in the table and the problems download. */
  row: string;
  /** Header of the problems column in the table and the problems download. */
  problems: string;
}

export const defaultCsvImportValidationLabels: CsvImportValidationLabels = {
  required: (label) => `${label} is required.`,
  notEmail: (value) => `${value} is not an email address.`,
  notNumber: (value) => `${value} is not a number.`,
  notInteger: (value) => `${value} is not a whole number.`,
  notDate: (value) => `${value} is not a date. Write it as 2026-12-14.`,
  notUrl: (value) => `${value} is not a web address. Start it with https://.`,
  notPhone: (value) => `${value} is not a phone number.`,
  notBoolean: (value) => `${value} is not yes or no.`,
  notOption: (value, options) => `${value} is not one of ${options}.`,
  repeats: (label, row) => `${label} repeats row ${row}.`,
  row: "Row",
  problems: "Problems",
};

/** Whether "YYYY-MM-DD…" names a day the calendar has: Date.parse rolls 2026-02-30 over to March 2, so it can't tell. */
function isCalendarDay(value: string): boolean {
  const [y, m, d] = value.slice(0, 10).split("-").map(Number);
  const date = new Date(0);
  date.setUTCFullYear(y ?? 0, (m ?? 1) - 1, d ?? 1);
  return date.getUTCFullYear() === y && date.getUTCMonth() === (m ?? 0) - 1 && date.getUTCDate() === d;
}

/** The message for one value, or undefined when it passes. */
export function validateCsvValue(
  field: CsvImportField,
  value: string,
  row: Record<string, string> = {},
  locale = "en",
  labels: Partial<CsvImportValidationLabels> = {},
): string | undefined {
  const t = { ...defaultCsvImportValidationLabels, ...labels };
  if (value === "") return field.required ? t.required(field.label) : undefined;
  const quoted = `“${value.length > 40 ? `${value.slice(0, 39)}…` : value}”`;
  switch (field.type ?? "text") {
    case "email":
      if (!EMAIL.test(value)) return t.notEmail(quoted);
      break;
    case "number":
    case "integer": {
      const n = NUMBERISH.test(value) ? parseNumberInput(value, locale) : null;
      if (n === null) return t.notNumber(quoted);
      if (field.type === "integer" && !Number.isInteger(n)) return t.notInteger(quoted);
      break;
    }
    case "date":
      if (!/^\d{4}-\d{2}-\d{2}/.test(value) || Number.isNaN(Date.parse(value)) || !isCalendarDay(value)) return t.notDate(quoted);
      break;
    case "url":
      try {
        const url = new URL(value);
        if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error();
      } catch {
        return t.notUrl(quoted);
      }
      break;
    case "phone":
      if (!/^\+?[\d\s().-]{6,20}$/.test(value)) return t.notPhone(quoted);
      break;
    case "boolean":
      if (![...TRUTHY, ...FALSY].includes(value.toLowerCase())) return t.notBoolean(quoted);
      break;
    case "enum":
      if (field.options && !field.options.some((o) => o.toLowerCase() === value.toLowerCase())) {
        return t.notOption(quoted, formatList([...field.options], locale, { type: "disjunction" }));
      }
      break;
  }
  return field.validate?.(value, row) ?? undefined;
}

/** Map and check every record. Duplicates of unique fields point at the first row that had the value. */
export function validateCsvRows(
  records: readonly Record<string, string>[],
  mapping: CsvImportMapping,
  fields: readonly CsvImportField[],
  locale = "en",
  labels: Partial<CsvImportValidationLabels> = {},
): CsvImportRow[] {
  const seen = new Map<string, Map<string, number>>();
  return records.map((record, i) => {
    const values: Record<string, string> = {};
    for (const field of fields) {
      const source = mapping[field.id];
      values[field.id] = source ? (record[source] ?? "").trim() : "";
    }
    const errors: Record<string, string> = {};
    for (const field of fields) {
      if (!mapping[field.id] && !field.required) continue;
      const message = validateCsvValue(field, values[field.id]!, values, locale, labels);
      if (message) {
        errors[field.id] = message;
        continue;
      }
      if (field.unique && values[field.id]) {
        const key = values[field.id]!.toLowerCase();
        const map = seen.get(field.id) ?? new Map<string, number>();
        seen.set(field.id, map);
        const first = map.get(key);
        if (first !== undefined) errors[field.id] = (labels.repeats ?? defaultCsvImportValidationLabels.repeats)(field.label, first);
        else map.set(key, i + 1);
      }
    }
    return { row: i + 1, values, errors };
  });
}

/** The rows with problems as CSV, with a Row and a Problems column, ready to fix and upload again. */
export function csvErrorReport(
  rows: readonly CsvImportRow[],
  fields: readonly CsvImportField[],
  delimiter: CsvDelimiter = ",",
  labels: Partial<Pick<CsvImportValidationLabels, "row" | "problems">> = {},
): string {
  const bad = rows.filter((r) => Object.keys(r.errors).length > 0);
  const t = { ...defaultCsvImportValidationLabels, ...labels };
  return toCsv(
    [[t.row, ...fields.map((f) => f.label), t.problems], ...bad.map((r) => [r.row, ...fields.map((f) => r.values[f.id] ?? ""), Object.values(r.errors).join(" ")])],
    { delimiter, bom: true },
  );
}

/** A header row and one example row, for a "Download template" link. */
export function csvTemplate(fields: readonly CsvImportField[]): string {
  return toCsv([fields.map((f) => f.label), fields.map((f) => f.example ?? "")], { bom: true });
}

function download(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ------------------------------------------------------------------------------------------------
 * Component
 * ----------------------------------------------------------------------------------------------*/

export type CsvImportStep = "upload" | "map" | "review" | "import";

export interface CsvImportResult {
  /** How many rows were saved. Default: all the rows passed in. */
  imported?: number;
  /** A sentence under the result, e.g. a link to the new records. */
  message?: React.ReactNode;
}

export interface CsvImportContext {
  /** Aborted when the person presses Cancel. */
  signal: AbortSignal;
  /** Report rows saved so far: drives the progress bar. */
  onProgress: (done: number) => void;
}

export interface CsvImportProps extends Omit<React.ComponentProps<"section">, "title" | "onError"> {
  /** The columns you import into. */
  fields: readonly CsvImportField[];
  /** Save the valid rows (values keyed by field id). Return or resolve when done; throw to show the error. */
  onImport: (rows: Record<string, string>[], context: CsvImportContext) => void | CsvImportResult | Promise<void | CsvImportResult>;
  title?: React.ReactNode;
  /** What a row is, singular and plural: ["contact", "contacts"]. Default ["row", "rows"]. */
  noun?: readonly [string, string];
  /** Largest file accepted, in bytes. Default 10 MB. */
  maxSize?: number;
  /** Most data rows read; the rest of the file is left out and the person is told. Default 50,000. */
  maxRows?: number;
  /** File name of the template download. Default "template.csv". Pass null to hide the link. */
  templateFilename?: string | null;
  /** File name of the problems download. Default "rows-with-problems.csv". */
  errorsFilename?: string;
  /** Start from this CSV text instead of a file (pasted data, a demo). */
  defaultCsv?: string;
  /** Name shown for defaultCsv. Default "pasted.csv". */
  defaultFileName?: string;
  /** Called with the step as it changes. */
  onStepChange?: (step: CsvImportStep) => void;
  /** Called after "Done" on the result. */
  onDone?: () => void;
  /** Every string, for translation (also the checks' messages). Defaults in defaultCsvImportLabels. */
  labels?: Partial<Omit<CsvImportLabels, "steps">> & { steps?: Partial<CsvImportLabels["steps"]> };
}

export interface CsvImportLabels extends CsvImportValidationLabels {
  title: string;
  /** Singular and plural noun for rows; the `noun` prop wins. */
  noun: readonly [string, string];
  /** "128 contacts": `n` is already formatted. */
  count: (n: string, noun: string) => string;
  steps: Record<CsvImportStep, string>;
  stepsLabel: string;
  noRows: (fileName: string) => string;
  noRowsAnnouncement: string;
  /** Shown when the file had more rows than maxRows. */
  truncated: (rows: string) => string;
  unreadable: (fileName: string) => string;
  /** `rows` is the count ("128 rows"). */
  readAnnouncement: (rows: string, matched: number, total: number) => string;
  cancelledAnnouncement: string;
  /** `skipped` is undefined when nothing was skipped. */
  importedAnnouncement: (imported: string, skipped: string | undefined) => string;
  failedAnnouncement: (message: string) => string;
  /** Used when onImport throws without a message. */
  stoppedEarly: string;
  ready: string;
  empty: string;
  uploadHeading: string;
  downloadTemplate: string;
  dropTitle: string;
  /** `size` is already formatted ("10 MB"). */
  dropHint: (size: string) => string;
  requiredField: (label: string) => string;
  /** `list` is the localised list of field names. */
  columnsWeRead: (list: string) => string;
  mapHeading: string;
  requiredBadge: string;
  /** `sample` is the styled value. */
  sample: (sample: React.ReactNode) => React.ReactNode;
  emptyInFile: string;
  like: (example: string) => string;
  notInFile: string;
  dontImport: string;
  matchedByName: string;
  pickColumn: (label: string) => string;
  notImported: (list: string) => string;
  chooseAnotherFile: string;
  matchRequired: (n: number) => string;
  reviewRows: string;
  reviewHeading: string;
  rows: string;
  rowsToShow: string;
  /** `n` is already formatted. */
  all: (n: string) => string;
  withProblems: (n: string) => string;
  downloadProblems: string;
  fixHint: string;
  tableLabel: string;
  rowLabel: (row: number) => string;
  back: string;
  willSkip: (count: string) => string;
  noneReady: string;
  importCount: (count: string) => string;
  importing: (count: string) => string;
  imported: string;
  /** Progress value text; numbers already formatted. */
  progress: (done: string, total: string) => string;
  cancelImport: string;
  importedHeading: (count: string) => string;
  skippedBody: (count: string) => string;
  allImported: string;
  downloadSkipped: string;
  importAnother: string;
  done: string;
  failedHeading: string;
  cancelledHeading: string;
  savedBeforeCancel: (count: string) => string;
  startOver: string;
  backToReview: string;
}

export const defaultCsvImportLabels: CsvImportLabels = {
  ...defaultCsvImportValidationLabels,
  title: "Import from CSV",
  noun: ["row", "rows"],
  count: (n, noun) => `${n} ${noun}`,
  steps: { upload: "Upload", map: "Match columns", review: "Review", import: "Import" },
  stepsLabel: "Import steps",
  noRows: (fileName) => `${fileName} has no rows under a header row. Check that the first line names the columns.`,
  noRowsAnnouncement: "The file has no rows.",
  truncated: (rows) => `Only the first ${rows} were read. Split the file to import the rest.`,
  unreadable: (fileName) => `${fileName} could not be read. Save it as CSV (UTF-8) and try again.`,
  readAnnouncement: (rows, matched, total) => `${rows} read. ${matched} of ${total} columns matched.`,
  cancelledAnnouncement: "Import cancelled.",
  importedAnnouncement: (imported, skipped) => `${imported} imported.${skipped ? ` ${skipped} skipped.` : ""}`,
  failedAnnouncement: (message) => `Import failed. ${message}`,
  stoppedEarly: "The import stopped before it finished.",
  ready: "Ready",
  empty: "Empty",
  uploadHeading: "Upload a CSV file",
  downloadTemplate: "Download template",
  dropTitle: "Drop a CSV file here or browse",
  dropHint: (size) => `CSV or TSV, up to ${size}`,
  requiredField: (label) => `${label} (required)`,
  columnsWeRead: (list) => `Columns we read: ${list}. The first row must name the columns. Commas, semicolons and tabs all work.`,
  mapHeading: "Match your columns",
  requiredBadge: "Required",
  sample: (sample) => <>e.g. {sample}</>,
  emptyInFile: "Empty in the file",
  like: (example) => `Like ${example}`,
  notInFile: "Not in the file",
  dontImport: "Don’t import",
  matchedByName: "Matched by name",
  pickColumn: (label) => `Pick the column with ${label.toLowerCase()}`,
  notImported: (list) => `Not imported: ${list}.`,
  chooseAnotherFile: "Choose another file",
  matchRequired: (n) => `Match ${n} required ${n === 1 ? "column" : "columns"}`,
  reviewRows: "Review rows",
  reviewHeading: "Review before importing",
  rows: "Rows",
  rowsToShow: "Rows to show",
  all: (n) => `All ${n}`,
  withProblems: (n) => `With problems ${n}`,
  downloadProblems: "Download rows with problems",
  fixHint: "Select a cell to fix it here, or fix the file and upload it again.",
  tableLabel: "Rows to import",
  rowLabel: (row) => `Row ${row}`,
  back: "Back",
  willSkip: (count) => `${count} with problems will be skipped.`,
  noneReady: "No rows ready to import",
  importCount: (count) => `Import ${count}`,
  importing: (count) => `Importing ${count}`,
  imported: "Imported",
  progress: (done, total) => `${done} of ${total}`,
  cancelImport: "Cancel import",
  importedHeading: (count) => `${count} imported`,
  skippedBody: (count) => `${count} with problems were skipped. Download them, fix them and import them again.`,
  allImported: "Every row in the file was imported.",
  downloadSkipped: "Download skipped rows",
  importAnother: "Import another file",
  done: "Done",
  failedHeading: "The import did not finish",
  cancelledHeading: "Import cancelled",
  savedBeforeCancel: (count) => `${count} were saved before you cancelled.`,
  startOver: "Start over",
  backToReview: "Back to review",
};

const STEP_IDS: CsvImportStep[] = ["upload", "map", "review", "import"];

type Phase = { kind: "idle" } | { kind: "running"; done: number | null } | { kind: "done"; imported: number; message?: React.ReactNode } | { kind: "failed"; message: string } | { kind: "cancelled"; done: number };

const NONE = "__none__";

/**
 * Bring a spreadsheet into your product: upload a CSV, match its columns to
 * your fields (auto-matched by name), review every row with problems marked
 * (fix cells in place or download them as a CSV), then import the valid rows
 * with progress and a result. Parses in the browser with no dependency:
 * quotes, line breaks in quotes, BOM, and , ; or tab delimiters.
 */
export function CsvImport({
  fields,
  onImport,
  title: titleProp,
  noun: nounProp,
  maxSize = 10_000_000,
  maxRows = 50_000,
  templateFilename = "template.csv",
  errorsFilename = "rows-with-problems.csv",
  defaultCsv,
  defaultFileName = "pasted.csv",
  onStepChange,
  onDone,
  labels: labelsProp,
  className,
  ...props
}: CsvImportProps) {
  const { locale } = useLocale();
  const t: CsvImportLabels = { ...defaultCsvImportLabels, ...labelsProp, steps: { ...defaultCsvImportLabels.steps, ...labelsProp?.steps } };
  const title = titleProp ?? t.title;
  const noun = nounProp ?? t.noun;
  const id = React.useId();
  const [file, setFile] = React.useState<{ name: string; parsed: CsvParseResult } | null>(() =>
    defaultCsv ? { name: defaultFileName, parsed: parseCsv(defaultCsv, { maxRows }) } : null,
  );
  const [mapping, setMapping] = React.useState<CsvImportMapping>(() => (file ? autoMapColumns(file.parsed.headers, fields) : {}));
  const [autoMapped, setAutoMapped] = React.useState<CsvImportMapping>(mapping);
  const [records, setRecords] = React.useState<Record<string, string>[]>(() => file?.parsed.records ?? []);
  const [step, setStepState] = React.useState<CsvImportStep>(file ? "map" : "upload");
  const [fileError, setFileError] = React.useState<string | null>(null);
  const [filter, setFilter] = React.useState<"all" | "problems">("all");
  const [phase, setPhase] = React.useState<Phase>({ kind: "idle" });
  const abortRef = React.useRef<AbortController | null>(null);
  const headingRef = React.useRef<HTMLHeadingElement>(null);
  const moved = React.useRef(false);

  const count = (n: number) => t.count(formatNumber(n, locale), n === 1 ? noun[0] : noun[1]);
  const setStep = (next: CsvImportStep) => {
    moved.current = true;
    setStepState(next);
    onStepChange?.(next);
  };
  // Each step's heading takes focus as it arrives, so keyboard and screen reader users start at the top.
  React.useEffect(() => {
    if (moved.current) headingRef.current?.focus({ preventScroll: false });
  }, [step]);

  // The checks' messages: keyed on the prop so the merged object, new each render, does not re-validate.
  const rows = React.useMemo(() => validateCsvRows(records, mapping, fields, locale, labelsProp), [records, mapping, fields, locale, labelsProp]);
  const valid = rows.filter((r) => Object.keys(r.errors).length === 0);
  const invalid = rows.length - valid.length;
  const missingRequired = fields.filter((f) => f.required && !mapping[f.id]);

  const readText = (name: string, text: string) => {
    const parsed = parseCsv(text, { maxRows });
    if (parsed.headers.length === 0 || parsed.records.length === 0) {
      setFileError(t.noRows(name));
      announce(t.noRowsAnnouncement, "assertive");
      return;
    }
    const auto = autoMapColumns(parsed.headers, fields);
    setFile({ name, parsed });
    setRecords(parsed.records);
    setMapping(auto);
    setAutoMapped(auto);
    setFileError(null);
    setFilter("all");
    const matched = Object.values(auto).filter(Boolean).length;
    announce(
      [t.readAnnouncement(count(parsed.records.length), matched, fields.length), parsed.truncated ? t.truncated(count(parsed.records.length)) : ""]
        .filter(Boolean)
        .join(" "),
    );
    setStep("map");
  };

  const onFiles = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    try {
      readText(f.name, await f.text());
    } catch {
      setFileError(t.unreadable(f.name));
    }
  };

  const startImport = async () => {
    const payload = valid.map((r) => {
      const out: Record<string, string> = {};
      for (const f of fields) if (mapping[f.id] || f.required) out[f.id] = r.values[f.id] ?? "";
      return out;
    });
    const controller = new AbortController();
    abortRef.current = controller;
    let done: number | null = null;
    setPhase({ kind: "running", done: null });
    setStep("import");
    try {
      const result = await onImport(payload, {
        signal: controller.signal,
        onProgress: (n) => {
          done = n;
          setPhase((p) => (p.kind === "running" ? { kind: "running", done: n } : p));
        },
      });
      if (controller.signal.aborted) {
        setPhase({ kind: "cancelled", done: done ?? 0 });
        announce(t.cancelledAnnouncement);
        return;
      }
      const imported = result?.imported ?? payload.length;
      setPhase({ kind: "done", imported, message: result?.message });
      announce(t.importedAnnouncement(count(imported), invalid ? count(invalid) : undefined));
    } catch (error) {
      if (controller.signal.aborted) {
        setPhase({ kind: "cancelled", done: done ?? 0 });
        announce(t.cancelledAnnouncement);
        return;
      }
      const message = error instanceof Error && error.message ? error.message : t.stoppedEarly;
      setPhase({ kind: "failed", message });
      announce(t.failedAnnouncement(message), "assertive");
    } finally {
      abortRef.current = null;
    }
  };

  const reset = () => {
    setFile(null);
    setRecords([]);
    setMapping({});
    setPhase({ kind: "idle" });
    setStep("upload");
  };

  const stepIndex = STEP_IDS.indexOf(step) + 1;
  const running = phase.kind === "running";
  const finished = phase.kind === "done";
  const headingId = `${id}-step`;

  const stepHeading = (text: React.ReactNode, aside?: React.ReactNode) => (
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
      <h3 ref={headingRef} id={headingId} tabIndex={-1} className="rounded-xs font-display text-heading-4 text-balance outline-none focus-ring">
        {text}
      </h3>
      {aside}
    </div>
  );

  const columns: DataTableColumn<CsvImportRow>[] = [
    {
      id: "row",
      header: t.row,
      label: t.row,
      accessor: (r) => r.row,
      type: "number",
      width: 92,
      priority: 1,
      primary: true,
      align: "start",
      cell: ({ row: r }) => (
        <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
          {Object.keys(r.errors).length ? (
            <TriangleAlertIcon aria-hidden className="size-3.5 text-destructive" />
          ) : (
            <CheckIcon aria-hidden className="size-3.5 text-muted-foreground" />
          )}
          {r.row}
        </span>
      ),
    },
    {
      id: "problems",
      header: t.problems,
      label: t.problems,
      accessor: (r) => Object.values(r.errors).join(" "),
      sortable: true,
      priority: 1,
      width: 280,
      cell: ({ row: r }) => {
        const list = Object.values(r.errors);
        return list.length ? (
          <span className="block text-body-sm whitespace-normal text-destructive">{list.join(" ")}</span>
        ) : (
          <span className="text-muted-foreground">{t.ready}</span>
        );
      },
    },
    ...fields
      .filter((f) => mapping[f.id] || f.required)
      .map(
        (f): DataTableColumn<CsvImportRow> => ({
          id: f.id,
          header: f.label,
          label: f.label,
          accessor: (r) => r.values[f.id] ?? "",
          priority: 2,
          editable: { input: "text" },
          cell: ({ row: r }) => {
            const error = r.errors[f.id];
            const value = r.values[f.id];
            return (
              <span className={cn("inline-flex min-w-0 items-center gap-1.5", error && "font-medium text-destructive")} title={error}>
                {error && <OctagonAlertIcon aria-hidden className="size-3.5 shrink-0" />}
                <span className={cn("truncate", !value && "text-muted-foreground")}>{value || t.empty}</span>
                {error && <span className="sr-only">{error}</span>}
              </span>
            );
          },
        }),
      ),
  ];

  return (
    <section
      data-slot="csv-import"
      data-step={step}
      aria-labelledby={`${id}-title`}
      className={cn("grid min-w-0 gap-5 rounded-2xl border border-border bg-card p-4 text-card-foreground sm:p-6", className)}
      {...props}
    >
      <header className="grid gap-4">
        <h2 id={`${id}-title`} data-slot="csv-import-title" className="font-display text-heading-3 text-balance">
          {title}
        </h2>
        <Stepper
          value={stepIndex}
          aria-label={t.stepsLabel}
          onValueChange={(n) => {
            const target = STEP_IDS[n - 1];
            if (target && n < stepIndex && !running && !finished && target !== "import") setStep(target);
          }}
          className="max-sm:[&_[data-slot=stepper-text]]:sr-only"
        >
          {STEP_IDS.map((s, i) => (
            <StepperItem key={s} step={i + 1} disabled={i + 1 >= stepIndex || running || finished}>
              <StepperTrigger>
                <StepperIndicator />
                <StepperText>
                  <StepperTitle>{t.steps[s]}</StepperTitle>
                </StepperText>
              </StepperTrigger>
              <StepperSeparator />
            </StepperItem>
          ))}
        </Stepper>
      </header>

      {step === "upload" && (
        <div data-slot="csv-import-upload" className="grid gap-4 animate-enter-content">
          {stepHeading(
            t.uploadHeading,
            templateFilename ? (
              <Button type="button" variant="link" size="sm" onClick={() => download(templateFilename, csvTemplate(fields))} startIcon={<DownloadIcon />}>
                {t.downloadTemplate}
              </Button>
            ) : null,
          )}
          <Dropzone
            accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain"
            multiple={false}
            maxFiles={1}
            maxSize={maxSize}
            title={t.dropTitle}
            hint={t.dropHint(formatBytes(maxSize, locale))}
            icon={<FileSheetIcon />}
            onFilesAccepted={onFiles}
            aria-describedby={`${id}-columns`}
          />
          {fileError && (
            <p role="alert" className="flex items-start gap-2 text-body-sm font-medium text-destructive">
              <OctagonAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
              {fileError}
            </p>
          )}
          <p id={`${id}-columns`} className="text-body-sm text-pretty text-muted-foreground">
            {t.columnsWeRead(formatList(fields.map((f) => (f.required ? t.requiredField(f.label) : f.label)), locale))}
          </p>
        </div>
      )}

      {step === "map" && file && (
        <div data-slot="csv-import-map" className="grid gap-4 animate-enter-content">
          {stepHeading(
            t.mapHeading,
            <p className="flex min-w-0 items-center gap-1.5 text-caption text-muted-foreground">
              <FileSheetIcon aria-hidden className="size-3.5 shrink-0" />
              <span className="truncate font-mono">{file.name}</span>
              <span className="shrink-0">· {count(records.length)}</span>
            </p>,
          )}
          {file.parsed.truncated && (
            <p data-slot="csv-import-truncated" className="flex items-start gap-2 text-body-sm text-muted-foreground">
              <OctagonAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
              {t.truncated(count(records.length))}
            </p>
          )}
          <ul className="grid divide-y divide-border rounded-xl border border-border">
            {fields.map((f) => {
              const source = mapping[f.id] ?? null;
              const sample = source ? records.find((r) => (r[source] ?? "").trim() !== "")?.[source]?.trim() : undefined;
              const labelId = `${id}-map-${f.id}`;
              const missing = f.required && !source;
              return (
                <li key={f.id} data-slot="csv-import-mapping" data-state={source ? "mapped" : "unmapped"} className="grid gap-2 p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] sm:items-center sm:gap-4">
                  <div className="grid min-w-0 gap-0.5">
                    <span id={labelId} className="flex items-center gap-2 text-label">
                      {f.label}
                      {f.required && <span className="text-caption font-normal text-muted-foreground">{t.requiredBadge}</span>}
                    </span>
                    <span className="truncate text-caption text-muted-foreground">
                      {sample ? t.sample(<span className="text-foreground">{sample}</span>) : source ? t.emptyInFile : f.example ? t.like(f.example) : t.notInFile}
                    </span>
                  </div>
                  <div className="grid min-w-0 gap-1">
                    <Select value={source ?? NONE} onValueChange={(v) => setMapping((m) => ({ ...m, [f.id]: v === NONE ? null : v }))}>
                      <SelectTrigger aria-labelledby={labelId} aria-invalid={missing || undefined} className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NONE}>{t.dontImport}</SelectItem>
                        {file.parsed.headers.map((h) => (
                          <SelectItem key={h} value={h}>
                            {h}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {source && autoMapped[f.id] === source ? (
                      <span className="flex items-center gap-1 text-caption text-muted-foreground">
                        <CheckIcon aria-hidden className="size-3" /> {t.matchedByName}
                      </span>
                    ) : missing ? (
                      <span className="flex items-center gap-1 text-caption font-medium text-destructive">
                        <OctagonAlertIcon aria-hidden className="size-3" /> {t.pickColumn(f.label)}
                      </span>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
          {(() => {
            const usedHeaders = new Set(Object.values(mapping).filter(Boolean));
            const ignored = file.parsed.headers.filter((h) => !usedHeaders.has(h));
            return ignored.length ? (
              <p className="text-caption text-pretty text-muted-foreground">{t.notImported(formatList(ignored, locale))}</p>
            ) : null;
          })()}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
            <Button type="button" variant="ghost" onClick={reset}>
              {t.chooseAnotherFile}
            </Button>
            <Button type="button" disabled={missingRequired.length > 0} onClick={() => setStep("review")}>
              {missingRequired.length > 0 ? t.matchRequired(missingRequired.length) : t.reviewRows}
            </Button>
          </div>
        </div>
      )}

      {step === "review" && (
        <div data-slot="csv-import-review" className="grid min-w-0 gap-4 animate-enter-content">
          {stepHeading(t.reviewHeading)}
          <dl data-slot="csv-import-summary" className="grid grid-cols-3 gap-2">
            {[
              { id: "rows", text: t.rows, value: rows.length, tone: "" },
              { id: "ready", text: t.ready, value: valid.length, tone: "" },
              { id: "problems", text: t.problems, value: invalid, tone: invalid ? "text-destructive" : "" },
            ].map((s) => (
              <div key={s.id} className="grid gap-0.5 rounded-xl border border-border px-3 py-2">
                <dt className="text-caption text-muted-foreground">{s.text}</dt>
                <dd className={cn("font-display text-heading-4 tabular-nums", s.tone)}>{formatNumber(s.value, locale)}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SegmentedControl value={filter} onValueChange={(v) => setFilter(v as "all" | "problems")} aria-label={t.rowsToShow} size="sm">
              <SegmentedControlItem value="all">{t.all(formatNumber(rows.length, locale))}</SegmentedControlItem>
              <SegmentedControlItem value="problems" disabled={invalid === 0}>
                {t.withProblems(formatNumber(invalid, locale))}
              </SegmentedControlItem>
            </SegmentedControl>
            {invalid > 0 && (
              <Button type="button" variant="outline" size="sm" startIcon={<DownloadIcon />} onClick={() => download(errorsFilename, csvErrorReport(rows, fields, file?.parsed.delimiter, t))}>
                {t.downloadProblems}
              </Button>
            )}
          </div>
          {invalid > 0 && <p className="text-caption text-pretty text-muted-foreground">{t.fixHint}</p>}
          <DataTable<CsvImportRow>
            label={t.tableLabel}
            columns={columns}
            data={filter === "problems" ? rows.filter((r) => Object.keys(r.errors).length) : rows}
            getRowId={(r) => String(r.row)}
            getRowLabel={(r) => t.rowLabel(r.row)}
            toolbar={false}
            responsive="stack"
            stackBelow={520}
            pageSizeOptions={[10, 25, 50]}
            onCellEdit={({ row: r, columnId, value }) => {
              const source = mapping[columnId];
              if (!source) return;
              setRecords((all) => all.map((rec, i) => (i === r.row - 1 ? { ...rec, [source]: String(value ?? "") } : rec)));
            }}
          />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
            <Button type="button" variant="ghost" onClick={() => setStep("map")}>
              {t.back}
            </Button>
            {invalid > 0 && valid.length > 0 && (
              <p className="text-caption text-muted-foreground sm:me-2 max-sm:text-center">
                {t.willSkip(count(invalid))}
              </p>
            )}
            <Button type="button" disabled={valid.length === 0} onClick={startImport}>
              {valid.length === 0 ? t.noneReady : t.importCount(count(valid.length))}
            </Button>
          </div>
        </div>
      )}

      {step === "import" && (
        <div data-slot="csv-import-result" data-state={phase.kind} className="grid gap-4 animate-enter-content" aria-busy={running || undefined}>
          {phase.kind === "running" && (
            <>
              {stepHeading(t.importing(count(valid.length)))}
              <Progress
                value={phase.done}
                max={Math.max(1, valid.length)}
                label={t.imported}
                valueText={phase.done === null ? undefined : t.progress(formatNumber(phase.done, locale), formatNumber(valid.length, locale))}
              />
              <div className="flex justify-end">
                <Button type="button" variant="outline" onClick={() => abortRef.current?.abort()}>
                  {t.cancelImport}
                </Button>
              </div>
            </>
          )}
          {phase.kind === "done" && (
            <>
              <div className="flex items-start gap-3">
                <CircleCheckIcon aria-hidden className="mt-1 size-5 shrink-0 animate-snap-in text-success" />
                <div className="grid gap-1">
                  {stepHeading(t.importedHeading(count(phase.imported)))}
                  <p className="text-body-sm text-pretty text-muted-foreground">
                    {invalid > 0 ? t.skippedBody(count(invalid)) : t.allImported}
                  </p>
                  {phase.message && <div className="text-body-sm">{phase.message}</div>}
                </div>
              </div>
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
                {invalid > 0 && (
                  <Button type="button" variant="outline" startIcon={<DownloadIcon />} onClick={() => download(errorsFilename, csvErrorReport(rows, fields, file?.parsed.delimiter, t))}>
                    {t.downloadSkipped}
                  </Button>
                )}
                <Button type="button" variant="ghost" onClick={reset}>
                  {t.importAnother}
                </Button>
                {onDone && (
                  <Button type="button" onClick={onDone}>
                    {t.done}
                  </Button>
                )}
              </div>
            </>
          )}
          {(phase.kind === "failed" || phase.kind === "cancelled") && (
            <>
              <div className="flex items-start gap-3">
                <OctagonAlertIcon aria-hidden className={cn("mt-1 size-5 shrink-0", phase.kind === "failed" ? "text-destructive" : "text-muted-foreground")} />
                <div className="grid gap-1">
                  {stepHeading(phase.kind === "failed" ? t.failedHeading : t.cancelledHeading)}
                  <p className="text-body-sm text-pretty text-muted-foreground">
                    {phase.kind === "failed" ? phase.message : t.savedBeforeCancel(count(phase.done))}
                  </p>
                </div>
              </div>
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Button type="button" variant="ghost" onClick={reset}>
                  {t.startOver}
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    setPhase({ kind: "idle" });
                    setStep("review");
                  }}
                >
                  {t.backToReview}
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
