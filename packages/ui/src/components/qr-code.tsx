"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";

/*
 * A small, dependency-free QR Code encoder (ISO/IEC 18004): byte mode (UTF-8),
 * versions 1–40, error correction L, M, Q and H, all eight masks scored with
 * the standard penalty rules. The algorithm follows the public reference
 * design popularised by Project Nayuki's qrcodegen (MIT).
 */

export type QrErrorCorrection = "L" | "M" | "Q" | "H";

const ECC_ORDINAL: Record<QrErrorCorrection, number> = { L: 0, M: 1, Q: 2, H: 3 };
const ECC_FORMAT_BITS: Record<QrErrorCorrection, number> = { L: 1, M: 0, Q: 3, H: 2 };

// Indexed [ecc ordinal][version]; index 0 is unused.
const ECC_CODEWORDS_PER_BLOCK: readonly (readonly number[])[] = [
  [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
  [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
];
const NUM_ERROR_CORRECTION_BLOCKS: readonly (readonly number[])[] = [
  [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
  [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
  [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
  [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81],
];

function numRawDataModules(ver: number): number {
  let result = (16 * ver + 128) * ver + 64;
  if (ver >= 2) {
    const numAlign = Math.floor(ver / 7) + 2;
    result -= (25 * numAlign - 10) * numAlign - 55;
    if (ver >= 7) result -= 36;
  }
  return result;
}

function numDataCodewords(ver: number, ecc: QrErrorCorrection): number {
  const e = ECC_ORDINAL[ecc];
  return Math.floor(numRawDataModules(ver) / 8) - ECC_CODEWORDS_PER_BLOCK[e]![ver]! * NUM_ERROR_CORRECTION_BLOCKS[e]![ver]!;
}

// Reed–Solomon over GF(2^8) with the 0x11D polynomial.
function rsMultiply(x: number, y: number): number {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z & 0xff;
}

function rsDivisor(degree: number): number[] {
  const result = new Array<number>(degree).fill(0);
  result[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < result.length; j++) {
      result[j] = rsMultiply(result[j]!, root);
      if (j + 1 < result.length) result[j] = result[j]! ^ result[j + 1]!;
    }
    root = rsMultiply(root, 0x02);
  }
  return result;
}

function rsRemainder(data: readonly number[], divisor: readonly number[]): number[] {
  const result = divisor.map(() => 0);
  for (const b of data) {
    const factor = b ^ result.shift()!;
    result.push(0);
    divisor.forEach((coef, i) => (result[i] = result[i]! ^ rsMultiply(coef, factor)));
  }
  return result;
}

function alignmentPositions(ver: number): number[] {
  if (ver === 1) return [];
  const numAlign = Math.floor(ver / 7) + 2;
  const step = ver === 32 ? 26 : Math.ceil((ver * 4 + 4) / (numAlign * 2 - 2)) * 2;
  const result = [6];
  for (let pos = ver * 4 + 10; result.length < numAlign; pos -= step) result.splice(1, 0, pos);
  return result;
}

/** An encoded QR symbol: `size` × `size` modules, true = dark. */
export interface QrMatrix {
  version: number;
  size: number;
  ecc: QrErrorCorrection;
  mask: number;
  modules: boolean[][];
}

/**
 * Encode text (UTF-8, byte mode) as a QR symbol. Picks the smallest version
 * that fits; when `boostEcc` is on (default) it raises the error correction
 * level as far as it fits in that version for free. Versions outside 1–40
 * are clamped (a maxVersion below minVersion is raised to it); the only
 * RangeError left is "text too long".
 */
export function encodeQr(text: string, ecc: QrErrorCorrection = "M", options: { minVersion?: number; maxVersion?: number; boostEcc?: boolean } = {}): QrMatrix {
  const { boostEcc = true } = options;
  const minVersion = qrVersion(options.minVersion, 1);
  const maxVersion = Math.max(minVersion, qrVersion(options.maxVersion, 40));
  const bytes = Array.from(new TextEncoder().encode(text));

  let version = minVersion;
  let usedBits = 0;
  for (; ; version++) {
    const countBits = version <= 9 ? 8 : 16;
    usedBits = 4 + countBits + bytes.length * 8;
    if (bytes.length < 1 << countBits && usedBits <= numDataCodewords(version, ecc) * 8) break;
    if (version >= maxVersion) throw new RangeError("Text is too long for a QR code at this error correction level.");
  }
  let level = ecc;
  if (boostEcc) {
    for (const next of ["M", "Q", "H"] as const) {
      if (ECC_ORDINAL[next] > ECC_ORDINAL[level] && usedBits <= numDataCodewords(version, next) * 8) level = next;
    }
  }

  // Data bits: mode, count, bytes, terminator, padding.
  const bits: number[] = [];
  const append = (value: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  append(0b0100, 4);
  append(bytes.length, version <= 9 ? 8 : 16);
  for (const b of bytes) append(b, 8);
  const capacity = numDataCodewords(version, level) * 8;
  append(0, Math.min(4, capacity - bits.length));
  append(0, (8 - (bits.length % 8)) % 8);
  for (let pad = 0xec; bits.length < capacity; pad ^= 0xec ^ 0x11) append(pad, 8);
  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j]!;
    data.push(byte);
  }

  // Split into blocks, add error correction, interleave.
  const e = ECC_ORDINAL[level];
  const numBlocks = NUM_ERROR_CORRECTION_BLOCKS[e]![version]!;
  const blockEccLen = ECC_CODEWORDS_PER_BLOCK[e]![version]!;
  const rawCodewords = Math.floor(numRawDataModules(version) / 8);
  const numShortBlocks = numBlocks - (rawCodewords % numBlocks);
  const shortBlockLen = Math.floor(rawCodewords / numBlocks);
  const divisor = rsDivisor(blockEccLen);
  const blocks: number[][] = [];
  for (let i = 0, k = 0; i < numBlocks; i++) {
    const dat = data.slice(k, k + shortBlockLen - blockEccLen + (i < numShortBlocks ? 0 : 1));
    k += dat.length;
    const ecBytes = rsRemainder(dat, divisor);
    if (i < numShortBlocks) dat.push(0);
    blocks.push(dat.concat(ecBytes));
  }
  const codewords: number[] = [];
  for (let i = 0; i < blocks[0]!.length; i++) {
    blocks.forEach((block, j) => {
      if (i !== shortBlockLen - blockEccLen || j >= numShortBlocks) codewords.push(block[i]!);
    });
  }

  // Function patterns.
  const size = version * 4 + 17;
  const modules: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const isFunction: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const setFunction = (x: number, y: number, dark: boolean) => {
    modules[y]![x] = dark;
    isFunction[y]![x] = true;
  };
  for (let i = 0; i < size; i++) {
    setFunction(6, i, i % 2 === 0);
    setFunction(i, 6, i % 2 === 0);
  }
  const finder = (x: number, y: number) => {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        const xx = x + dx;
        const yy = y + dy;
        if (xx >= 0 && xx < size && yy >= 0 && yy < size) setFunction(xx, yy, dist !== 2 && dist !== 4);
      }
    }
  };
  finder(3, 3);
  finder(size - 4, 3);
  finder(3, size - 4);
  const align = alignmentPositions(version);
  const n = align.length;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) continue;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) setFunction(align[i]! + dx, align[j]! + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      }
    }
  }
  const drawFormat = (mask: number) => {
    const fmt = (ECC_FORMAT_BITS[level] << 3) | mask;
    let rem = fmt;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const bitsF = ((fmt << 10) | rem) ^ 0x5412;
    const bit = (i: number) => ((bitsF >>> i) & 1) !== 0;
    for (let i = 0; i <= 5; i++) setFunction(8, i, bit(i));
    setFunction(8, 7, bit(6));
    setFunction(8, 8, bit(7));
    setFunction(7, 8, bit(8));
    for (let i = 9; i < 15; i++) setFunction(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) setFunction(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) setFunction(8, size - 15 + i, bit(i));
    setFunction(8, size - 8, true);
  };
  drawFormat(0);
  if (version >= 7) {
    let rem = version;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const vbits = (version << 12) | rem;
    for (let i = 0; i < 18; i++) {
      const dark = ((vbits >>> i) & 1) !== 0;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      setFunction(a, b, dark);
      setFunction(b, a, dark);
    }
  }

  // Codewords in the zigzag.
  let i = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const upward = ((right + 1) & 2) === 0;
        const y = upward ? size - 1 - vert : vert;
        if (!isFunction[y]![x] && i < codewords.length * 8) {
          modules[y]![x] = ((codewords[i >>> 3]! >>> (7 - (i & 7))) & 1) !== 0;
          i++;
        }
      }
    }
  }

  const applyMask = (mask: number) => {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        let invert: boolean;
        switch (mask) {
          case 0: invert = (x + y) % 2 === 0; break;
          case 1: invert = y % 2 === 0; break;
          case 2: invert = x % 3 === 0; break;
          case 3: invert = (x + y) % 3 === 0; break;
          case 4: invert = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break;
          case 5: invert = ((x * y) % 2) + ((x * y) % 3) === 0; break;
          case 6: invert = (((x * y) % 2) + ((x * y) % 3)) % 2 === 0; break;
          default: invert = (((x + y) % 2) + ((x * y) % 3)) % 2 === 0; break;
        }
        if (!isFunction[y]![x] && invert) modules[y]![x] = !modules[y]![x];
      }
    }
  };

  let bestMask = 0;
  let minPenalty = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    applyMask(mask);
    drawFormat(mask);
    const penalty = penaltyScore(modules, size);
    if (penalty < minPenalty) {
      bestMask = mask;
      minPenalty = penalty;
    }
    applyMask(mask); // undo (XOR)
  }
  applyMask(bestMask);
  drawFormat(bestMask);
  return { version, size, ecc: level, mask: bestMask, modules };
}

