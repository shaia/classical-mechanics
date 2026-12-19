/**
 * Lesson 10.4: the Kepler problem solved by separating the Hamilton–Jacobi equation in polar coordinates.
 *
 * MODEL SPECIFICATION
 * - System: one body of mass m = 1 in the plane, attracted to a fixed centre with k = 1, so
 *   H = p_r²/2 + p_φ²/2r² − 1/r + λ/r². The optional term λ/r² (λ = 0 is pure Kepler) keeps the problem separable
 *   but spoils the closure of the orbits; it is the lab's way of showing that closure is special.
 * - Separation: S = W − Et, W = ℓφ + W_r(r), p_φ = ℓ, p_r = W_r′ = √(2(E + 1/r) − (ℓ² + 2λ)/r²).
 *   Jacobi's theorem gives the orbit from ∂W/∂ℓ = φ − ∫ℓ dr/(r²p_r) = const and the time from
 *   ∂W/∂E = −t₀: t − t₀ = ∫dr/p_r. Both integrals are evaluated numerically here; the closed forms
 *   (the conic r = p/(1 + e cos φ), the period 2πa^{3/2}, J_r = 1/√(−2E) − ℓ) are used only to compare.
 * - Quadrature: on a bound orbit the radial momentum vanishes at r₋ and r₊ like a square root, so the integrands
 *   ℓ/(r²p_r) and 1/p_r are singular there. The substitution r = a − h cos s, a = (r₊ + r₋)/2, h = (r₊ − r₋)/2,
 *   s ∈ [0, π], removes the singularity: p_r = √(−2E)·h sin s / r, so dφ = ℓ ds/(r√(−2E)), dt = r ds/√(−2E) and
 *   p_r dr = √(−2E) h² sin²s ds / r are smooth. They are summed by the trapezoid rule on a uniform grid in s;
 *   for these smooth even periodic integrands the full-range sums converge faster than any power of 1/n.
 *   (For λ = 0, s is the eccentric anomaly U of lesson 5.3, and t = a^{3/2}(s − e sin s) is Kepler's equation.)
 * - Valid when: E < 0, ℓ² + 2λ > 0 and E ≥ −1/(2(ℓ² + 2λ)) (the bottom of the effective potential).
 * - Failure modes: as e → 1 the integrand ℓ/(r√(−2E)) peaks sharply near s = 0 and needs more samples;
 *   n = 1200 keeps the closure angle correct to better than 10⁻⁹ for e ≤ 0.999.
 */

/** Parameters of the lab: energy E, angular momentum ℓ and the optional λ/r² term (m = k = 1). */
export interface KeplerParams {
  E: number;
  l: number;
  lam?: number;
}

/** The orbit's elements, or bound = false when there is no bound motion at these values. */
export interface Elements {
  bound: boolean;
  /** ℓ² + 2λ, the squared "effective" angular momentum in the centrifugal term */
  L2: number;
  /** a = −1/2E, half the sum of the turning points */
  a: number;
  /** e = √(1 + 2E·L2) */
  e: number;
  /** semi-latus rectum p = L2 */
  p: number;
  /** inner turning point r₋ = p/(1 + e) */
  rMin: number;
  /** outer turning point r₊ = a(1 + e) */
  rMax: number;
}

const L2of = (q: KeplerParams) => q.l * q.l + 2 * (q.lam ?? 0);

/** Effective potential V_eff = −1/r + (ℓ² + 2λ)/2r². */
export function veff(r: number, l: number, lam = 0): number {
  return -1 / r + (l * l + 2 * lam) / (2 * r * r);
}

/** Lowest allowed energy, the minimum of V_eff at r = ℓ² + 2λ: −1/2(ℓ² + 2λ). */
export function minimumEnergy(l: number, lam = 0): number {
  return -1 / (2 * (l * l + 2 * lam));
}

/** Radial momentum from the separated HJ equation, p_r = W_r′(r) = √(2(E − V_eff)); zero outside the allowed band. */
export function radialMomentum(r: number, q: KeplerParams): number {
  return Math.sqrt(Math.max(0, 2 * (q.E - veff(r, q.l, q.lam ?? 0))));
}

/** Turning points, eccentricity and semi-major axis from E and ℓ: the roots of E = V_eff(r). */
export function elements(q: KeplerParams): Elements {
  const L2 = L2of(q);
  const disc = 1 + 2 * q.E * L2;
  const ok = q.E < 0 && L2 > 0 && disc > -1e-12;
  if (!ok) return { bound: false, L2, a: NaN, e: NaN, p: L2, rMin: NaN, rMax: NaN };
  const e = Math.sqrt(Math.max(0, disc));
  const a = -1 / (2 * q.E);
  return { bound: true, L2, a, e, p: L2, rMin: L2 / (1 + e), rMax: a * (1 + e) };
}

