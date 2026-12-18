/**
 * Chapter 9 models: canonical transformations. Scaling, the symplectic condition, generating
 * functions, infinitesimal generators, Liouville's theorem and solving by a change of variables.
 * Units: m = 1 unless a parameter says otherwise; phase points are (q, p) as in hamiltonian.ts.
 */
import { generators, polygonArea, systems, type GeneratorKind, type PhasePoint, type SystemKind } from './hamiltonian';

export type Matrix = number[][];
export type Map2 = (s: PhasePoint) => PhasePoint;

/* ---------- linear algebra ---------- */

export function transpose(m: Matrix): Matrix {
  return m[0].map((_, j) => m.map(row => row[j]));
}

export function multiply(a: Matrix, b: Matrix): Matrix {
  return a.map(row => b[0].map((_, j) => row.reduce((sum, x, k) => sum + x * b[k][j], 0)));
}

export function det(m: Matrix): number {
  const n = m.length;
  if (n === 1) return m[0][0];
  if (n === 2) return m[0][0] * m[1][1] - m[0][1] * m[1][0];
  let sum = 0;
  for (let j = 0; j < n; j++) {
    const minor = m.slice(1).map(row => row.filter((_, k) => k !== j));
    sum += (j % 2 ? -1 : 1) * m[0][j] * det(minor);
  }
  return sum;
}

/** J for coordinates ordered (q1..qn, p1..pn): J = [[0, I], [−I, 0]] */
export function symplecticJ(n: number): Matrix {
  return Array.from({ length: 2 * n }, (_, i) =>
    Array.from({ length: 2 * n }, (_, j) => (j === i + n ? 1 : i === j + n ? -1 : 0)),
  );
}

/** largest entry of |MᵀJM − J|; zero exactly when the linear map M is symplectic */
export function symplecticDefect(m: Matrix): number {
  const J = symplecticJ(m.length / 2);
  const lhs = multiply(multiply(transpose(m), J), m);
  return Math.max(...lhs.flatMap((row, i) => row.map((x, j) => Math.abs(x - J[i][j]))));
}

/** Jacobian ∂(Q,P)/∂(q,p) of a one-degree map, by central differences */
export function jacobian(map: Map2, s: PhasePoint, h = 1e-5): Matrix {
  const a = map({ q: s.q + h, p: s.p });
  const b = map({ q: s.q - h, p: s.p });
  const c = map({ q: s.q, p: s.p + h });
  const d = map({ q: s.q, p: s.p - h });
  return [
    [(a.q - b.q) / (2 * h), (c.q - d.q) / (2 * h)],
    [(a.p - b.p) / (2 * h), (c.p - d.p) / (2 * h)],
  ];
}

/** {Q, P} in the old variables; for one degree of freedom this is the Jacobian determinant */
export const bracketQP = (map: Map2, s: PhasePoint, h = 1e-5) => det(jacobian(map, s, h));

/* ---------- 9.1 scaling ---------- */

export interface Oscillator {
  m: number;
  w: number;
}

export const oscH = ({ m, w }: Oscillator, s: PhasePoint) => (s.p * s.p) / (2 * m) + (m * w * w * s.q * s.q) / 2;

/** exact oscillator motion from s0 */
export function oscMotion({ m, w }: Oscillator, s0: PhasePoint, t: number): PhasePoint {
  const c = Math.cos(w * t);
  const n = Math.sin(w * t);
  return { q: s0.q * c + (s0.p / (m * w)) * n, p: s0.p * c - m * w * s0.q * n };
}

/**
 * Q = a q, P = b p applied to the oscillator. Returns the bracket {Q,P} = ab, the true rate Q̇
 * and the rate ∂K/∂P that Hamilton's equations would predict from K(Q,P) = H(Q/a, P/b).
 * The two agree only when ab = 1.
 */
export function scalingCheck(o: Oscillator, a: number, b: number, s: PhasePoint) {
  const qdot = s.p / o.m;
  const P = b * s.p;
  return { bracket: a * b, Qdot: a * qdot, KP: P / (o.m * b * b), area: a * b };
}

/** the scaling a = √(mω) that turns the energy ellipse into a circle of radius √(2E/ω) */
export const circleScale = ({ m, w }: Oscillator) => Math.sqrt(m * w);

/* ---------- 9.2 linear maps and the symplectic condition ---------- */

export type LinearKind = 'shear' | 'rotation' | 'squeeze' | 'lesson' | 'stretch';

/** 2×2 matrices acting on (q, p); parameter x in each */
export const linearMaps: Record<LinearKind, { M: (x: number) => Matrix; tex: string }> = {
  shear: { M: x => [[1, x], [0, 1]], tex: 'Q=q+xp,\\ P=p' },
  rotation: { M: x => [[Math.cos(x), Math.sin(x)], [-Math.sin(x), Math.cos(x)]], tex: 'Q=q\\cos x+p\\sin x,\\ P=-q\\sin x+p\\cos x' },
  squeeze: { M: x => [[x, 0], [0, 1 / x]], tex: 'Q=xq,\\ P=p/x' },
  lesson: { M: x => [[2, 1], [x, 3]], tex: 'Q=2q+p,\\ P=xq+3p' },
  stretch: { M: x => [[x, 0], [0, x]], tex: 'Q=xq,\\ P=xp' },
};

