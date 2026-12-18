/**
 * Figures that review components print or announce, reduced to values that
 * can be true. Data from a platform can carry NaN, Infinity, negatives or a
 * score above its scale; printing those ("NaN reviews", "99 out of 5") would
 * state something false. Internal: not part of the package's public API.
 */

/** A count of things: a whole number from 0, or undefined when it isn't a number at all (NaN, ±Infinity, not a number). */
export function toCount(n: unknown): number | undefined {
  return typeof n === "number" && Number.isFinite(n) ? Math.max(0, Math.round(n)) : undefined;
}

/** A score on a scale: capped to [0, scale], or undefined when it isn't a finite number. */
export function toScore(n: unknown, scale: number): number | undefined {
  return typeof n === "number" && Number.isFinite(n) ? Math.min(scale, Math.max(0, n)) : undefined;
}

/** A share: capped to [0, 1], or undefined when it isn't a finite number. */
export function toRatio(n: unknown): number | undefined {
  return typeof n === "number" && Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : undefined;
}

/** A duration or amount that can't be below zero: capped at 0, or undefined when it isn't a finite number. */
export function toNonNegative(n: unknown): number | undefined {
  return typeof n === "number" && Number.isFinite(n) ? Math.max(0, n) : undefined;
}

/** Whole days between two instants, never negative; undefined when either date is invalid. */
export function daysBetween(from: Date | number | undefined | null, to: Date | number | undefined | null): number | undefined {
  if (from == null || to == null) return undefined;
  const a = from.valueOf();
  const b = to.valueOf();
  if (!Number.isFinite(a) || !Number.isFinite(b)) return undefined;
  return Math.max(0, Math.round((b - a) / 86_400_000));
}