function penaltyScore(modules: boolean[][], size: number): number {
  const N1 = 3, N2 = 3, N3 = 40, N4 = 10;
  let result = 0;
  const finderPenaltyAddHistory = (run: number, history: number[]) => {
    if (history[0] === 0) run += size;
    history.pop();
    history.unshift(run);
  };
  const finderPenaltyCount = (history: number[]) => {
    const n = history[1]!;
    const core = n > 0 && history[2] === n && history[3] === n * 3 && history[4] === n && history[5] === n;
    return (core && history[0]! >= n * 4 && history[6]! >= n ? 1 : 0) + (core && history[6]! >= n * 4 && history[0]! >= n ? 1 : 0);
  };
  const finderPenaltyTerminate = (runColor: boolean, run: number, history: number[]) => {
    if (runColor) {
      finderPenaltyAddHistory(run, history);
      run = 0;
    }
    run += size;
    finderPenaltyAddHistory(run, history);
    return finderPenaltyCount(history);
  };
  for (let pass = 0; pass < 2; pass++) {
    for (let a = 0; a < size; a++) {
      let runColor = false;
      let run = 0;
      const history = [0, 0, 0, 0, 0, 0, 0];
      for (let b = 0; b < size; b++) {
        const dark = pass === 0 ? modules[a]![b]! : modules[b]![a]!;
        if (dark === runColor) {
          run++;
          if (run === 5) result += N1;
          else if (run > 5) result++;
        } else {
          finderPenaltyAddHistory(run, history);
          if (!runColor) result += finderPenaltyCount(history) * N3;
          runColor = dark;
          run = 1;
        }
      }
      result += finderPenaltyTerminate(runColor, run, history) * N3;
    }
  }
  for (let y = 0; y < size - 1; y++) {
    for (let x = 0; x < size - 1; x++) {
      const c = modules[y]![x];
      if (c === modules[y]![x + 1] && c === modules[y + 1]![x] && c === modules[y + 1]![x + 1]) result += N2;
    }
  }
  let dark = 0;
  for (const row of modules) for (const m of row) if (m) dark++;
  const total = size * size;
  const k = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;
  result += k * N4;
  return result;
}

