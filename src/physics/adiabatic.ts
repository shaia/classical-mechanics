/**
 * Lesson 10.7 model: adiabatic invariants. A parameter λ(t) of a one-degree-of-freedom system is
 * ramped from λᵢ to λ_f over a time τ, and the action J = (1/2π)∮p dq is compared before and after.
 *
 * Two systems, both with m = 1:
 *  - oscillator: H = p²/2 + ω(t)²q²/2, the parameter is ω; J = E/ω.
 *  - box: a particle between a fixed wall at q = 0 and a moving wall at q = L(t), elastic bounces;
 *    the parameter is L; J = |p|L/π and E = π²J²/2L².
 *
 * The ramp shape s(u) on u = t/τ ∈ [0, 1] is either smooth, s = (1 − cos πu)/2 (zero slope at both
 * ends, as in `ramp` of mechanics.ts), or linear, s = u (a kink at both ends). The oscillator is
 * integrated with classical RK4 using the step of `ramp` (h = τ/⌈τ/0.02⌉), so the lab reproduces the
 * opening model 10.7-1 exactly. The box is integrated event by event: free flight between bounces,
 * the bounce time on the moving wall found by bisection, and the reflection p → 2L̇ − p.
 */

export type RampKind = 'smooth' | 'linear';
export type AdiabaticSystem = 'oscillator' | 'box';

/** step used during the ramp, the same rule as `ramp` in mechanics.ts */
export const RK4_STEP = 0.02;

/** ramp shape on u = t/τ, clamped to [0, 1]: 0 before the ramp, 1 after it */
export function rampShape(kind: RampKind, u: number): number {
  const c = Math.min(1, Math.max(0, u));
  return kind === 'smooth' ? (1 - Math.cos(Math.PI * c)) / 2 : c;
}

/** derivative ds/du of the ramp shape (zero outside the ramp) */
export function rampSlope(kind: RampKind, u: number): number {
  if (u <= 0 || u >= 1) return 0;
  return kind === 'smooth' ? (Math.PI / 2) * Math.sin(Math.PI * u) : 1;
}

/** the parameter at time t: from + (to − from)·s(t/τ); τ ≤ 0 means an instantaneous jump at t = 0 */
export function rampValue(kind: RampKind, from: number, to: number, tau: number, t: number): number {
  if (tau <= 0) return t > 0 ? to : from;
  return from + (to - from) * rampShape(kind, t / tau);
}

/** dλ/dt of the ramp at time t */
export function rampRate(kind: RampKind, from: number, to: number, tau: number, t: number): number {
  if (tau <= 0) return 0;
  return ((to - from) / tau) * rampSlope(kind, t / tau);
}

export interface Sample {
  t: number;
  q: number;
  p: number;
  /** the parameter: ω for the oscillator, L for the box */
  lam: number;
  E: number;
  /** the instantaneous action: E/ω for the oscillator, |p|L/π for the box */
  J: number;
}

export interface Run {
  samples: Sample[];
  Ji: number;
  Jf: number;
  Ei: number;
  Ef: number;
  /** the final energy if J is conserved exactly */
  EfAdiabatic: number;
  /** the time at which the ramp ends */
  tau: number;
}

export interface RunParams {
  system: AdiabaticSystem;
  ramp: RampKind;
  /** initial and final parameter: ωᵢ, ω_f for the oscillator, Lᵢ, L_f for the box */
  from: number;
  to: number;
  tau: number;
  /** initial angle variable φ ∈ [0, 2π) */
  phi: number;
  /** initial action, 1 by default */
  J0?: number;
  /** time simulated after the ramp ends, in final periods (default 2) */
  tailPeriods?: number;
  /** keep at most this many samples (default 1500); the final state is always kept */
  maxSamples?: number;
}

/* ---------- oscillator ---------- */

export const oscEnergy = (q: number, p: number, w: number) => (p * p + w * w * q * q) / 2;

/** state of the oscillator with frequency ω, action J and angle φ: q = √(2J/ω) sin φ, p = √(2Jω) cos φ */
export function oscFromAction(w: number, J: number, phi: number) {
  return { q: Math.sqrt((2 * J) / w) * Math.sin(phi), p: Math.sqrt(2 * J * w) * Math.cos(phi) };
}

