/**
 * Pure physics model for damped Mathieu parametric resonance:
 *   q'' + 2 * gamma * q' + omega0^2 * (1 + h * cos(Omega * t)) * q = 0
 *
 * Provides exact Floquet monodromy matrix analysis via RK4 over one drive period
 * T = 2*pi/Omega, perturbative primary-tongue boundaries, and trajectory simulation.
 */

export interface MathieuParams {
  /** Natural angular frequency omega0 [rad/s] */
  omega0: number;
  /** Modulation angular frequency Omega [rad/s] */
  Omega: number;
  /** Modulation depth h >= 0 */
  h: number;
  /** Damping rate gamma >= 0 in q'' + 2*gamma*q' + ... = 0 */
  gamma: number;
}

export interface FloquetResult {
  /** Monodromy matrix Phi(T) = [[p00, p01], [p10, p11]] */
  monodromy: [[number, number], [number, number]];
  /** Trace of Phi(T) */
  trace: number;
  /** Determinant of Phi(T) (equals exp(-2*gamma*T)) */
  det: number;
  /** Maximum modulus of the two Floquet multipliers */
  maxMultiplier: number;
  /** Maximum Floquet growth exponent mu = ln(maxMultiplier) / T */
  growthRate: number;
  /** True when maxMultiplier > 1 + 1e-6 */
  unstable: boolean;
}

export interface MathieuSample {
  t: number;
  q: number;
  v: number;
  energy: number;
}

function rk4Step(
  p: MathieuParams,
  t: number,
  q: number,
  v: number,
  dt: number,
): [number, number] {
  const { omega0, Omega, h, gamma } = p;
  const w2 = omega0 * omega0;
  const acc = (tt: number, qq: number, vv: number) =>
    -2 * gamma * vv - w2 * (1 + h * Math.cos(Omega * tt)) * qq;

  const k1q = v;
  const k1v = acc(t, q, v);

  const tMid = t + 0.5 * dt;
  const k2q = v + 0.5 * dt * k1v;
  const k2v = acc(tMid, q + 0.5 * dt * k1q, v + 0.5 * dt * k1v);

  const k3q = v + 0.5 * dt * k2v;
  const k3v = acc(tMid, q + 0.5 * dt * k2q, v + 0.5 * dt * k2v);

  const tEnd = t + dt;
  const k4q = v + dt * k3v;
  const k4v = acc(tEnd, q + dt * k3q, v + dt * k3v);

  return [
    q + (dt / 6) * (k1q + 2 * k2q + 2 * k3q + k4q),
    v + (dt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v),
  ];
}

/**
 * Integrate one full drive period T = 2*pi/Omega for both fundamental solutions
 * (q0=1, v0=0) and (q0=0, v0=1) to obtain the exact Floquet monodromy matrix.
 */
export function floquetAnalysis(p: MathieuParams, stepsPerPeriod = 80): FloquetResult {
  const T = (2 * Math.PI) / Math.max(1e-6, p.Omega);
  const dt = T / stepsPerPeriod;

  let q1 = 1;
  let v1 = 0;
  let q2 = 0;
  let v2 = 1;

  for (let i = 0; i < stepsPerPeriod; i++) {
    const t = i * dt;
    [q1, v1] = rk4Step(p, t, q1, v1, dt);
    [q2, v2] = rk4Step(p, t, q2, v2, dt);
  }

  const trace = q1 + v2;
  const det = q1 * v2 - q2 * v1;
  const disc = trace * trace - 4 * det;

  let maxMultiplier: number;
  if (disc >= 0) {
    const sq = Math.sqrt(disc);
    const r1 = Math.abs(0.5 * (trace + sq));
    const r2 = Math.abs(0.5 * (trace - sq));
    maxMultiplier = Math.max(r1, r2);
  } else {
    // Complex conjugate pair: |rho| = sqrt(det)
    maxMultiplier = Math.sqrt(Math.max(0, det));
  }

  const growthRate = Math.log(Math.max(1e-15, maxMultiplier)) / T;
  return {
    monodromy: [
      [q1, q2],
      [v1, v2],
    ],
    trace,
    det,
    maxMultiplier,
    growthRate,
    unstable: maxMultiplier > 1 + 1e-6,
  };
}

/**
 * Perturbative minimum modulation depth h_min for primary parametric resonance
 * near Omega = 2*omega0:
 *   h_min = sqrt((4*gamma/omega0)^2 + 4*(Omega/omega0 - 2)^2)
 */
export function primaryThreshold(OmegaRatio: number, gammaRatio: number): number {
  const detune = OmegaRatio - 2;
  return Math.hypot(4 * gammaRatio, 2 * detune);
}

/**
 * Perturbative growth rate in the primary tongue (Omega ~ 2*omega0):
 *   s = -gamma + sqrt((h*omega0/4)^2 - ((Omega - 2*omega0)/2)^2)
 * Returns negative rate (or -gamma) outside the tongue.
 */
export function primaryGrowthRate(p: MathieuParams): number {
  const eps = p.Omega - 2 * p.omega0;
  const inside = (p.h * p.omega0 * 0.25) ** 2 - (0.5 * eps) ** 2;
  if (inside <= 0) return -p.gamma;
  return -p.gamma + Math.sqrt(inside);
}

/**
 * Simulate the damped Mathieu trajectory up to tMax, clamping magnitude softly
 * only if it exceeds maxAbs so UI curves remain finite.
 */
export function simulateMathieu(
  p: MathieuParams,
  q0 = 0.25,
  v0 = 0,
  tMax = 30,
  dt = 0.04,
  maxAbs = 1e4,
): MathieuSample[] {
  const steps = Math.max(1, Math.round(tMax / dt));
  const out: MathieuSample[] = [];
  let q = q0;
  let v = v0;
  const w2 = p.omega0 * p.omega0;

  for (let i = 0; i <= steps; i++) {
    const t = i * dt;
    const energy = 0.5 * (v * v + w2 * q * q);
    out.push({ t, q, v, energy });
    if (i < steps) {
      if (Math.abs(q) < maxAbs && Math.abs(v) < maxAbs * 10) {
        [q, v] = rk4Step(p, t, q, v, dt);
      }
    }
  }
  return out;
}

/**
 * Precompute a 2D boolean stability grid in (Omega/omega0, h) for rendering
 * the Mathieu stability tongues (Ince-Strutt diagram).
 */
export function stabilityGrid(
  gammaRatio: number,
  omegaMin = 0.5,
  omegaMax = 2.8,
  hMax = 1.2,
  cols = 46,
  rows = 24,
): { cols: number; rows: number; unstable: boolean[] } {
  const unstable: boolean[] = new Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    const h = ((r + 0.5) / rows) * hMax;
    for (let c = 0; c < cols; c++) {
      const ratio = omegaMin + ((c + 0.5) / cols) * (omegaMax - omegaMin);
      const res = floquetAnalysis({ omega0: 1, Omega: ratio, h, gamma: gammaRatio }, 48);
      unstable[r * cols + c] = res.unstable;
    }
  }
  return { cols, rows, unstable };
}