/** A QR version, 1–40; anything else (0, 41, NaN) is clamped or replaced by the fallback. */
function qrVersion(value: number | undefined, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? Math.max(1, Math.min(40, Math.trunc(value))) : fallback;
}

/** A quiet zone in modules: negative or NaN would crop the code or break the viewBox, so it falls back to 4. */
function quietZone(margin: number): number {
  return Number.isFinite(margin) && margin >= 0 ? margin : 4;
}

/** A pixel size: anything not a positive number falls back. */
function pixels(size: number, fallback: number): number {
  return Number.isFinite(size) && size > 0 ? size : fallback;
}

/** One SVG path for all dark modules (with the quiet zone offset). */
export function qrPath(matrix: QrMatrix, margin = 4): string {
  margin = quietZone(margin);
  let d = "";
  matrix.modules.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      if (!row[x]) {
        x++;
        continue;
      }
      const start = x;
      while (x < row.length && row[x]) x++;
      d += `M${start + margin} ${y + margin}h${x - start}v1h${start - x}z`;
    }
  });
  return d;
}

/** A standalone SVG document (for downloads). Black on white, as scanners expect. */
export function qrToSvgString(text: string, options: { ecc?: QrErrorCorrection; margin?: number; size?: number } = {}): string {
  const { ecc = "M" } = options;
  const margin = quietZone(options.margin ?? 4);
  const size = pixels(options.size ?? 512, 512);
  const matrix = encodeQr(text, ecc);
  const dim = matrix.size + margin * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dim} ${dim}" width="${size}" height="${size}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${qrPath(matrix, margin)}" fill="#000"/></svg>`;
}

