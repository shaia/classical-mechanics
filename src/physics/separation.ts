/**
 * Lesson 10.3 model: separation of variables in the Hamilton–Jacobi equation for one degree of
 * freedom. For H = p²/2m + V(q) without explicit time, S = W(q) − Et and
 *
 *   W′(q) = ±√(2m(E − V(q))),   t − t₀ = ∂W/∂E = ∫ m dq / √(2m(E − V)).
 *
 * The motion follows by quadrature. This module evaluates W and ∂W/∂E numerically, inverts the
 * quadrature to get q(t), and integrates Hamilton's equations independently (RK4) so the two can be
 * compared. Every potential here has its minimum V(0) = 0 at q = 0, and times are measured from the
 * moment the particle passes q = 0 moving forward (p > 0). Units: m = 1 unless an argument says
 * otherwise.
 */

export type PotentialKind = 'oscillator' | 'quartic' | 'wedge' | 'morse';

export interface Potential {
  /** V(q) */
  V: (q: number) => number;
  /** dV/dq (one-sided at a kink) */
  dV: (q: number) => number;
  /** turning points q₋ < 0 < q₊ where V = E, in closed form */
  turning: (E: number) => [number, number];
  /** half period with m = 1 in closed form, as a check on the quadrature */
  halfPeriod: (E: number) => number;
  /**
   * for a force with a jump at q = 0 (the wedge): V′ continued smoothly from the side `side`,
   * so that a Runge–Kutta step never straddles the jump (see hamiltonPath)
   */
  dVSide?: (q: number, side: 1 | -1) => number;
  /** largest energy that still gives a bounded orbit in the lab */
  maxE: number;
}

/** ∫₀¹ du/√(1−u⁴) = ϖ/2 (half the lemniscate constant), for the quartic half period */
export const LEMNISCATE_HALF = 1.3110287771460599;

export const potentials: Record<PotentialKind, Potential> = {
  // V = q²/2 (ω = 1 when m = 1): T/2 = π, independent of E
  oscillator: {
    V: q => (q * q) / 2,
    dV: q => q,
    turning: E => [-Math.sqrt(2 * E), Math.sqrt(2 * E)],
    halfPeriod: () => Math.PI,
    maxE: 4,
  },
  // V = q⁴/4: q± = ±(4E)^{1/4}, T/2 = 2√2 ϖ/2 / q₊, so T ∝ E^{−1/4}
  quartic: {
    V: q => q ** 4 / 4,
    dV: q => q ** 3,
    turning: E => {
      const a = (4 * E) ** 0.25;
      return [-a, a];
    },
    halfPeriod: E => (2 * Math.SQRT2 * LEMNISCATE_HALF) / (4 * E) ** 0.25,
    maxE: 4,
  },
  // V = F|q| with F = 1: q± = ±E/F, uniform deceleration on each side, T/2 = 2√(2mE)/F
  wedge: {
    V: q => Math.abs(q),
    dV: q => (q > 0 ? 1 : q < 0 ? -1 : 0),
    turning: E => [-E, E],
    halfPeriod: E => 2 * Math.sqrt(2 * E),
    maxE: 2.9,
    dVSide: (_q, side) => side,
  },
  // Morse well V = D(1 − e^{−aq})² with D = a = 1: q± = −ln(1 ∓ √E), ω(E) = √2·√(1 − E)
  morse: {
    V: q => (1 - Math.exp(-q)) ** 2,
    dV: q => 2 * (1 - Math.exp(-q)) * Math.exp(-q),
    turning: E => [-Math.log(1 + Math.sqrt(E)), -Math.log(1 - Math.sqrt(E))],
    halfPeriod: E => Math.PI / Math.sqrt(2 * (1 - E)),
    maxE: 0.9,
  },
};

/* ---------- Gauss–Legendre quadrature ---------- */

/** nodes and weights of the n-point Gauss–Legendre rule on [−1, 1], by Newton's method */
function gaussLegendre(n: number): { x: number[]; w: number[] } {
  const x: number[] = [];
  const w: number[] = [];
  for (let i = 1; i <= n; i++) {
    let z = Math.cos((Math.PI * (i - 0.25)) / (n + 0.5));
    let dp = 1;
    for (let it = 0; it < 100; it++) {
      let p0 = 1;
      let p1 = z;
      for (let k = 2; k <= n; k++) {
        const p2 = ((2 * k - 1) * z * p1 - (k - 1) * p0) / k;
        p0 = p1;
        p1 = p2;
      }
      dp = (n * (z * p1 - p0)) / (z * z - 1);
      const dz = p1 / dp;
      z -= dz;
      if (Math.abs(dz) < 1e-15) break;
    }
    x.push(z);
    w.push(2 / ((1 - z * z) * dp * dp));
  }
  return { x, w };
}

const GL = gaussLegendre(10);

