/**
 * Chapter 10.1 model: Hamilton's principal function S(x, T; x₀, 0), the action along the TRUE path
 * that leaves x₀ at t = 0 and arrives at x at t = T, for three one-degree systems:
 *   free        V = 0
 *   gravity     V = m g x   (x measured upwards)
 *   oscillator  V = ½ m ω² x²
 * The closed forms are compared with a numerical quadrature of ∫L dt along the path, and the
 * end-point derivatives of the numerical S with the path's own momenta and energy:
 *   ∂S/∂x = p (final momentum),  ∂S/∂x₀ = −p₀,  ∂S/∂T = −E.
 * For the oscillator the boundary problem has no unique solution when sin ωT = 0 (a focal point):
 * every path from x₀ reaches (−1)ⁿx₀ at T = nπ/ω, whatever its initial velocity.
 */

export type SystemKind = 'free' | 'gravity' | 'oscillator';

export interface Params {
  /** mass */
  m: number;
  /** field strength for 'gravity' */
  g: number;
  /** angular frequency for 'oscillator' */
  w: number;
}

/** the lab's units: m = g = ω = 1 */
export const unit: Params = { m: 1, g: 1, w: 1 };

/** an end event of the path: position x at time T, starting from x₀ at t = 0 */
export interface Boundary {
  x0: number;
  x: number;
  T: number;
}

export interface State {
  x: number;
  v: number;
}

export function potential(kind: SystemKind, p: Params, x: number): number {
  if (kind === 'gravity') return p.m * p.g * x;
  if (kind === 'oscillator') return 0.5 * p.m * p.w * p.w * x * x;
  return 0;
}

export function lagrangian(kind: SystemKind, p: Params, s: State): number {
  return 0.5 * p.m * s.v * s.v - potential(kind, p, s.x);
}

/** H = p²/2m + V, written with the velocity */
export function energy(kind: SystemKind, p: Params, s: State): number {
  return 0.5 * p.m * s.v * s.v + potential(kind, p, s.x);
}

/** the exact motion from (x₀, v₀) at t = 0 */
export function motion(kind: SystemKind, p: Params, x0: number, v0: number, t: number): State {
  if (kind === 'gravity') return { x: x0 + v0 * t - 0.5 * p.g * t * t, v: v0 - p.g * t };
  if (kind === 'oscillator') {
    const c = Math.cos(p.w * t);
    const s = Math.sin(p.w * t);
    return { x: x0 * c + (v0 / p.w) * s, v: -x0 * p.w * s + v0 * c };
  }
  return { x: x0 + v0 * t, v: v0 };
}

/**
 * The initial velocity of the true path from (0, x₀) to (T, x). NaN for the oscillator when
 * sin ωT = 0 exactly: there either no path or infinitely many paths join the two events.
 */
export function launchVelocity(kind: SystemKind, p: Params, b: Boundary): number {
  if (kind === 'gravity') return (b.x - b.x0) / b.T + 0.5 * p.g * b.T;
  if (kind === 'oscillator') {
    const s = Math.sin(p.w * b.T);
    if (s === 0) return NaN;
    return (p.w * (b.x - b.x0 * Math.cos(p.w * b.T))) / s;
  }
  return (b.x - b.x0) / b.T;
}

/** the true path between the two events, as a function of t */
export function truePath(kind: SystemKind, p: Params, b: Boundary): (t: number) => State {
  const v0 = launchVelocity(kind, p, b);
  return t => motion(kind, p, b.x0, v0, t);
}

/** closed-form principal function S(x, T; x₀, 0) */
export function principalS(kind: SystemKind, p: Params, b: Boundary): number {
  const { m, g, w } = p;
  const d = b.x - b.x0;
  if (kind === 'gravity') return (m * d * d) / (2 * b.T) - (m * g * b.T * (b.x + b.x0)) / 2 - (m * g * g * b.T ** 3) / 24;
  if (kind === 'oscillator') {
    const s = Math.sin(w * b.T);
    const c = Math.cos(w * b.T);
    return ((m * w) / (2 * s)) * ((b.x * b.x + b.x0 * b.x0) * c - 2 * b.x * b.x0);
  }
  return (m * d * d) / (2 * b.T);
}

/** ∫₀ᵀ L dt along the true path by Simpson's rule with n (even) intervals */
export function actionIntegral(kind: SystemKind, p: Params, b: Boundary, n = 400): number {
  const path = truePath(kind, p, b);
  const h = b.T / n;
  let sum = 0;
  for (let i = 0; i <= n; i++) {
    const weight = i === 0 || i === n ? 1 : i % 2 ? 4 : 2;
    sum += weight * lagrangian(kind, p, path(i * h));
  }
  return (sum * h) / 3;
}

export interface Derivatives {
  /** ∂S/∂x at fixed T, x₀ */
  Sx: number;
  /** ∂S/∂x₀ at fixed x, T */
  Sx0: number;
  /** ∂S/∂T at fixed x, x₀ */
  ST: number;
}

/**
 * Five-point central differences of the NUMERICAL action (error of order h⁴), so that the lab checks
 * dS = p dx − p₀ dx₀ − E dT honestly instead of differentiating the closed form.
 */
export function endpointDerivatives(kind: SystemKind, p: Params, b: Boundary, h = 1e-3, n = 400): Derivatives {
  const S = (c: Boundary) => actionIntegral(kind, p, c, n);
  const d = (shift: (e: number) => Boundary) =>
    (-S(shift(2 * h)) + 8 * S(shift(h)) - 8 * S(shift(-h)) + S(shift(-2 * h))) / (12 * h);
  return {
    Sx: d(e => ({ ...b, x: b.x + e })),
    Sx0: d(e => ({ ...b, x0: b.x0 + e })),
    ST: d(e => ({ ...b, T: b.T + e })),
  };
}

export interface Readout extends Derivatives {
  /** numerical action along the true path */
  S: number;
  /** final momentum m·v(T) of the path */
  p: number;
  /** initial momentum m·v(0) of the path */
  p0: number;
  /** energy of the path */
  E: number;
}

/** everything the lab shows for one end event */
export function readout(kind: SystemKind, p: Params, b: Boundary): Readout {
  const path = truePath(kind, p, b);
  const end = path(b.T);
  const start = path(0);
  return {
    S: actionIntegral(kind, p, b),
    ...endpointDerivatives(kind, p, b),
    p: p.m * end.v,
    p0: p.m * start.v,
    E: energy(kind, p, end),
  };
}

/**
 * A fan of neighbouring true paths from the same start: initial velocities v₀ + k·dv for
 * k = −count…count, each sampled at `samples` + 1 times between 0 and tMax.
 */
export function fan(kind: SystemKind, p: Params, x0: number, v0: number, dv: number, count: number, tMax: number, samples = 120) {
  const paths: { k: number; points: State[] }[] = [];
  for (let k = -count; k <= count; k++) {
    const points = Array.from({ length: samples + 1 }, (_, i) => motion(kind, p, x0, v0 + k * dv, (tMax * i) / samples));
    paths.push({ k, points });
  }
  return paths;
}

/** focal (conjugate) events of the start x₀ up to tMax: for the oscillator t = nπ/ω, x = (−1)ⁿx₀ */
export function focalEvents(kind: SystemKind, p: Params, x0: number, tMax: number): { t: number; x: number }[] {
  if (kind !== 'oscillator') return [];
  const events: { t: number; x: number }[] = [];
  for (let n = 1; (n * Math.PI) / p.w <= tMax; n++) events.push({ t: (n * Math.PI) / p.w, x: n % 2 ? -x0 : x0 });
  return events;
}