export interface QrCodeLabels {
  /** Accessible name. The label prop wins. */
  name: (value: string) => string;
}

export const defaultQrCodeLabels: QrCodeLabels = {
  name: (value) => `QR code for ${value}`,
};

export interface QrCodeProps extends Omit<React.ComponentProps<"figure">, "children"> {
  /** The text or URL to encode. */
  value: string;
  /** Error correction: L 7%, M 15% (default), Q 25%, H 30%. A centre logo needs H. */
  ecc?: QrErrorCorrection;
  /** Rendered size in px. Default 176. */
  size?: number;
  /** Quiet zone in modules. Default 4 (the standard minimum). */
  margin?: number;
  /** Accessible name. Default "QR code for {value}". */
  label?: string;
  /** Show the encoded value under the code (the text fallback). Default true for URLs and short strings. */
  showValue?: boolean;
  /** A small logo in the centre (an <img>, an svg). Forces error correction H. */
  logo?: React.ReactNode;
  /** Extra content under the code (download buttons, instructions). */
  caption?: React.ReactNode;
  /** Strings, for translation; label still wins. Defaults in defaultQrCodeLabels. */
  labels?: Partial<QrCodeLabels>;
}

/**
 * A scannable QR code as crisp SVG, always dark on a light tile (scanners
 * read inverted codes poorly), with the value as a text fallback.
 */
export function QrCode({ value, ecc = "M", size: sizeProp = 176, margin: marginProp = 4, label, showValue, logo, caption, labels, className, ...props }: QrCodeProps) {
  const t = { ...defaultQrCodeLabels, ...labels };
  const size = pixels(sizeProp, 176);
  const margin = quietZone(marginProp);
  const level = logo ? "H" : ecc;
  // Too long for any QR version at this level: no code, only the text fallback (never a thrown RangeError).
  const matrix = React.useMemo(() => {
    try {
      return encodeQr(value, level);
    } catch (error) {
      if (error instanceof RangeError) return null;
      throw error;
    }
  }, [value, level]);
  const path = React.useMemo(() => (matrix ? qrPath(matrix, margin) : ""), [matrix, margin]);
  if (!matrix) {
    return (
      <figure data-slot="qr-code" data-fallback="" className={cn("inline-grid w-fit justify-items-center gap-2", className)} {...props}>
        <figcaption data-slot="qr-code-caption" className="grid max-w-full justify-items-center gap-2 text-center">
          <span className="max-w-[16rem] font-mono text-caption break-all text-muted-foreground">{value}</span>
          {caption}
        </figcaption>
      </figure>
    );
  }
  const dim = matrix.size + margin * 2;
  const visibleValue = showValue ?? value.length <= 64;
  const logoBox = Math.round(dim * 0.22);
  return (
    <figure
      data-slot="qr-code"
      data-version={matrix.version}
      data-ecc={matrix.ecc}
      className={cn("inline-grid w-fit justify-items-center gap-2", className)}
      {...props}
    >
      {/* A light subtree: the tile stays paper-and-ink in the dark theme. */}
      <div data-slot="qr-code-tile" data-theme="light" className="light relative rounded-xl border border-border bg-background p-1 text-foreground shadow-xs">
        <svg
          role="img"
          aria-label={label ?? t.name(value)}

          viewBox={`0 0 ${dim} ${dim}`}
          width={size}
          height={size}
          shapeRendering="crispEdges"
          className="block max-w-full"
        >
          <path d={path} fill="currentColor" />
          {logo ? (
            <rect
              x={(dim - logoBox) / 2 - 0.5}
              y={(dim - logoBox) / 2 - 0.5}
              width={logoBox + 1}
              height={logoBox + 1}
              rx={1.5}
              className="fill-background"
            />
          ) : null}
        </svg>
        {logo ? (
          <span
            data-slot="qr-code-logo"
            aria-hidden="true"
            className="absolute inset-0 m-auto flex items-center justify-center [&>*]:max-h-full [&>*]:max-w-full"
            style={{ width: `${(logoBox / dim) * 100 * 0.8}%`, height: `${(logoBox / dim) * 100 * 0.8}%` }}
          >
            {logo}
          </span>
        ) : null}
      </div>
      {visibleValue || caption ? (
        <figcaption data-slot="qr-code-caption" className="grid max-w-full justify-items-center gap-2 text-center">
          {visibleValue ? <span className="max-w-[16rem] font-mono text-caption break-all text-muted-foreground">{value}</span> : null}
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}