export const applyLinear = (M: Matrix, s: PhasePoint): PhasePoint => ({
  q: M[0][0] * s.q + M[0][1] * s.p,
  p: M[1][0] * s.q + M[1][1] * s.p,
});

/**
 * Two degrees of freedom, coordinates (q1, q2, p1, p2). 'pairs' scales the pairs (q1,p1) by
 * (k, 1/k) and (q2,p2) by (1/k, k): symplectic. 'swap' scales (q1,p1) by (k, k) and (q2,p2) by
 * (1/k, 1/k): the 4-volume is kept but each pair's area is not, so it is not symplectic.
 */
export function twoPairMap(kind: 'pairs' | 'swap', k: number): Matrix {
  const d = kind === 'pairs' ? [k, 1 / k, 1 / k, k] : [k, 1 / k, k, 1 / k];
  return d.map((x, i) => d.map((_, j) => (i === j ? x : 0)));
}

/* ---------- 9.3 generating functions ---------- */

export type GeneratingKind = 'identity' | 'scale' | 'swap' | 'shear' | 'point' | 'actionangle';

interface Generating {
  /** type of generating function and its formula */
  type: 1 | 2;
  tex: string;
  /** the transformation (q, p) → (Q, P) it produces, with parameter x */
  map: (s: PhasePoint, x: number) => PhasePoint;
  /** the generating function itself, in its own variables (q, Q) for type 1, (q, P) for type 2 */
  F: (q: number, y: number, x: number) => number;
}

export const generating: Record<GeneratingKind, Generating> = {
  identity: { type: 2, tex: 'F_2=qP', map: s => ({ ...s }), F: (q, P) => q * P },
  scale: { type: 2, tex: 'F_2=xqP', map: (s, x) => ({ q: x * s.q, p: s.p / x }), F: (q, P, x) => x * q * P },
  swap: { type: 1, tex: 'F_1=qQ', map: s => ({ q: s.p, p: -s.q }), F: (q, Q) => q * Q },
  shear: { type: 2, tex: 'F_2=qP+xP^2/2', map: (s, x) => ({ q: s.q + x * s.p, p: s.p }), F: (q, P, x) => q * P + (x * P * P) / 2 },
  point: {
    type: 2,
    tex: 'F_2=(q+xq^3)P',
    map: (s, x) => ({ q: s.q + x * s.q ** 3, p: s.p / (1 + 3 * x * s.q * s.q) }),
    F: (q, P, x) => (q + x * q ** 3) * P,
  },
  actionangle: {
    type: 1,
    tex: 'F_1=\\tfrac12 q^2\\cot Q',
    map: s => ({ q: Math.atan2(s.q, s.p), p: (s.q * s.q + s.p * s.p) / 2 }),
    F: (q, Q) => (q * q) / (2 * Math.tan(Q)),
  },
};

/**
 * Checks the generating relations numerically at s: for type 1, p = ∂F₁/∂q and P = −∂F₁/∂Q;
 * for type 2, p = ∂F₂/∂q and Q = ∂F₂/∂P. Returns the two residuals.
 */
export function generatingResidual(kind: GeneratingKind, s: PhasePoint, x: number, h = 1e-6): [number, number] {
  const g = generating[kind];
  const T = g.map(s, x);
  if (g.type === 1) {
    const Fq = (g.F(s.q + h, T.q, x) - g.F(s.q - h, T.q, x)) / (2 * h);
    const FQ = (g.F(s.q, T.q + h, x) - g.F(s.q, T.q - h, x)) / (2 * h);
    return [Fq - s.p, -FQ - T.p];
  }
  const Fq = (g.F(s.q + h, T.p, x) - g.F(s.q - h, T.p, x)) / (2 * h);
  const FP = (g.F(s.q, T.p + h, x) - g.F(s.q, T.p - h, x)) / (2 * h);
  return [Fq - s.p, FP - T.q];
}

/* ---------- 9.4 infinitesimal generators ---------- */

/** Hamiltonian field of G: (∂G/∂p, −∂G/∂q) */
export function generatorField(kind: GeneratorKind, s: PhasePoint): PhasePoint {
  const [gq, gp] = generators[kind].grad(s);
  return { q: gp, p: -gq };
}

/**
 * Lie series of the flow of a quadratic (or linear) generator, cut after `order` terms:
 * z + εX + ε²/2 (DX)X + …  For these generators DX is constant, so each term is DX times the
 * previous one. order = Infinity returns the exact flow.
 */
