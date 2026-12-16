/**
 * A small RFC 4180 CSV reader and writer with no dependencies.
 *
 * Reads: quoted fields, escaped quotes (""), line breaks inside quotes,
 * CRLF / LF / CR line endings, a UTF-8 byte order mark, and comma,
 * semicolon, tab or pipe delimiters (sniffed when not given). Lenient
 * where spreadsheets are sloppy, and reports what it could not read.
 */

export type CsvDelimiter = "," | ";" | "\t" | "|";

export interface CsvParseOptions {
  /** Field separator. Default "auto": sniffed from the first lines. */
  delimiter?: CsvDelimiter | "auto";
  /** Treat the first row as column names. Default true. */
  header?: boolean;
  /** Drop rows where every field is blank. Default true. */
  skipEmptyLines?: boolean;
  /** Trim spaces around unquoted fields. Default false. */
  trim?: boolean;
  /** Stop after this many data rows (for previews). */
  maxRows?: number;
}

export interface CsvParseError {
  /** "unclosed-quote": a quoted field never ends. "field-count": a row has more or fewer fields than the header. */
  code: "unclosed-quote" | "field-count";
  /** 1-based data row (header excluded), or 0 for the header. */
  row: number;
  message: string;
}

export interface CsvParseResult {
  delimiter: CsvDelimiter;
  /** Column names (empty when header is false). Blank names become "Column 3". */
  headers: string[];
  /** Data rows as arrays of strings. */
  rows: string[][];
  /** Data rows keyed by header (empty when header is false). Missing cells are "". */
  records: Record<string, string>[];
  errors: CsvParseError[];
  /** True when maxRows cut the file short. */
  truncated: boolean;
}

const CANDIDATES: CsvDelimiter[] = [",", ";", "\t", "|"];

/** Strip a UTF-8 byte order mark. */
export function stripBom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

/**
 * Guess the delimiter: the candidate that appears (outside quotes) the same
 * number of times on most of the first lines, preferring more columns.
 * Falls back to a comma.
 */
export function sniffDelimiter(text: string, sampleLines = 10): CsvDelimiter {
  const lines: string[] = [];
  let current = "";
  let quoted = false;
  const source = stripBom(text);
  for (let i = 0; i < source.length && lines.length < sampleLines; i++) {
    const ch = source[i]!;
    if (ch === '"') quoted = !quoted;
    if (!quoted && (ch === "\n" || ch === "\r")) {
      if (ch === "\r" && source[i + 1] === "\n") i++;
      if (current.trim() !== "") lines.push(current);
      current = "";
      continue;
    }
    current += ch;
  }
  if (current.trim() !== "" && lines.length < sampleLines) lines.push(current);
  if (lines.length === 0) return ",";

  let best: { delimiter: CsvDelimiter; score: number } = { delimiter: ",", score: 0 };
  for (const delimiter of CANDIDATES) {
    const counts = lines.map((line) => {
      let n = 0;
      let q = false;
      for (const ch of line) {
        if (ch === '"') q = !q;
        else if (!q && ch === delimiter) n++;
      }
      return n;
    });
    if (counts.every((c) => c === 0)) continue;
    // The most common non-zero count, and how many lines agree with it.
    const tally = new Map<number, number>();
    for (const c of counts) if (c > 0) tally.set(c, (tally.get(c) ?? 0) + 1);
    let mode = 0;
    let agree = 0;
    for (const [c, n] of tally) if (n > agree || (n === agree && c > mode)) [mode, agree] = [c, n];
    // Consistency first, then the number of columns it makes.
    const score = (agree / lines.length) * 1000 + mode;
    if (score > best.score) best = { delimiter, score };
  }
  return best.delimiter;
}