/** ∫ₐᵇ f by composite 10-point Gauss–Legendre on `panels` equal panels (never samples a or b) */
export function integrate(f: (x: number) => number, a: number, b: number, panels = 24): number {
  const h = (b - a) / panels;
  let sum = 0;
  for (let j = 0; j < panels; j++) {
    const mid = a + (j + 0.5) * h;
    for (let k = 0; k < GL.x.length; k++) sum += GL.w[k] * f(mid + (h / 2) * GL.x[k]);
  }
  return (sum * h) / 2;
}

/* ---------- the reduced action W and its energy derivative ---------- */

/** |W′(q)| = √(2m(E − V)); zero outside the allowed region, where W′ would be imaginary */
export function momentum(kind: PotentialKind, E: number, q: number, m = 1): number {
  return Math.sqrt(2 * m * Math.max(0, E - potentials[kind].V(q)));
}

/** the two branches W′ = ±√(2m(E − V)), or null where E < V (forbidden region) */
export function branches(kind: PotentialKind, E: number, q: number, m = 1): [number, number] | null {
  if (E < potentials[kind].V(q)) return null;
  const p = momentum(kind, E, q, m);
  return [p, -p];
}

/**
 * Turning-point substitution q = q₋ + (q₊ − q₋)(1 − cos θ)/2, θ ∈ [0, π]. It removes the
 * 1/√(E − V) singularity at both ends: dq = (Δ/2) sin θ dθ vanishes as fast as √(E − V).
 */
function chart(kind: PotentialKind, E: number) {
  const [lo, hi] = potentials[kind].turning(E);
  const half = (hi - lo) / 2;
  const qOf = (th: number) => lo + half * (1 - Math.cos(th));
  const thetaOf = (q: number) => Math.acos(Math.max(-1, Math.min(1, 1 - (q - lo) / half)));
  return { lo, hi, half, qOf, thetaOf };
}

/** ∫ g over q from qa to qb, written in θ and split at q = 0 (the minimum, and the wedge's kink) */
function overQ(kind: PotentialKind, E: number, qa: number, qb: number, g: (q: number) => number) {
  const c = chart(kind, E);
  const clamp = (q: number) => Math.max(c.lo, Math.min(c.hi, q));
  const ta = c.thetaOf(clamp(qa));
  const tb = c.thetaOf(clamp(qb));
  const t0 = c.thetaOf(0);
  const f = (th: number) => g(c.qOf(th)) * c.half * Math.sin(th);
  if ((ta - t0) * (tb - t0) < 0) return integrate(f, ta, t0) + integrate(f, t0, tb);
  return integrate(f, ta, tb);
}

/** reduced action on the forward branch, W(q) = ∫₀^q √(2m(E − V)) dq′ */
export function reducedAction(kind: PotentialKind, E: number, q: number, m = 1): number {
  return overQ(kind, E, 0, q, x => momentum(kind, E, x, m));
}

/**
 * ∂W/∂E on the forward branch: the time from q = 0 to q, t(q) = ∫₀^q m dq′/√(2m(E − V)).
 * Negative for q < 0 (the particle was there before it passed the bottom).
 */
export function quadratureTime(kind: PotentialKind, E: number, q: number, m = 1): number {
  const V = potentials[kind].V;
  // Gauss nodes never sit on a turning point, so E − V > 0 at every node; the guard only
  // protects against rounding, and the sin θ factor makes the dropped piece negligible
  return overQ(kind, E, 0, q, x => {
    const k = 2 * m * (E - V(x));
    return k > 0 ? m / Math.sqrt(k) : 0;
  });
}

/** half period by quadrature: ∫ from q₋ to q₊ of m dq/p */
export function quadratureHalfPeriod(kind: PotentialKind, E: number, m = 1): number {
  const [lo, hi] = potentials[kind].turning(E);
  return quadratureTime(kind, E, hi, m) - quadratureTime(kind, E, lo, m);
}

/** times from the bottom to each turning point: t(q₋) < 0 < t(q₊) */
export function turningTimes(kind: PotentialKind, E: number, m = 1): [number, number] {
  const [lo, hi] = potentials[kind].turning(E);
  return [quadratureTime(kind, E, lo, m), quadratureTime(kind, E, hi, m)];
}

/**
 * q(t) by inverting the quadrature, with t measured from the forward passage through q = 0.
 * Over one period: forward branch from 0 to q₊, return branch (W′ < 0) from q₊ to q₋ — the
 * mirror image in time of the forward branch — and the forward branch again from q₋ to 0.
 * Returns the position and the sign of the branch (+1 forward, −1 return).
 */