/** one classical RK4 step of q̈ = −ω(t)²q */
export function rk4Step(omega: (t: number) => number, t: number, q: number, p: number, h: number): [number, number] {
  const f = (s: number, x: number, y: number): [number, number] => [y, -(omega(s) ** 2) * x];
  const [a1, b1] = f(t, q, p);
  const [a2, b2] = f(t + h / 2, q + (h * a1) / 2, p + (h * b1) / 2);
  const [a3, b3] = f(t + h / 2, q + (h * a2) / 2, p + (h * b2) / 2);
  const [a4, b4] = f(t + h, q + h * a3, p + h * b3);
  return [q + (h * (a1 + 2 * a2 + 2 * a3 + a4)) / 6, p + (h * (b1 + 2 * b2 + 2 * b3 + b4)) / 6];
}

/** integrate q̈ = −ω(t)²q from t0 to t1 in n equal RK4 steps; returns the final (q, p) */
export function evolveOscillator(omega: (t: number) => number, q: number, p: number, t0: number, t1: number, n: number) {
  const h = (t1 - t0) / n;
  let t = t0;
  for (let i = 0; i < n; i++) {
    [q, p] = rk4Step(omega, t, q, p, h);
    t += h;
  }
  return { q, p };
}

function oscillatorRun(o: RunParams): Run {
  const J0 = o.J0 ?? 1;
  const tau = Math.max(0, o.tau);
  const omega = (t: number) => rampValue(o.ramp, o.from, o.to, tau, t);
  let { q, p } = oscFromAction(o.from, J0, o.phi);
  const Ei = oscEnergy(q, p, o.from);
  const samples: Sample[] = [];
  const push = (t: number) => {
    const w = omega(t);
    const E = oscEnergy(q, p, w);
    samples.push({ t, q, p, lam: w, E, J: E / w });
  };
  push(0);
  // the ramp, with the step rule of mechanics.ts ramp()
  let t = 0;
  if (tau > 0) {
    const n = Math.ceil(tau / RK4_STEP);
    const h = tau / n;
    for (let i = 0; i < n; i++) {
      [q, p] = rk4Step(omega, t, q, p, h);
      t = ((i + 1) * tau) / n;
      push(t);
    }
  }
  const at = samples.length - 1;
  // evaluated with ω_f, so that a sudden jump (τ = 0) keeps q and p and changes only ω
  const Ef = oscEnergy(q, p, o.to);
  const Jf = Ef / o.to;
  // a tail at constant ω_f, to draw the final ellipse being traced
  const tail = ((o.tailPeriods ?? 2) * 2 * Math.PI) / o.to;
  const m = Math.max(1, Math.ceil(tail / RK4_STEP));
  const h = tail / m;
  for (let i = 0; i < m; i++) {
    [q, p] = rk4Step(() => o.to, t, q, p, h);
    t += h;
    push(t);
  }
  return { samples: thin(samples, o.maxSamples ?? 1500, at), Ji: J0, Jf, Ei, Ef, EfAdiabatic: Ei * (o.to / o.from), tau };
}

/* ---------- box with a moving wall ---------- */

export const boxEnergy = (p: number) => (p * p) / 2;
/** action of a particle of momentum p in a box of length L: the rectangle 2L·2|p| over 2π */
export const boxAction = (p: number, L: number) => (Math.abs(p) * L) / Math.PI;

/**
 * state of the box with length L, action J and angle φ: the speed is v = πJ/L, and the angle runs
 * uniformly once around the rectangle, from q = 0 moving right (φ = 0) to q = L (φ = π) and back
 */
export function boxFromAction(L: number, J: number, phi: number) {
  const v = (Math.PI * J) / L;
  const a = phi - 2 * Math.PI * Math.floor(phi / (2 * Math.PI));
  return a <= Math.PI ? { q: (L * a) / Math.PI, p: v } : { q: (L * (2 * Math.PI - a)) / Math.PI, p: -v };
}

/** time step of the event-driven box integration (only used to bracket bounces) */
const BOX_STEP = 0.005;

/**
 * advance the box particle from t to t1 with the wall at L(t), handling every bounce exactly;
 * calls `bounce` at each bounce
 */
