/**
 * Chapter 8 models: Legendre transform, building H, Hamilton's equations, phase-space flow,
 * Poisson brackets and time evolution of observables. Units: m = 1 unless a parameter says
 * otherwise; every phase point is (q, p).
 */
export interface PhasePoint {
  q: number;
  p: number;
}

/* ---------- 8.1 Legendre transform ---------- */

export type LegendreKind = 'quadratic' | 'quartic' | 'relativistic' | 'nonconvex';

interface Convex {
  /** the function being transformed, f(v) */
  f: (v: number) => number;
  /** its slope f'(v) */
  slope: (v: number) => number;
  /** velocity window drawn in the lab */
  vRange: [number, number];
  /** closed form of the transform, when it exists */
  g?: (p: number) => number;
}

export const legendreFamily: Record<LegendreKind, Convex> = {
  quadratic: { f: v => (v * v) / 2, slope: v => v, vRange: [-2.5, 2.5], g: p => (p * p) / 2 },
  quartic: {
    f: v => v ** 4 / 4,
    slope: v => v ** 3,
    vRange: [-1.8, 1.8],
    g: p => 0.75 * Math.abs(p) ** (4 / 3),
  },
  relativistic: {
    f: v => -Math.sqrt(Math.max(0, 1 - v * v)),
    slope: v => v / Math.sqrt(Math.max(1e-12, 1 - v * v)),
    vRange: [-0.97, 0.97],
    g: p => Math.sqrt(1 + p * p),
  },
  // p = v^3 - v is not monotonic: the transform is multivalued on |p| < 2/(3 sqrt 3)
  nonconvex: { f: v => v ** 4 / 4 - (v * v) / 2, slope: v => v ** 3 - v, vRange: [-1.7, 1.7] },
};

/** Every velocity in the window whose slope equals p (bisection on a fine grid). */
export function slopeRoots(kind: LegendreKind, p: number, samples = 600): number[] {
  const { slope, vRange } = legendreFamily[kind];
  const [a, b] = vRange;
  const roots: number[] = [];
  let v0 = a;
  let s0 = slope(a) - p;
  for (let i = 1; i <= samples; i++) {
    const v1 = a + ((b - a) * i) / samples;
    const s1 = slope(v1) - p;
    if (s0 === 0) roots.push(v0);
    else if (s0 * s1 < 0) {
      let lo = v0;
      let hi = v1;
      for (let k = 0; k < 60; k++) {
        const mid = (lo + hi) / 2;
        if ((slope(lo) - p) * (slope(mid) - p) <= 0) hi = mid;
        else lo = mid;
      }
      roots.push((lo + hi) / 2);
    }
    v0 = v1;
    s0 = s1;
  }
  return roots;
}

/** g(p) = p v - f(v) evaluated on every branch v(p). */
export function legendreBranches(kind: LegendreKind, p: number): { v: number; g: number }[] {
  const { f } = legendreFamily[kind];
  return slopeRoots(kind, p).map(v => ({ v, g: p * v - f(v) }));
}

/** sup over the window of p v - f(v): the Legendre–Fenchel transform. */
export function legendreSup(kind: LegendreKind, p: number, samples = 2000): { v: number; g: number } {
  const { f, vRange } = legendreFamily[kind];
  const [a, b] = vRange;
  let best = { v: a, g: p * a - f(a) };
  for (let i = 1; i <= samples; i++) {
    const v = a + ((b - a) * i) / samples;
    const g = p * v - f(v);
    if (g > best.g) best = { v, g };
  }
  return best;
}

/* ---------- 8.2 bead on a rotating hoop: H is conserved, E is not ---------- */

export interface HoopParams {
  /** angular speed of the hoop */
  Omega: number;
  /** g / R, with m = R = 1 */
  g: number;
}

/** H = p^2/2 - Omega^2 sin^2(q)/2 - g cos q, q measured from the bottom. */
export const hoopH = ({ Omega, g }: HoopParams, s: PhasePoint) =>
  (s.p * s.p) / 2 - 0.5 * Omega * Omega * Math.sin(s.q) ** 2 - g * Math.cos(s.q);