export function lieMap(kind: GeneratorKind, s: PhasePoint, eps: number, order: number): PhasePoint {
  if (!Number.isFinite(order)) return generators[kind].flow(s, eps);
  const X0 = generatorField(kind, s);
  const D = jacobian(z => generatorField(kind, z), s, 1e-3);
  let term = X0;
  let out = { ...s };
  let coeff = 1;
  for (let k = 1; k <= order; k++) {
    coeff *= eps / k;
    out = { q: out.q + coeff * term.q, p: out.p + coeff * term.p };
    term = applyLinear(D, term);
  }
  return out;
}

/** Jacobian determinant of the cut Lie series; 1 + O(ε^{order+1}) */
export const lieDet = (kind: GeneratorKind, s: PhasePoint, eps: number, order: number) =>
  bracketQP(z => lieMap(kind, z, eps, order), s, 1e-4);

/* ---------- 9.5 Liouville's theorem ---------- */

export type Field = (s: PhasePoint) => PhasePoint;

/** Hamiltonian field of a separable system with an optional friction term −γp in ṗ */
export const systemField =
  (kind: SystemKind, gamma = 0): Field =>
  s => ({ q: systems[kind].velocity(s.p), p: -systems[kind].force(s.q) - gamma * s.p });

/** divergence ∂q̇/∂q + ∂ṗ/∂p of a field, by central differences */
export function divergence(field: Field, s: PhasePoint, h = 1e-5): number {
  const a = field({ q: s.q + h, p: s.p }).q - field({ q: s.q - h, p: s.p }).q;
  const b = field({ q: s.q, p: s.p + h }).p - field({ q: s.q, p: s.p - h }).p;
  return (a + b) / (2 * h);
}

function rk4(field: Field, s: PhasePoint, h: number): PhasePoint {
  const k1 = field(s);
  const k2 = field({ q: s.q + (h / 2) * k1.q, p: s.p + (h / 2) * k1.p });
  const k3 = field({ q: s.q + (h / 2) * k2.q, p: s.p + (h / 2) * k2.p });
  const k4 = field({ q: s.q + h * k3.q, p: s.p + h * k3.p });
  return { q: s.q + (h / 6) * (k1.q + 2 * k2.q + 2 * k3.q + k4.q), p: s.p + (h / 6) * (k1.p + 2 * k2.p + 2 * k3.p + k4.p) };
}

export function carryField(field: Field, s: PhasePoint, t: number, dt = 0.02): PhasePoint {
  const n = Math.round(t / dt);
  const h = n ? t / n : 0;
  for (let i = 0; i < n; i++) s = rk4(field, s, h);
  return s;
}

/**
 * The boundary of a circular blob carried by any planar field, refined where neighbours drift
 * apart (same idea as adaptiveBlob in hamiltonian.ts, for fields with friction too).
 */
export function fieldBlob(field: Field, centre: PhasePoint, radius: number, t: number, dt = 0.02, cap = 1600): PhasePoint[] {
  const at = (u: number) => ({ q: centre.q + radius * Math.cos(2 * Math.PI * u), p: centre.p + radius * Math.sin(2 * Math.PI * u) });
  let params = Array.from({ length: 200 }, (_, i) => i / 200);
  let pts = params.map(u => carryField(field, at(u), t, dt));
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
        nextPts.push(carryField(field, at(u), t, dt));
        added++;
      }
    }
    params = nextParams;
    pts = nextPts;
    if (!added) break;
  }
  return pts;
}

/** area of the carried blob divided by its initial area πr² */
export const areaRatio = (blob: PhasePoint[], radius: number) => Math.abs(polygonArea(blob)) / (Math.PI * radius * radius);

/* ---------- 9.6 solving by a canonical change of variables ---------- */

/** oscillator with a constant force F: H = p²/2m + mω²q²/2 − Fq; equilibrium q₀ = F/(mω²) */
export interface Forced extends Oscillator {
  F: number;
}

export const forcedH = (o: Forced, s: PhasePoint) => oscH(o, s) - o.F * s.q;
export const equilibrium = ({ m, w, F }: Forced) => F / (m * w * w);

/**
 * Shift to equilibrium, then action-angle: q − q₀ = √(2P/mω) sin Q, p = √(2Pmω) cos Q.
 * Then K = ωP − F²/(2mω²), so P is constant and Q = Q₀ + ωt.
 */
export function toActionAngle(o: Forced, s: PhasePoint): PhasePoint {
  const x = s.q - equilibrium(o);
  const { m, w } = o;
  return { q: Math.atan2(m * w * x, s.p), p: (s.p * s.p / (2 * m) + (m * w * w * x * x) / 2) / w };
}

export function fromActionAngle(o: Forced, a: PhasePoint): PhasePoint {
  const { m, w } = o;
  return { q: equilibrium(o) + Math.sqrt((2 * a.p) / (m * w)) * Math.sin(a.q), p: Math.sqrt(2 * a.p * m * w) * Math.cos(a.q) };
}

/** K(Q, P) = ωP − F²/(2mω²) */
export const actionK = (o: Forced, a: PhasePoint) => o.w * a.p - (o.F * o.F) / (2 * o.m * o.w * o.w);
