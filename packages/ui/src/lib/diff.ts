/**
 * Unified diff parsing for DiffView and ChangeReview. Pure functions with no
 * React and no "use client", so they run in Server Components, route handlers
 * and tests. DiffView and ChangeReview re-export everything here.
 */

export interface DiffLine {
  type: "add" | "remove" | "context";
  content: string;
  /** Line number in the old file (remove, context). */
  oldNumber?: number;
  /** Line number in the new file (add, context). */
  newNumber?: number;
}

const hunkHeader = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/;
/** Lines git and diff -u write around hunks: never content. */
const gitHeader = /^(diff |index |new file mode|deleted file mode|old mode|new mode|similarity index|dissimilarity index|rename from|rename to|copy from|copy to|Binary files |GIT binary patch)/;
/** The file names, which look like a removal or an addition: headers only outside a hunk's counted lines. */
const fileNames = /^(--- |\+\+\+ )/;

/**
 * Parse a unified diff into lines with numbers. Takes a bare hunk ("+", "-",
 * " " prefixes) or a whole `git diff`: the header lines (diff --git, index,
 * ---, +++) are skipped, "\ No newline at end of file" is not a line, and an
 * empty diff gives no lines.
 */
export function parseUnifiedDiff(diff: string, start: { old?: number; new?: number } = {}): DiffLine[] {
  if (!diff.trim()) return [];
  let oldN = start.old ?? 1;
  let newN = start.new ?? 1;
  const raws = diff.replace(/\n$/, "").split("\n");
  // Everything before the first @@ is the file header, when there is one.
  let header = raws.some((raw) => hunkHeader.test(raw)) || raws[0]!.startsWith("diff ");
  // Lines left in the current hunk, from its @@ counts. Unbounded for a bare hunk.
  let oldLeft = Infinity;
  let newLeft = Infinity;
  const lines: DiffLine[] = [];
  for (const raw of raws) {
    const hunk = hunkHeader.exec(raw);
    if (hunk) {
      oldN = Number(hunk[1]);
      newN = Number(hunk[3]);
      oldLeft = hunk[2] === undefined ? 1 : Number(hunk[2]);
      newLeft = hunk[4] === undefined ? 1 : Number(hunk[4]);
      header = false;
      continue;
    }
    if (raw.startsWith("\\")) continue;
    if (gitHeader.test(raw) || (fileNames.test(raw) && oldLeft <= 0 && newLeft <= 0)) header = true;
    if (header) continue;
    if (raw.startsWith("+")) {
      lines.push({ type: "add", content: raw.slice(1), newNumber: newN++ });
      newLeft--;
    } else if (raw.startsWith("-")) {
      lines.push({ type: "remove", content: raw.slice(1), oldNumber: oldN++ });
      oldLeft--;
    } else {
      lines.push({ type: "context", content: raw.startsWith(" ") ? raw.slice(1) : raw, oldNumber: oldN++, newNumber: newN++ });
      oldLeft--;
      newLeft--;
    }
  }
  return lines;
}

export interface ChangeHunk {
  /** `${path}#${index}`: the key used in decisions. */
  key: string;
  header: string;
  lines: DiffLine[];
  added: number;
  removed: number;
}

/**
 * Split a file's unified diff into hunks, each parsed with parseUnifiedDiff.
 * The git header before the first @@ is not a hunk, and a diff with no
 * changed or context lines (empty, binary, mode-only) has no hunks.
 */
export function splitHunks(path: string, diff: string): ChangeHunk[] {
  const chunks: string[] = [];
  for (const line of diff.replace(/\n$/, "").split("\n")) {
    if (line.startsWith("@@") || chunks.length === 0) chunks.push(line);
    else chunks[chunks.length - 1] += `\n${line}`;
  }
  const hasHunks = chunks.some((chunk) => chunk.startsWith("@@"));
  return chunks
    .filter((chunk) => !hasHunks || chunk.startsWith("@@"))
    .map((chunk) => ({ chunk, lines: parseUnifiedDiff(chunk) }))
    .filter(({ chunk, lines }) => chunk.startsWith("@@") || lines.length > 0)
    .map(({ chunk, lines }, i) => ({
      key: `${path}#${i}`,
      header: chunk.startsWith("@@") ? chunk.split("\n")[0]!.replace(/@@ (.*?) @@.*/, "$1") : "",
      lines,
      added: lines.filter((l) => l.type === "add").length,
      removed: lines.filter((l) => l.type === "remove").length,
    }));
}