/** Parse CSV text into rows (and records keyed by the header row). */
export function parseCsv(input: string, options: CsvParseOptions = {}): CsvParseResult {
  const { header = true, skipEmptyLines = true, trim = false, maxRows } = options;
  const text = stripBom(input);
  const delimiter = !options.delimiter || options.delimiter === "auto" ? sniffDelimiter(text) : options.delimiter;
  const errors: CsvParseError[] = [];
  const raw: string[][] = [];
  const limit = maxRows === undefined ? Infinity : maxRows + (header ? 1 : 0);
  let truncated = false;

  let row: string[] = [];
  let field = "";
  let quoted = false; // inside a quoted field
  let wasQuoted = false; // the current field started with a quote
  let i = 0;
  const n = text.length;

  const endField = () => {
    row.push(trim && !wasQuoted ? field.trim() : field);
    field = "";
    wasQuoted = false;
  };
  const endRow = () => {
    endField();
    const blank = row.length === 1 && row[0] === "";
    if (!(skipEmptyLines && (blank || row.every((f) => f.trim() === "")))) raw.push(row);
    row = [];
  };

  while (i < n) {
    const ch = text[i]!;
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        quoted = false;
        i++;
        continue;
      }
      field += ch;
      i++;
      continue;
    }
    if (ch === '"' && field.length === 0 && !wasQuoted) {
      quoted = true;
      wasQuoted = true;
      i++;
      continue;
    }
    if (ch === delimiter) {
      endField();
      i++;
      continue;
    }
    if (ch === "\n" || ch === "\r") {
      endRow();
      i += ch === "\r" && text[i + 1] === "\n" ? 2 : 1;
      if (raw.length >= limit) {
        truncated = i < n && text.slice(i).trim() !== "";
        break;
      }
      continue;
    }
    // A stray quote inside an unquoted field (or after a closing quote) is kept as text.
    field += ch;
    i++;
  }
  if (!truncated && (field !== "" || row.length > 0 || quoted)) {
    if (quoted) {
      errors.push({ code: "unclosed-quote", row: Math.max(0, raw.length - (header ? 1 : 0) + 1), message: "A quoted field is never closed; the rest of the file was read as one value." });
    }
    endRow();
  }

  let headers: string[] = [];
  let rows = raw;
  if (header && raw.length > 0) {
    const seen = new Map<string, number>();
    headers = raw[0]!.map((h, index) => {
      const base = h.trim() || `Column ${index + 1}`;
      const count = seen.get(base) ?? 0;
      seen.set(base, count + 1);
      return count === 0 ? base : `${base} (${count + 1})`;
    });
    rows = raw.slice(1);
  }
  const records: Record<string, string>[] = [];
  if (header) {
    rows.forEach((r, index) => {
      if (r.length !== headers.length) {
        errors.push({
          code: "field-count",
          row: index + 1,
          message: `Row ${index + 1} has ${r.length} ${r.length === 1 ? "field" : "fields"}; the header has ${headers.length}.`,
        });
      }
      // Defined, not assigned: a column named "__proto__" keeps its values.
      const record: Record<string, string> = {};
      headers.forEach((h, c) => Object.defineProperty(record, h, { value: r[c] ?? "", enumerable: true, writable: true, configurable: true }));
      records.push(record);
    });
  }
  return { delimiter, headers, rows, records, errors, truncated };
}

export interface CsvStringifyOptions {
  delimiter?: CsvDelimiter;
  /** Default "\r\n" (RFC 4180). */
  newline?: string;
  /**
   * Prefix cells that start with = + - @ | (and tab / CR), also after leading
   * spaces or no-break spaces, with an apostrophe, so a spreadsheet does not
   * run them as formulas. Default true.
   */
  escapeFormulae?: boolean;
  /** Prepend a byte order mark so Excel reads UTF-8. Default false. */
  bom?: boolean;
}

/**
 * Whether a spreadsheet could read the text as a formula: it starts with
 * = + - @ | tab or CR, also after spaces or no-break spaces (several
 * spreadsheets trim those before parsing).
 */
export function isFormulaLike(text: string): boolean {
  return /^[\t\r]/.test(text) || /^[\s\u00a0\u2000-\u200b\u202f\u3000\ufeff]*[=+\-@|]/.test(text);
}

/** Write rows as CSV, quoting only where needed. */
export function toCsv(rows: readonly (readonly (string | number | boolean | null | undefined)[])[], options: CsvStringifyOptions = {}): string {
  const { delimiter = ",", newline = "\r\n", escapeFormulae = true, bom = false } = options;
  const cell = (value: string | number | boolean | null | undefined) => {
    let text = value == null ? "" : String(value);
    if (escapeFormulae && typeof value === "string" && isFormulaLike(text)) text = `'${text}`;
    // Any common delimiter is quoted too: a file opened with another separator (";" in Excel es-ES) must not split the cell.
    const needsQuotes = text.includes(delimiter) || /[",;\r\n]/.test(text) || /^\s|\s$/.test(text);
    return needsQuotes ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return (bom ? "﻿" : "") + rows.map((r) => r.map(cell).join(delimiter)).join(newline);
}

/** Lower-case, no accents, no punctuation: "E-mail address" → "emailaddress". For matching column names. */
export function normalizeHeader(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}
