/**
 * Lesson 10.6 model: motion on an invariant 2-torus of an integrable system with two degrees of freedom.
 *
 * In action–angle variables the motion is θ₁ = ω₁t, θ₂ = ω₂t + φ with constant frequencies. The lab
 * measures time in units of 1/ω₁, so θ₁ = t and θ₂ = ρt + φ with ρ = ω₂/ω₁. The configuration-space
 * picture is the Lissajous figure q₁ = cos θ₁, q₂ = cos θ₂ (two uncoupled oscillators of unit amplitude).
 * The Poincaré section records θ₂ each time θ₁ passes 0 (mod 2π), i.e. at t = 2πk: θ₂ = 2πkρ + φ.
 * Everything here is pure arithmetic; no DOM.
 */

export const TAU = 2 * Math.PI;

/** angle reduced to [0, 2π) */
export function wrapAngle(a: number): number {
  const b = a - TAU * Math.floor(a / TAU);
  return b >= TAU ? 0 : b;
}

/** shortest distance between two angles on the circle, in [0, π] */
export function circleDistance(a: number, b: number): number {
  const d = wrapAngle(a - b);
  return Math.min(d, TAU - d);
}

export interface TorusPoint {
  th1: number;
  th2: number;
}

/** the two angles at time t, each reduced to [0, 2π) */
export function angles(rho: number, t: number, phi = 0): TorusPoint {
  return { th1: wrapAngle(t), th2: wrapAngle(rho * t + phi) };
}

/** the configuration point (q₁, q₂) = (cos θ₁, cos θ₂) at time t */
export function lissajous(rho: number, t: number, phi = 0): { q1: number; q2: number } {
  return { q1: Math.cos(t), q2: Math.cos(rho * t + phi) };
}

/** number of returns to the section θ₁ = 0 in (0, T]: one per full turn of θ₁ */
export function crossings(T: number): number {
  return Math.max(0, Math.floor(T / TAU + 1e-9));
}

/** θ₂ on the section θ₁ = 0 at t = 2πk for k = 0, 1, …, crossings(T); the first point is the start */
export function sectionPoints(rho: number, T: number, phi = 0): number[] {
  const n = crossings(T);
  return Array.from({ length: n + 1 }, (_, k) => wrapAngle(TAU * k * rho + phi));
}

/** the arcs between neighbouring distinct points on the circle, in increasing order of position */
export function circleGaps(points: number[], tol = 1e-7): number[] {
  const sorted = points.map(wrapAngle).sort((a, b) => a - b);
  const distinct: number[] = [];
  for (const a of sorted) if (!distinct.length || a - distinct[distinct.length - 1] > tol) distinct.push(a);
  // a point just below 2π coincides with one at 0
  if (distinct.length > 1 && TAU - distinct[distinct.length - 1] + distinct[0] <= tol) distinct.pop();
  if (distinct.length <= 1) return [TAU];
  return distinct.map((a, i) => (i + 1 < distinct.length ? distinct[i + 1] - a : TAU - a + distinct[0]));
}

/** the smallest arc between two distinct section points (2π when there is only one point) */
export function minGap(points: number[]): number {
  return Math.min(...circleGaps(points));
}

/** number of distinct arc lengths; the three-gap theorem says it is never more than 3 */
export function gapKinds(points: number[], tol = 1e-6): number {
  const lengths = [...circleGaps(points)].sort((a, b) => a - b);
  let kinds = 0;
  let last = -Infinity;
  for (const g of lengths) {
    if (g - last > tol) {
      kinds++;
      last = g;
    }
  }
  return kinds;
}

/** number of distinct points on the section (repeats appear once the orbit has closed) */
export function distinctPoints(points: number[]): number {
  const g = circleGaps(points);
  return g.length === 1 && g[0] === TAU ? 1 : g.length;
}

export interface Fraction {
  p: number;
  q: number;
}

/** continued-fraction convergents p/q of x ≥ 0, at most `count` of them */
export function convergents(x: number, count: number): Fraction[] {
  const out: Fraction[] = [];
  let [p0, q0, p1, q1] = [1, 0, Math.floor(x), 1];
  let r = x - Math.floor(x);
  out.push({ p: p1, q: q1 });
  while (out.length < count && r > 1e-12) {
    const y = 1 / r;
    const a = Math.floor(y);
    r = y - a;
    [p0, q0, p1, q1] = [p1, q1, a * p1 + p0, a * q1 + q0];
    out.push({ p: p1, q: q1 });
  }
  return out;
}

/**
 * The reduced fraction p/q equal to x within tol, with q ≤ maxDen, or null when there is none
 * (x is then "irrational" as far as this resolution can tell). A slider value such as 0.618 is
 * the exact fraction 309/500.
 */
export function exactFraction(x: number, maxDen = 1000, tol = 1e-9): Fraction | null {
  for (const f of convergents(x, 40)) {
    if (f.q > maxDen) return null;
    if (Math.abs(x - f.p / f.q) <= tol) return f;
  }
  return null;
}