/** Lab-frame energy E = T + V = p^2/2 + Omega^2 sin^2(q)/2 - g cos q. */
export const hoopE = ({ Omega, g }: HoopParams, s: PhasePoint) =>
  (s.p * s.p) / 2 + 0.5 * Omega * Omega * Math.sin(s.q) ** 2 - g * Math.cos(s.q);

/** Off-bottom equilibrium cos q* = g / Omega^2, or null below the critical speed. */
export function hoopEquilibrium({ Omega, g }: HoopParams): number | null {
  const c = g / (Omega * Omega);
  return Omega > 0 && c < 1 ? Math.acos(c) : null;
}

/* ---------- generic separable systems and integrators (8.3, 8.4) ---------- */

export interface Separable {
  /** dH/dp */
  velocity: (p: number) => number;
  /** dH/dq */
  force: (q: number) => number;
  H: (s: PhasePoint) => number;
}

export type SystemKind = 'oscillator' | 'pendulum' | 'doublewell';

export const systems: Record<SystemKind, Separable> = {
  oscillator: { velocity: p => p, force: q => q, H: s => (s.p * s.p + s.q * s.q) / 2 },
  pendulum: { velocity: p => p, force: q => Math.sin(q), H: s => (s.p * s.p) / 2 - Math.cos(s.q) },
  doublewell: {
    velocity: p => p,
    force: q => q ** 3 - q,
    H: s => (s.p * s.p) / 2 + s.q ** 4 / 4 - (s.q * s.q) / 2,
  },
};

export type Method = 'euler' | 'symplectic' | 'leapfrog' | 'rk4';

export function step(sys: Separable, s: PhasePoint, dt: number, method: Method): PhasePoint {
  const { velocity, force } = sys;
  switch (method) {
    case 'euler':
      return { q: s.q + dt * velocity(s.p), p: s.p - dt * force(s.q) };
    case 'symplectic': {
      const p = s.p - dt * force(s.q);
      return { q: s.q + dt * velocity(p), p };
    }
    case 'leapfrog': {
      const half = s.p - 0.5 * dt * force(s.q);
      const q = s.q + dt * velocity(half);
      return { q, p: half - 0.5 * dt * force(q) };
    }
    case 'rk4': {
      const d = (x: PhasePoint) => ({ q: velocity(x.p), p: -force(x.q) });
      const k1 = d(s);
      const k2 = d({ q: s.q + (dt / 2) * k1.q, p: s.p + (dt / 2) * k1.p });
      const k3 = d({ q: s.q + (dt / 2) * k2.q, p: s.p + (dt / 2) * k2.p });
      const k4 = d({ q: s.q + dt * k3.q, p: s.p + dt * k3.p });
      return {
        q: s.q + (dt / 6) * (k1.q + 2 * k2.q + 2 * k3.q + k4.q),
        p: s.p + (dt / 6) * (k1.p + 2 * k2.p + 2 * k3.p + k4.p),
      };
    }
  }
}

export function trajectory(sys: Separable, s0: PhasePoint, dt: number, steps: number, method: Method): PhasePoint[] {
  const out = [s0];
  let s = s0;
  for (let i = 0; i < steps; i++) out.push((s = step(sys, s, dt, method)));
  return out;
}

/** Integrate a general first-order system x' = F(x, t) with RK4 (used for the hoop and 8.6). */
export function rk4Path(
  F: (s: PhasePoint, t: number) => PhasePoint,
  s0: PhasePoint,
  dt: number,
  steps: number,
): { t: number; s: PhasePoint }[] {
  const out = [{ t: 0, s: s0 }];
  let s = s0;
  for (let i = 0; i < steps; i++) {
    const t = i * dt;
    const k1 = F(s, t);
    const k2 = F({ q: s.q + (dt / 2) * k1.q, p: s.p + (dt / 2) * k1.p }, t + dt / 2);
    const k3 = F({ q: s.q + (dt / 2) * k2.q, p: s.p + (dt / 2) * k2.p }, t + dt / 2);
    const k4 = F({ q: s.q + dt * k3.q, p: s.p + dt * k3.p }, t + dt);
    s = {
      q: s.q + (dt / 6) * (k1.q + 2 * k2.q + 2 * k3.q + k4.q),
      p: s.p + (dt / 6) * (k1.p + 2 * k2.p + 2 * k3.p + k4.p),
    };
    out.push({ t: t + dt, s });
  }
  return out;
}