/** Result of the numerical quadrature over one outward half of the radial motion, r₋ → r₊. */
export interface Quadrature {
  el: Elements;
  /** grid radii r_j, from r₋ (j = 0) to r₊ (j = n) */
  r: number[];
  /** φ_j = ∫ℓ dr/(r²p_r) from r₋: the orbit from ∂W/∂ℓ = const, periapsis at φ = 0 */
  phi: number[];
  /** t_j = ∫dr/p_r from r₋: the time from ∂W/∂E = −t₀ */
  t: number[];
  /** Δφ from r₋ to r₊ (π for Kepler: the orbit closes) */
  dphi: number;
  /** radial period 2∫dr/p_r */
  period: number;
  /** radial action J_r = (1/π)∫p_r dr from r₋ to r₊ */
  Jr: number;
}

/** Evaluate ∂W/∂ℓ, ∂W/∂E and the radial action by the trapezoid rule in s with n panels. */
export function quadrature(q: KeplerParams, n = 1200): Quadrature | null {
  const el = elements(q);
  if (!el.bound) return null;
  const k = Math.sqrt(-2 * q.E);
  const h = (el.rMax - el.rMin) / 2;
  const a = (el.rMax + el.rMin) / 2;
  const ds = Math.PI / n;
  const r: number[] = [];
  const phi: number[] = [0];
  const t: number[] = [0];
  let J = 0;
  let prev = { f: 0, g: 0, j: 0 };
  for (let i = 0; i <= n; i++) {
    const s = i * ds;
    const ri = a - h * Math.cos(s);
    const sn = Math.sin(s);
    const cur = { f: q.l / (ri * k), g: ri / k, j: (k * h * h * sn * sn) / ri };
    r.push(ri);
    if (i > 0) {
      phi.push(phi[i - 1] + 0.5 * ds * (prev.f + cur.f));
      t.push(t[i - 1] + 0.5 * ds * (prev.g + cur.g));
      J += 0.5 * ds * (prev.j + cur.j);
    }
    prev = cur;
  }
  return { el, r, phi, t, dphi: phi[n], period: 2 * t[n], Jr: J / Math.PI };
}

/** Closed forms for comparison: Δφ = πℓ/√(ℓ² + 2λ), period 2πa^{3/2}, J_r = 1/√(−2E) − √(ℓ² + 2λ). */
export function closedForm(q: KeplerParams) {
  const el = elements(q);
  const L = Math.sqrt(el.L2);
  return { dphi: (Math.PI * q.l) / L, period: 2 * Math.PI * el.a ** 1.5, Jr: 1 / Math.sqrt(-2 * q.E) - L };
}

/** The Kepler conic r = p/(1 + e cos φ) with p = ℓ², e = √(1 + 2Eℓ²) (λ = 0). */
export function conicRadius(phi: number, E: number, l: number): number {
  const e = Math.sqrt(Math.max(0, 1 + 2 * E * l * l));
  return (l * l) / (1 + e * Math.cos(phi));
}

/** Points (x, y) of the numerically built orbit over `turns` radial periods, every `stride`-th grid point. */
export function orbitPoints(Q: Quadrature, turns = 1, stride = 6): [number, number][] {
  const n = Q.r.length - 1;
  const out: [number, number][] = [];
  const push = (r: number, f: number) => out.push([r * Math.cos(f), r * Math.sin(f)]);
  for (let k = 0; k < turns; k++) {
    const base = 2 * k * Q.dphi;
    for (let j = 0; j < n; j += stride) push(Q.r[j], base + Q.phi[j]);
    for (let j = n; j > 0; j -= stride) push(Q.r[j], base + 2 * Q.dphi - Q.phi[j]);
  }
  push(Q.r[0], 2 * turns * Q.dphi);
  return out;
}

/** State at time t = f·T (0 ≤ f ≤ 1) after the periapsis, by inverting the tabulated t_j: returns t, r, φ. */
export function stateAt(Q: Quadrature, f: number): { t: number; r: number; phi: number } {
  const n = Q.r.length - 1;
  const half = Q.t[n];
  const tau = Math.min(1, Math.max(0, f)) * Q.period;
  const back = tau > half;
  const target = back ? Q.period - tau : tau;
  let lo = 0;
  let hi = n;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (Q.t[mid] <= target) lo = mid;
    else hi = mid;
  }
  const span = Q.t[hi] - Q.t[lo];
  const w = span > 0 ? (target - Q.t[lo]) / span : 0;
  const r = Q.r[lo] + w * (Q.r[hi] - Q.r[lo]);
  const phi = Q.phi[lo] + w * (Q.phi[hi] - Q.phi[lo]);
  return { t: tau, r, phi: back ? 2 * Q.dphi - phi : phi };
}

/** Kepler's equation U − e sin U = M solved for the eccentric anomaly U by Newton's method. */
export function solveKepler(M: number, e: number): number {
  let U = e < 0.8 ? M : Math.PI;
  for (let i = 0; i < 50; i++) {
    const d = (U - e * Math.sin(U) - M) / (1 - e * Math.cos(U));
    U -= d;
    if (Math.abs(d) < 1e-14) break;
  }
  return U;
}

/** True anomaly φ from the eccentric anomaly U: tan(φ/2) = √((1 + e)/(1 − e)) tan(U/2), continuous in U. */
export function trueFromEccentric(U: number, e: number): number {
  return 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(U / 2), Math.sqrt(1 - e) * Math.cos(U / 2));
}
