import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { BlockInfo } from "../../../lib/blocks";

/**
 * The code of a block: the top-level function that renders it, read from its
 * demo file at build time, with the lines it spans for a GitHub link. Data
 * and small helpers stay in the file; the link points there.
 */
export function blockSource(b: BlockInfo): { code: string; from: number; to: number } | null {
  try {
    const lines = readFileSync(join(process.cwd(), "../..", b.source.file), "utf8").split("\n");
    const start = lines.findIndex((l) => new RegExp(`^(export )?function ${b.source.fn}\\(`).test(l));
    if (start < 0) return null;
    const end = lines.findIndex((l, i) => i > start && l === "}");
    if (end < 0) return null;
    const code = lines
      .slice(start, end + 1)
      .join("\n")
      .replace(/^(export )?/, "export ");
    return { code, from: start + 1, to: end + 1 };
  } catch {
    return null;
  }
}