/** Hamilton's equations of the hoop bead as a first-order field. */
export const hoopField =
  ({ Omega, g }: HoopParams) =>
  (s: PhasePoint): PhasePoint => ({
    q: s.p,
    p: Omega * Omega * Math.sin(s.q) * Math.cos(s.q) - g * Math.sin(s.q),
  });

/* ---------- 8.4 phase-space blobs ---------- */

/** Signed area of a closed polygon (shoelace). */
export function polygonArea(points: PhasePoint[]): number {
  let a = 0;
  for (let i = 0; i < points.length; i++) {
    const u = points[i];
    const v = points[(i + 1) % points.length];
    a += u.q * v.p - v.q * u.p;
  }
  return a / 2;
}

export function circleBlob(center: PhasePoint, radius: number, n = 160): PhasePoint[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (2 * Math.PI * i) / n;
    return { q: center.q + radius * Math.cos(a), p: center.p + radius * Math.sin(a) };
  });
}

function carry(sys: Separable, s: PhasePoint, t: number, dt: number): PhasePoint {
  const n = Math.round(t / dt);
  const h = n ? t / n : 0;
  for (let i = 0; i < n; i++) s = step(sys, s, h, 'leapfrog');
  return s;
}

/**
 * A circular blob carried by the flow. Wherever two evolved neighbours drift apart, a new boundary
 * point is taken half way between them on the initial circle and carried from t = 0, so a long
 * filament keeps an honest outline and the polygon area stays a faithful measure.
 */
export function adaptiveBlob(sys: Separable, centre: PhasePoint, radius: number, t: number, dt = 0.01, cap = 2400) {
  const at = (u: number) => ({ q: centre.q + radius * Math.cos(2 * Math.PI * u), p: centre.p + radius * Math.sin(2 * Math.PI * u) });
  let params = Array.from({ length: 240 }, (_, i) => i / 240);
  let pts = params.map(u => carry(sys, at(u), t, dt));
  for (let round = 0; round < 8 && pts.length < cap; round++) {
    const nextParams: number[] = [];
    const nextPts: PhasePoint[] = [];
    let added = 0;
    for (let i = 0; i < pts.length; i++) {
      const j = (i + 1) % pts.length;
      nextParams.push(params[i]);
      nextPts.push(pts[i]);
      if (pts.length + added < cap && Math.hypot(pts[i].q - pts[j].q, pts[i].p - pts[j].p) > 0.06) {
        const u = j ? (params[i] + params[j]) / 2 : (params[i] + 1) / 2;
        nextParams.push(u);
        nextPts.push(carry(sys, at(u), t, dt));
        added++;
      }
    }
    params = nextParams;
    pts = nextPts;
    if (!added) break;
  }
  return pts;
}

/* ---------- 8.5 Poisson brackets as commutators of flows ---------- */

export type GeneratorKind = 'drift' | 'kick' | 'shiftq' | 'shiftp' | 'squeeze' | 'rotate';

interface Generator {
  /** G(q, p) */
  G: (s: PhasePoint) => number;
  /** gradient (G_q, G_p) */
  grad: (s: PhasePoint) => [number, number];
  /** exact flow for parameter s: dq/ds = G_p, dp/ds = -G_q */
  flow: (x: PhasePoint, s: number) => PhasePoint;
  tex: string;
}

export const generators: Record<GeneratorKind, Generator> = {
  drift: { G: s => (s.p * s.p) / 2, grad: s => [0, s.p], flow: (x, s) => ({ q: x.q + s * x.p, p: x.p }), tex: 'p^2/2' },
  kick: { G: s => (s.q * s.q) / 2, grad: s => [s.q, 0], flow: (x, s) => ({ q: x.q, p: x.p - s * x.q }), tex: 'q^2/2' },
  shiftq: { G: s => s.p, grad: () => [0, 1], flow: (x, s) => ({ q: x.q + s, p: x.p }), tex: 'p' },
  shiftp: { G: s => s.q, grad: () => [1, 0], flow: (x, s) => ({ q: x.q, p: x.p - s }), tex: 'q' },
  squeeze: {
    G: s => s.q * s.p,
    grad: s => [s.p, s.q],
    flow: (x, s) => ({ q: x.q * Math.exp(s), p: x.p * Math.exp(-s) }),
    tex: 'qp',
  },
  rotate: {
    G: s => (s.q * s.q + s.p * s.p) / 2,
    grad: s => [s.q, s.p],
    flow: (x, s) => ({ q: x.q * Math.cos(s) + x.p * Math.sin(s), p: -x.q * Math.sin(s) + x.p * Math.cos(s) }),
    tex: '(q^2+p^2)/2',
  },
};