export function evolveBox(
  wall: (t: number) => number,
  wallRate: (t: number) => number,
  q: number,
  p: number,
  t: number,
  t1: number,
  bounce?: (t: number, q: number, p: number) => void,
) {
  let guard = 0;
  while (t < t1 - 1e-14 && guard++ < 1e7) {
    const s = Math.min(t1, t + BOX_STEP);
    const qs = q + p * (s - t);
    // right wall first: the particle reaches the moving wall before s
    if (qs >= wall(s)) {
      let a = t,
        b = s;
      for (let k = 0; k < 60; k++) {
        const c = (a + b) / 2;
        if (q + p * (c - t) >= wall(c)) b = c;
        else a = c;
      }
      const tc = b;
      q = wall(tc);
      p = 2 * wallRate(tc) - p;
      t = tc;
      bounce?.(t, q, p);
      continue;
    }
    if (qs <= 0 && p < 0) {
      const tc = t - q / p;
      q = 0;
      p = -p;
      t = tc;
      bounce?.(t, q, p);
      continue;
    }
    q = qs;
    t = s;
  }
  return { q, p, t };
}

function boxRun(o: RunParams): Run {
  const J0 = o.J0 ?? 1;
  const tau = Math.max(0, o.tau);
  const wall = (t: number) => rampValue(o.ramp, o.from, o.to, tau, t);
  const rate = (t: number) => rampRate(o.ramp, o.from, o.to, tau, t);
  let { q, p } = boxFromAction(o.from, J0, o.phi);
  // a state the wall has overtaken at t = 0⁺ (sudden compression) is pushed by it at once
  const Ei = boxEnergy(p);
  const samples: Sample[] = [];
  const push = (t: number) => {
    const L = wall(t);
    samples.push({ t, q, p, lam: L, E: boxEnergy(p), J: boxAction(p, L) });
  };
  push(0);
  let t = 0;
  const record = (tb: number, qb: number, pb: number) => {
    // keep the corners of the phase-plane rectangle: just before and just after each bounce
    const L = wall(tb);
    const prev = samples[samples.length - 1].p;
    samples.push({ t: tb, q: qb, p: prev, lam: L, E: boxEnergy(prev), J: boxAction(prev, L) });
    samples.push({ t: tb, q: qb, p: pb, lam: L, E: boxEnergy(pb), J: boxAction(pb, L) });
  };
  if (tau > 0) {
    const n = Math.ceil(tau / RK4_STEP);
    for (let i = 0; i < n; i++) {
      const t1 = ((i + 1) * tau) / n;
      ({ q, p, t } = evolveBox(wall, rate, q, p, t, t1, record));
      push(t);
    }
  } else if (q > o.to) {
    // a sudden compression past the particle: the wall sweeps it to the new end, the speed stays
    q = o.to;
  }
  const at = samples.length - 1;
  const Ef = boxEnergy(p);
  const Jf = boxAction(p, o.to);
  const tail = (o.tailPeriods ?? 2) * ((2 * o.to) / Math.max(1e-9, Math.abs(p)));
  const m = Math.max(1, Math.ceil(tail / RK4_STEP));
  const end = t + tail;
  for (let i = 0; i < m; i++) {
    ({ q, p, t } = evolveBox(() => o.to, () => 0, q, p, t, t + (end - t) / (m - i), record));
    push(t);
  }
  return {
    samples: thin(samples, o.maxSamples ?? 1500, at),
    Ji: J0,
    Jf,
    Ei,
    Ef,
    EfAdiabatic: Ei * (o.from / o.to) ** 2,
    tau,
  };
}

/** keep at most n samples, always keeping the first, the last and the end of the ramp */
function thin(s: Sample[], n: number, keep: number): Sample[] {
  if (s.length <= n) return s;
  const stride = Math.ceil(s.length / n);
  return s.filter((_, i) => i % stride === 0 || i === keep || i === s.length - 1);
}

/** run one ramp of the chosen system */
export function adiabaticRun(o: RunParams): Run {
  return o.system === 'box' ? boxRun(o) : oscillatorRun(o);
}

