/**
 * Wavefronts of the Hamilton–Jacobi function in a 2-D configuration plane (lesson 10.2).
 *
 * Two systems, both with H = p²/2m + V:
 *  - 'free':  V = 0
 *  - 'field': V = m g y, a uniform field whose force −m g ŷ points down
 *
 * Two solutions S(x, y, t) of the Hamilton–Jacobi equation S_t + H(r, ∇S) = 0 for each system:
 *  - 'plane': the complete integral labelled by the momentum α = (αx, αy) the particles have at y = 0,
 *      free:  S = αx x + αy y − α² t / 2m
 *      field: S = αx x + W(y) − α² t / 2m,
 *             W(y) = σ (|αy|³ − (αy² − 2m²g y)^{3/2}) / (3m²g),  σ = sign αy  (W(0) = 0, W → αy y as g → 0)
 *    Above the turning line y* = αy² / 2m²g the momentum would be imaginary: S is not defined there.
 *  - 'point': the principal function of chapter 10.1 from the source r₀ at t = 0 (all speeds at once),
 *      S = m |r − r₀|² / 2t − m g t (y + y₀) / 2 − m g² t³ / 24      (g = 0 for the free particle)
 *
 * The momentum of the particle at r is ∇S, its energy is −∂S/∂t, and Jacobi's theorem says that the
 * derivatives of S with respect to its constants (∂S/∂α for the plane wave, −∂S/∂r₀ for the point
 * source) stay fixed along the motion. Everything here is pure: no DOM.
 */

export type Sys = 'free' | 'field';
export type Kind = 'plane' | 'point';
export type Pt = [number, number];

export interface Wave {
  sys: Sys;
  kind: Kind;
  /** mass */
  m: number;
  /** field strength; ignored for the free particle */
  g: number;
  /** plane wave only: the energy, which fixes |α| = √(2mE) */
  E: number;
  /** plane wave only: direction of α at y = 0, in radians from the x axis */
  theta: number;
}

/** the defaults of the lab: unit mass and unit field */
export const unitWave = (sys: Sys, kind: Kind, E = 2, theta = Math.PI / 6): Wave => ({ sys, kind, m: 1, g: 1, E, theta });

/** the field strength that actually acts: 0 for the free particle */
export const gOf = (w: Wave) => (w.sys === 'field' ? w.g : 0);

/** the plane-wave label α = √(2mE)(cos θ, sin θ), the momentum at y = 0 */
export function alpha(w: Wave): Pt {
  const a = Math.sqrt(2 * w.m * Math.max(0, w.E));
  return [a * Math.cos(w.theta), a * Math.sin(w.theta)];
}

/** potential energy V = m g y */
export const potential = (w: Wave, y: number) => w.m * gOf(w) * y;

/** the turning line y* = αy²/2m²g of the plane wave in a field (+∞ when there is none) */
export function turningLine(w: Wave): number {
  const g = gOf(w);
  if (w.kind !== 'plane' || g === 0) return Infinity;
  const ay = alpha(w)[1];
  return (ay * ay) / (2 * w.m * w.m * g);
}

/** plane-wave S for an explicit label (ax, ay); NaN above the turning line */
export function planeAction(m: number, g: number, ax: number, ay: number, x: number, y: number, t: number): number {
  const kinetic = ((ax * ax + ay * ay) * t) / (2 * m);
  if (g === 0) return ax * x + ay * y - kinetic;
  const k = ay * ay - 2 * m * m * g * y;
  if (k < 0) return NaN;
  const sigma = ay >= 0 ? 1 : -1;
  const W = (sigma * (Math.abs(ay) ** 3 - k ** 1.5)) / (3 * m * m * g);
  return ax * x + W - kinetic;
}

/** point-source S from (x0, y0) at time 0 to (x, y) at time t > 0 */
export function pointAction(m: number, g: number, x0: number, y0: number, x: number, y: number, t: number): number {
  const d2 = (x - x0) ** 2 + (y - y0) ** 2;
  return (m * d2) / (2 * t) - (m * g * t * (y + y0)) / 2 - (m * g * g * t ** 3) / 24;
}

/** S(x, y, t) of the chosen solution */
export function action(w: Wave, x: number, y: number, t: number): number {
  const g = gOf(w);
  if (w.kind === 'point') return pointAction(w.m, g, 0, 0, x, y, t);
  const [ax, ay] = alpha(w);
  return planeAction(w.m, g, ax, ay, x, y, t);
}