/** {f, g} = f_q g_p - f_p g_q */
export function poisson(a: GeneratorKind, b: GeneratorKind, s: PhasePoint): number {
  const [aq, ap] = generators[a].grad(s);
  const [bq, bp] = generators[b].grad(s);
  return aq * bp - ap * bq;
}

/** Hamiltonian vector field (C_p, -C_q) of C = {b, a}, by central differences. */
export function bracketField(a: GeneratorKind, b: GeneratorKind, s: PhasePoint, h = 1e-5): PhasePoint {
  const C = (x: PhasePoint) => poisson(b, a, x);
  const Cq = (C({ q: s.q + h, p: s.p }) - C({ q: s.q - h, p: s.p })) / (2 * h);
  const Cp = (C({ q: s.q, p: s.p + h }) - C({ q: s.q, p: s.p - h })) / (2 * h);
  return { q: Cp, p: -Cq };
}

/** Flow A by eps, then B by eps, then A by -eps, then B by -eps. Returns the four corners. */
export function flowLoop(a: GeneratorKind, b: GeneratorKind, start: PhasePoint, eps: number): PhasePoint[] {
  const A = generators[a].flow;
  const B = generators[b].flow;
  const p1 = A(start, eps);
  const p2 = B(p1, eps);
  const p3 = A(p2, -eps);
  const p4 = B(p3, -eps);
  return [start, p1, p2, p3, p4];
}

/* ---------- 8.6 observables along the oscillator flow ---------- */

export type ObservableKind = 'energy' | 'position' | 'virial' | 'initial' | 'galilean';

export interface Observable {
  f: (s: PhasePoint, t: number, w: number) => number;
  /** {f, H} for H = (p^2 + w^2 q^2)/2 */
  bracket: (s: PhasePoint, t: number, w: number) => number;
  /** explicit partial derivative in time */
  partial: (s: PhasePoint, t: number, w: number) => number;
}

const sinc = (x: number) => (Math.abs(x) < 1e-8 ? 1 - (x * x) / 6 : Math.sin(x) / x);

export const observables: Record<ObservableKind, Observable> = {
  energy: {
    f: (s, _t, w) => (s.p * s.p + w * w * s.q * s.q) / 2,
    bracket: () => 0,
    partial: () => 0,
  },
  position: { f: s => s.q, bracket: s => s.p, partial: () => 0 },
  virial: { f: s => s.q * s.p, bracket: (s, _t, w) => s.p * s.p - w * w * s.q * s.q, partial: () => 0 },
  // q cos wt - (p/w) sin wt: the initial position, an explicitly time-dependent constant
  initial: {
    f: (s, t, w) => s.q * Math.cos(w * t) - s.p * t * sinc(w * t),
    bracket: (s, t, w) => s.p * Math.cos(w * t) + w * w * s.q * t * sinc(w * t),
    partial: (s, t, w) => -w * s.q * Math.sin(w * t) - s.p * Math.cos(w * t),
  },
  // K = q - p t, the Galilean boost charge, conserved only for the free particle
  galilean: {
    f: (s, t) => s.q - s.p * t,
    bracket: (s, t, w) => s.p + t * w * w * s.q,
    partial: s => -s.p,
  },
};

/** Exact oscillator solution with frequency w (w = 0 is the free particle). */
export function oscillator(s0: PhasePoint, t: number, w: number): PhasePoint {
  const c = Math.cos(w * t);
  return { q: s0.q * c + s0.p * t * sinc(w * t), p: s0.p * c - w * s0.q * Math.sin(w * t) };
}