/** J_f/Jᵢ only, without keeping samples */
export function actionRatio(o: RunParams): number {
  const r = adiabaticRun({ ...o, tailPeriods: 0.01, maxSamples: 2 });
  return r.Jf / r.Ji;
}

/** J_f/Jᵢ over n equally spaced initial angles: its smallest, largest and mean value */
export function phaseSpread(o: Omit<RunParams, 'phi'>, n = 36) {
  const ratios = Array.from({ length: n }, (_, i) => actionRatio({ ...o, phi: (2 * Math.PI * i) / n }));
  return {
    min: Math.min(...ratios),
    max: Math.max(...ratios),
    mean: ratios.reduce((a, b) => a + b, 0) / n,
  };
}

/* ---------- closed forms ---------- */

/** sudden jump of the oscillator frequency ωᵢ → ω_f at angle φ: q and p are kept, so
 *  J_f/Jᵢ = (ωᵢ/ω_f)cos²φ + (ω_f/ωᵢ)sin²φ */
export function suddenRatio(wi: number, wf: number, phi: number): number {
  return (wi / wf) * Math.cos(phi) ** 2 + (wf / wi) * Math.sin(phi) ** 2;
}

/** the average of suddenRatio over φ: (ωᵢ/ω_f + ω_f/ωᵢ)/2 ≥ 1 */
export function suddenAverage(wi: number, wf: number): number {
  return (wi / wf + wf / wi) / 2;
}

/** the adiabatic prediction for the final energy */
export function adiabaticEnergy(system: AdiabaticSystem, Ei: number, from: number, to: number): number {
  return system === 'box' ? Ei * (from / to) ** 2 : Ei * (to / from);
}

/**
 * the slowness parameter ε = max over the ramp of |λ̇/λ|/ω: the relative change of the parameter
 * while the angle advances by one radian. ω is ω itself for the oscillator and π²J/L² (the bounce
 * angular frequency at the adiabatic J) for the box. Infinite for a sudden jump.
 */
export function adiabaticity(o: Omit<RunParams, 'phi'>, samples = 400): number {
  if (o.tau <= 0) return Infinity;
  const J0 = o.J0 ?? 1;
  let worst = 0;
  for (let i = 0; i <= samples; i++) {
    const t = (o.tau * i) / samples;
    const lam = rampValue(o.ramp, o.from, o.to, o.tau, t);
    const rate = Math.abs(rampRate(o.ramp, o.from, o.to, o.tau, Math.min(t, o.tau * (1 - 1e-9))));
    const w = o.system === 'box' ? (Math.PI * Math.PI * J0) / (lam * lam) : lam;
    worst = Math.max(worst, rate / lam / w);
  }
  return worst;
}

/**
 * first-order estimate of the largest |ln(J_f/Jᵢ)| over initial angles for the oscillator, from
 * dJ/dt = −J(ω̇/ω)cos2θ integrated by parts. A kink (jump in ω̇) at an end contributes ω̇/(2ω²);
 * a jump in ω̈ (the smooth ramp) contributes ω̈/(4ω³). The two ends add with the relative phase
 * 2Φ, Φ = ∫ω dt: the estimate is √(A² + B² ∓ 2AB cos 2Φ) with A from the start and B from the end
 * (minus for the kinks of the linear ramp, plus for the smooth ramp, where ω̈ has opposite signs at the two ends).
 */
export function oscillatorEstimate(ramp: RampKind, wi: number, wf: number, tau: number) {
  const d = wf - wi;
  // ∫₀^τ ω dt: the smooth ramp and the linear ramp both average to (ωᵢ+ω_f)/2
  const Phi = (tau * (wi + wf)) / 2;
  let A: number, B: number;
  if (ramp === 'linear') {
    A = d / tau / (2 * wi * wi);
    B = d / tau / (2 * wf * wf);
  } else {
    const acc = (d * Math.PI * Math.PI) / (2 * tau * tau);
    A = acc / (4 * wi ** 3);
    B = acc / (4 * wf ** 3);
  }
  const sign = ramp === 'linear' ? -1 : 1;
  return { A, B, Phi, bound: Math.sqrt(Math.max(0, A * A + B * B + sign * 2 * A * B * Math.cos(2 * Phi))) };
}