/** the fraction p/q with 1 ≤ q ≤ maxDen nearest to x (smallest q on ties) */
export function nearestRational(x: number, maxDen: number): Fraction {
  let best: Fraction = { p: Math.round(x), q: 1 };
  for (let q = 2; q <= maxDen; q++) {
    const p = Math.round(x * q);
    if (Math.abs(x - p / q) < Math.abs(x - best.p / best.q) - 1e-12) best = { p, q };
  }
  const g = gcd(best.p, best.q);
  return { p: best.p / g, q: best.q / g };
}

export function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a || 1;
}

export interface Closure {
  /** ρ = p/q in lowest terms, or null if no such fraction with q ≤ maxDen */
  fraction: Fraction | null;
  /** has the orbit returned to its starting point by time T? */
  closed: boolean;
  /** time of the first return, 2πq (Infinity when there is no fraction) */
  period: number;
}

/**
 * Closure of θ₁ = t, θ₂ = ρt + φ: the orbit returns to its start exactly when t = 2πq and ρt = 2πp
 * for integers, i.e. after q turns of θ₁ and p turns of θ₂, with ρ = p/q in lowest terms.
 */
export function closure(rho: number, T: number, maxDen = 1000): Closure {
  const fraction = exactFraction(rho, maxDen);
  const period = fraction ? TAU * fraction.q : Infinity;
  return { fraction, closed: T >= period - 1e-9, period };
}

/** first k ≥ 1 for which the section point comes within eps of the start (k ≤ maxK), else null */
export function firstReturn(rho: number, eps: number, maxK = 100000): number | null {
  for (let k = 1; k <= maxK; k++) if (circleDistance(TAU * k * rho, 0) < eps) return k;
  return null;
}

/**
 * The straight pieces of the orbit on the unrolled torus [0, 2π)² up to time T, broken where an
 * angle wraps. Each piece is [θ₁a, θ₂a, θ₁b, θ₂b]; the end of a piece may equal 2π.
 */
export function torusSegments(rho: number, T: number, phi = 0): [number, number, number, number][] {
  const events: number[] = [0];
  for (let k = 1; k * TAU < T; k++) events.push(k * TAU);
  if (rho > 0) {
    const first = Math.ceil((phi + 1e-12) / TAU);
    for (let k = first; (k * TAU - phi) / rho < T; k++) {
      const t = (k * TAU - phi) / rho;
      if (t > 0) events.push(t);
    }
  }
  events.push(T);
  events.sort((a, b) => a - b);
  const out: [number, number, number, number][] = [];
  for (let i = 0; i + 1 < events.length; i++) {
    const a = events[i];
    const b = events[i + 1];
    if (b - a < 1e-9) continue;
    const mid = (a + b) / 2;
    // base the reduction on the midpoint so both ends land in the same cell
    const c1 = TAU * Math.floor(mid / TAU);
    const c2 = TAU * Math.floor((rho * mid + phi) / TAU);
    out.push([a - c1, rho * a + phi - c2, b - c1, rho * b + phi - c2]);
  }
  return out;
}

/* ---------- integrable Hamiltonians in action variables ---------- */

/** H = J₁² + cJ₂ (model 10.6-1): ω₁ = ∂H/∂J₁ = 2J₁, ω₂ = ∂H/∂J₂ = c */
export function frequencies(J1: number, c: number): { w1: number; w2: number } {
  return { w1: 2 * J1, w2: c };
}

/**
 * Bound motion in V = −1/r + β/r² (m = k = 1). The extra term only replaces ℓ² by ℓ² + 2β, so
 * E = −1/(2(J_r + √(ℓ² + 2β))²). Returns ω_φ/ω_r = ℓ/√(ℓ² + 2β); for β = 0 (Kepler) it is 1.
 */
export function keplerFrequencyRatio(ell: number, beta: number): number {
  return ell / Math.sqrt(ell * ell + 2 * beta);
}

/** perihelion advance per radial period: 2π(ω_φ/ω_r − 1) (negative means the ellipse turns backwards) */
export function precessionPerTurn(ell: number, beta: number): number {
  return TAU * (keplerFrequencyRatio(ell, beta) - 1);
}

/* ---------- a non-integrable example ---------- */

/** Hénon–Heiles potential V = (x² + y²)/2 + x²y − y³/3 */
export function henonHeilesV(x: number, y: number): number {
  return (x * x + y * y) / 2 + x * x * y - (y * y * y) / 3;
}

/** ∇V of the Hénon–Heiles potential */
export function henonHeilesGrad(x: number, y: number): [number, number] {
  return [x + 2 * x * y, y + x * x - y * y];
}

/** energy of the three saddle points of the Hénon–Heiles potential: above it orbits can escape */
export const HENON_HEILES_ESCAPE = 1 / 6;