/** the exact momentum ∇S; null where S is not defined */
export function momentum(w: Wave, x: number, y: number, t: number): Pt | null {
  const g = gOf(w);
  if (w.kind === 'point') return [(w.m * x) / t, (w.m * y) / t - (w.m * g * t) / 2];
  const [ax, ay] = alpha(w);
  if (g === 0) return [ax, ay];
  const k = ay * ay - 2 * w.m * w.m * g * y;
  if (k < 0) return null;
  return [ax, (ay >= 0 ? 1 : -1) * Math.sqrt(k)];
}

/** the exact energy −∂S/∂t of the particle at (x, y) */
export function energy(w: Wave, x: number, y: number, t: number): number {
  if (w.kind === 'plane') return w.E;
  const g = gOf(w);
  return (w.m * (x * x + y * y)) / (2 * t * t) + (w.m * g * y) / 2 + (w.m * g * g * t * t) / 8;
}

export interface Probe {
  S: number;
  /** ∇S by central differences */
  grad: Pt;
  /** |∇S| */
  p: number;
  /** −∂S/∂t by central differences */
  E: number;
  V: number;
  /** √(2m(E − V)), what the HJ equation says |∇S| must be */
  local: number;
  /** S_t + H(r, ∇S), zero for a solution */
  residual: number;
  /** Jacobi's constants: ∂S/∂α (plane) or −∂S/∂r₀ (point), by central differences */
  beta: Pt;
}

/**
 * What the lab reads at a probe point: every derivative by central differences of S itself, so the
 * readout tests the formula for S rather than repeating the formula for ∇S. Null in the forbidden zone.
 */
export function probe(w: Wave, x: number, y: number, t: number, h = 1e-5): Probe | null {
  const S = action(w, x, y, t);
  const f = [action(w, x + h, y, t), action(w, x - h, y, t), action(w, x, y + h, t), action(w, x, y - h, t)];
  const tp = action(w, x, y, t + h);
  const tm = action(w, x, y, t - h);
  if (![S, ...f, tp, tm].every(Number.isFinite)) return null;
  const grad: Pt = [(f[0] - f[1]) / (2 * h), (f[2] - f[3]) / (2 * h)];
  const St = (tp - tm) / (2 * h);
  const V = potential(w, y);
  const E = -St;
  const p = Math.hypot(grad[0], grad[1]);
  return { S, grad, p, E, V, local: Math.sqrt(Math.max(0, 2 * w.m * (E - V))), residual: St + (p * p) / (2 * w.m) + V, beta: jacobi(w, x, y, t, h) };
}

/** Jacobi's constants by central differences: ∂S/∂(αx, αy) for the plane wave, −∂S/∂(x₀, y₀) for the source */
export function jacobi(w: Wave, x: number, y: number, t: number, h = 1e-5): Pt {
  const g = gOf(w);
  if (w.kind === 'point') {
    const d = (dx: number, dy: number) => pointAction(w.m, g, dx, dy, x, y, t);
    return [-(d(h, 0) - d(-h, 0)) / (2 * h), -(d(0, h) - d(0, -h)) / (2 * h)];
  }
  const [ax, ay] = alpha(w);
  const d = (dx: number, dy: number) => planeAction(w.m, g, ax + dx, ay + dy, x, y, t);
  return [(d(h, 0) - d(-h, 0)) / (2 * h), (d(0, h) - d(0, -h)) / (2 * h)];
}

/**
 * Where the particle that is at (x, y) at time t, with momentum ∇S, was or will be at time s:
 * r(s) = r + (p/m)(s − t) − ½ g (s − t)² ŷ.
 */
export function pathAt(w: Wave, x: number, y: number, t: number, s: number): Pt | null {
  const p = momentum(w, x, y, t);
  if (!p) return null;
  const d = s - t;
  return [x + (p[0] / w.m) * d, y + (p[1] / w.m) * d - (gOf(w) * d * d) / 2];
}

/**
 * The centre of the circular fronts of the point source: the origin for the free particle,
 * (0, g t²/2) in the field, the mirror image of the freely falling point (0, −g t²/2).
 */
export const frontCentre = (w: Wave, t: number): Pt => [0, (gOf(w) * t * t) / 2];

/** radius of the point-source front S = level at time t (NaN when the level is below the minimum of S) */
export function frontRadius(w: Wave, level: number, t: number): number {
  const g = gOf(w);
  const r2 = (2 * t * level) / w.m + (g * g * t ** 4) / 3;
  return r2 >= 0 ? Math.sqrt(r2) : NaN;
}

/** the speed with which a plane front of the free particle moves along α: E/|α| = |α|/2m */
export const phaseSpeed = (w: Wave) => w.E / Math.sqrt(2 * w.m * w.E);