export function quadratureQ(kind: PotentialKind, E: number, t: number, m = 1): { q: number; branch: 1 | -1 } {
  const [lo, hi] = potentials[kind].turning(E);
  const [tLo, tHi] = turningTimes(kind, E, m);
  const half = tHi - tLo;
  const period = 2 * half;
  let s = t - period * Math.floor(t / period);
  let branch: 1 | -1 = 1;
  if (s <= tHi) {
    /* forward, 0 → q₊ */
  } else if (s <= tHi + half) {
    s = 2 * tHi - s;
    branch = -1;
  } else s -= period;
  // bisection on the monotonic t(q) over [q₋, q₊]
  let a = lo;
  let b = hi;
  for (let i = 0; i < 60; i++) {
    const mid = (a + b) / 2;
    if (quadratureTime(kind, E, mid, m) < s) a = mid;
    else b = mid;
  }
  return { q: (a + b) / 2, branch };
}

/* ---------- independent check: Hamilton's equations ---------- */

export interface Sample {
  t: number;
  q: number;
  p: number;
}

/**
 * Hamilton's equations q̇ = p/m, ṗ = −V′(q) by fourth-order Runge–Kutta, started at q = 0 with
 * p = +√(2mE) at t = 0, up to `duration`. For a force that jumps at q = 0 (the wedge) a step that
 * crosses q = 0 is cut at the crossing, found by bisection, so each piece sees a smooth force.
 */
export function hamiltonPath(kind: PotentialKind, E: number, duration: number, dt = 0.002, m = 1): Sample[] {
  const pot = potentials[kind];
  const rk4 = (q: number, p: number, h: number, side: 1 | -1): [number, number] => {
    const force = (x: number) => -(pot.dVSide ? pot.dVSide(x, side) : pot.dV(x));
    const k1 = [p / m, force(q)];
    const k2 = [(p + (h / 2) * k1[1]) / m, force(q + (h / 2) * k1[0])];
    const k3 = [(p + (h / 2) * k2[1]) / m, force(q + (h / 2) * k2[0])];
    const k4 = [(p + h * k3[1]) / m, force(q + h * k3[0])];
    return [q + (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), p + (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])];
  };
  let q = 0;
  let p = Math.sqrt(2 * m * E);
  const n = Math.ceil(duration / dt);
  const h = duration / n;
  const out: Sample[] = [{ t: 0, q, p }];
  for (let i = 1; i <= n; i++) {
    const side: 1 | -1 = q > 0 || (q === 0 && p > 0) ? 1 : -1;
    let [nq, np] = rk4(q, p, h, side);
    if (pot.dVSide && nq * side < 0) {
      // bisect for the sub-step that lands on q = 0, then finish the step on the other side
      let a = 0;
      let b = h;
      for (let it = 0; it < 50; it++) {
        const mid = (a + b) / 2;
        if (rk4(q, p, mid, side)[0] * side > 0) a = mid;
        else b = mid;
      }
      const [, pc] = rk4(q, p, b, side);
      [nq, np] = rk4(0, pc, h - b, side === 1 ? -1 : 1);
    }
    q = nq;
    p = np;
    out.push({ t: i * h, q, p });
  }
  return out;
}

/** times at which the numerical p changes sign, linearly interpolated: the turning instants */
export function turningInstants(path: Sample[]): { t: number; q: number }[] {
  const out: { t: number; q: number }[] = [];
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    if (a.p !== 0 && a.p * b.p <= 0 && b.p !== a.p) {
      const s = a.p / (a.p - b.p);
      out.push({ t: a.t + s * (b.t - a.t), q: a.q + s * (b.q - a.q) });
    }
  }
  return out;
}

/** half period from the numerical path: the time from the first turning point to the second */
export function numericHalfPeriod(kind: PotentialKind, E: number, dt = 0.002, m = 1): number {
  const guess = potentials[kind].halfPeriod(E) * Math.sqrt(m);
  // the first turning point comes before one half period, the second one half period later
  const turns = turningInstants(hamiltonPath(kind, E, 2.2 * guess, dt, m));
  return turns.length >= 2 ? turns[1].t - turns[0].t : NaN;
}

/** largest |q_quadrature(t) − q_numeric(t)| over `count` evenly spaced times in one period */
export function maxDeviation(kind: PotentialKind, E: number, count = 48, dt = 0.002, m = 1): number {
  const [tLo, tHi] = turningTimes(kind, E, m);
  const period = 2 * (tHi - tLo);
  const path = hamiltonPath(kind, E, period, dt, m);
  let worst = 0;
  for (let j = 0; j < count; j++) {
    const i = Math.round(((path.length - 1) * j) / count);
    worst = Math.max(worst, Math.abs(quadratureQ(kind, E, path[i].t, m).q - path[i].q));
  }
  return worst;
}

/** the forward branch sampled densely near the turning points: points (q, t(q)) from q₋ to q₊ */
export function forwardBranch(kind: PotentialKind, E: number, n = 120, m = 1): { q: number; t: number }[] {
  const [lo, hi] = potentials[kind].turning(E);
  const half = (hi - lo) / 2;
  return Array.from({ length: n + 1 }, (_, i) => {
    const q = lo + half * (1 - Math.cos((Math.PI * i) / n));
    return { q, t: quadratureTime(kind, E, q, m) };
  });
}
