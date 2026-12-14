/**
 * Physical springs compiled to CSS `linear()` easing. A spring is defined by
 * stiffness, damping and mass; its duration is the time it takes to settle,
 * so the curve and the duration can never disagree.
 */

export interface Spring {
  stiffness: number;
  damping: number;
  mass: number;
}

export interface CompiledSpring {
  /** CSS `linear()` easing function. */
  easing: string;
  /** Settle time in milliseconds, rounded to 10ms. */
  duration: number;
  /** Largest value reached (1 = no overshoot). */
  peak: number;
}

const DT = 1 / 2000;
const TOLERANCE = 0.005;
const SAMPLES = 32;

export function compileSpring({ stiffness, damping, mass }: Spring): CompiledSpring {
  let x = 0;
  let v = 0;
  let t = 0;
  let peak = 0;
  let settledAt = 0;
  const trace: Array<[number, number]> = [[0, 0]];

  // Semi-implicit Euler integration of a unit step response.
  while (t < 3) {
    const a = (-stiffness * (x - 1) - damping * v) / mass;
    v += a * DT;
    x += v * DT;
    t += DT;
    peak = Math.max(peak, x);
    trace.push([t, x]);
    if (Math.abs(x - 1) > TOLERANCE || Math.abs(v) > TOLERANCE * 10) settledAt = t;
  }

  const total = Math.max(settledAt, 0.05);
  const points: string[] = [];
  for (let i = 0; i <= SAMPLES; i++) {
    const target = (total * i) / SAMPLES;
    const sample = trace[Math.min(trace.length - 1, Math.round(target / DT))]!;
    points.push(i === SAMPLES ? "1" : String(+sample[1].toFixed(4)));
  }

  return {
    easing: `linear(${points.join(", ")})`,
    duration: Math.round((total * 1000) / 10) * 10,
    peak: +peak.toFixed(3),
  };
}

export const springs = {
  /** Small, fast surfaces: popovers, menus, tooltips. Slight overshoot. */
  snappy: { stiffness: 520, damping: 34, mass: 1 },
  /** Large surfaces: dialogs, sheets, panels. No overshoot (critically damped). */
  gentle: { stiffness: 260, damping: 32.25, mass: 1 },
  /** Playful confirmations: toasts, success states. Visible bounce. */
  bouncy: { stiffness: 380, damping: 20, mass: 1 },
} as const satisfies Record<string, Spring>;

export type SpringName = keyof typeof springs;
