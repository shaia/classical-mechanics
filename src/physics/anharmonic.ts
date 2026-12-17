/**
 * Pure physics model for 1D anharmonic oscillations:
 *   V(q) = 1/2 * omega0^2 * q^2 + 1/3 * beta * q^3 + 1/4 * alpha * q^4
 *   q'' + omega0^2 * q + beta * q^2 + alpha * q^3 = 0
 *
 * Uses symplectic Velocity-Verlet integration (zero secular energy drift) and
 * compares with Poincare-Lindstedt perturbation theory (Landau & Lifshitz §28).
 */

export interface AnharmonicParams {
  omega0: number;
  beta: number;
  alpha: number;
}

export interface AnharmonicSample {
  t: number;
  q: number;
  v: number;
  energy: number;
}

export interface AnharmonicSummary {
  /** Exact turning points [qMin, qMax] if bound, or null if escaping */
  turningPoints: [number, number] | null;
  /** Exact nonlinear angular frequency from numerical period */
  omegaExact: number;
  /** Poincare-Lindstedt perturbative angular frequency */
  omegaPL: number;
  /** Numerical time-averaged displacement over one exact period */
  meanExact: number;
  /** Perturbative mean shift -beta * A^2 / (2 * omega0^2) */
  meanPL: number;
  /** Energy at initial release q(0) = A, v(0) = 0 */
  energy0: number;
  /** Relative energy drift over the simulation */
  maxRelEnergyDrift: number;
}

export function potentialV(p: AnharmonicParams, q: number): number {
  return 0.5 * p.omega0 * p.omega0 * q * q + (p.beta / 3) * q * q * q + 0.25 * p.alpha * q * q * q * q;
}

export function forceF(p: AnharmonicParams, q: number): number {
  return -(p.omega0 * p.omega0 * q + p.beta * q * q + p.alpha * q * q * q);
}

/**
 * Poincare-Lindstedt angular frequency shift (Landau & Lifshitz §28):
 *   omega_PL = omega0 + (3*alpha / (8*omega0) - 5*beta^2 / (12*omega0^3)) * A^2
 */
export function poincareLindstedtOmega(p: AnharmonicParams, A: number): number {
  const w = p.omega0;
  return w + ((3 * p.alpha) / (8 * w) - (5 * p.beta * p.beta) / (12 * w * w * w)) * A * A;
}

/** Perturbative mean shift <q> = -beta * A^2 / (2 * omega0^2). */
export function poincareLindstedtMean(p: AnharmonicParams, A: number): number {
  return (-p.beta * A * A) / (2 * p.omega0 * p.omega0);
}

/**
 * Perturbative waveform up to leading 2nd/3rd harmonic corrections, matched so q_PL(0) = A.
 */
export function poincareLindstedtQ(p: AnharmonicParams, A: number, t: number): number {
  const w0 = p.omega0;
  const w = Math.max(0.05 * w0, poincareLindstedtOmega(p, A));
  const mean = (-p.beta * A * A) / (2 * w0 * w0);
  const c2 = (p.beta * A * A) / (6 * w0 * w0);
  const c3 = (p.alpha * A * A * A) / (32 * w0 * w0);
  const a1 = A - mean - c2 - c3;
  return a1 * Math.cos(w * t) + mean + c2 * Math.cos(2 * w * t) + c3 * Math.cos(3 * w * t);
}

/**
 * Symplectic Velocity-Verlet integrator from rest at q(0) = A, v(0) = 0.
 */
export function simulateAnharmonic(
  p: AnharmonicParams,
  A: number,
  tMax = 20,
  dt = 0.01,
): AnharmonicSample[] {
  const steps = Math.max(1, Math.round(tMax / dt));
  const out: AnharmonicSample[] = [];
  let q = A;
  let v = 0;
  let a = forceF(p, q);

  for (let i = 0; i <= steps; i++) {
    const t = i * dt;
    const energy = 0.5 * v * v + potentialV(p, q);
    out.push({ t, q, v, energy });
    if (i < steps) {
      if (Math.abs(q) > 1e3) continue;
      const vHalf = v + 0.5 * dt * a;
      q = q + dt * vHalf;
      a = forceF(p, q);
      v = vHalf + 0.5 * dt * a;
    }
  }
  return out;
}

/**
 * Analyze one full oscillation from rest at q(0) = A using symplectic Velocity-Verlet
 * to extract exact turning points, period, angular frequency, and mean displacement.
 */
export function analyzeAnharmonic(
  p: AnharmonicParams,
  A: number,
  dt = 0.004,
): AnharmonicSummary {
  const energy0 = potentialV(p, A);
  const omegaPL = poincareLindstedtOmega(p, A);
  const meanPL = poincareLindstedtMean(p, A);

  if (Math.abs(A) < 1e-9) {
    return {
      turningPoints: [0, 0],
      omegaExact: p.omega0,
      omegaPL: p.omega0,
      meanExact: 0,
      meanPL: 0,
      energy0: 0,
      maxRelEnergyDrift: 0,
    };
  }

  let q = A;
  let v = 0;
  let a = forceF(p, q);
  let qMin = q;
  let qMax = q;
  let sumQ = 0;
  let maxDrift = 0;

  // Release at q = A > 0 with a < 0 (bound well); detect return when v crosses from + back to <= 0
  const maxSteps = Math.round(60 / dt);
  let passedOpposite = false;
  let period: number | null = null;
  let tPrev = 0;
  let vPrev = 0;
  let qPrev = q;

  for (let i = 1; i <= maxSteps; i++) {
    tPrev = (i - 1) * dt;
    vPrev = v;
    qPrev = q;

    const vHalf = v + 0.5 * dt * a;
    q = q + dt * vHalf;
    a = forceF(p, q);
    v = vHalf + 0.5 * dt * a;

    if (Math.abs(q) > 50 * Math.abs(A) + 10) {
      // Escaped the well
      return {
        turningPoints: null,
        omegaExact: NaN,
        omegaPL,
        meanExact: NaN,
        meanPL,
        energy0,
        maxRelEnergyDrift: maxDrift,
      };
    }

    if (q < qMin) qMin = q;
    if (q > qMax) qMax = q;

    const e = 0.5 * v * v + potentialV(p, q);
    if (energy0 > 1e-12) {
      const drift = Math.abs(e - energy0) / energy0;
      if (drift > maxDrift) maxDrift = drift;
    }

    // Opposite turning point: v crosses from negative to positive (for A > 0)
    if (!passedOpposite && A > 0 && vPrev <= 0 && v > 0) {
      passedOpposite = true;
    } else if (!passedOpposite && A < 0 && vPrev >= 0 && v < 0) {
      passedOpposite = true;
    }

    // Full period return: v crosses back to <= 0 (for A > 0)
    if (passedOpposite && ((A > 0 && vPrev > 0 && v <= 0) || (A < 0 && vPrev < 0 && v >= 0))) {
      const frac = vPrev / (vPrev - v);
      period = tPrev + frac * dt;
      // Trapezoidal contribution for final partial step
      const qEnd = qPrev + frac * (q - qPrev);
      sumQ += 0.5 * (qPrev + qEnd) * frac * dt;
      break;
    }

    sumQ += 0.5 * (qPrev + q) * dt;
  }

  if (period === null || period <= 0) {
    return {
      turningPoints: null,
      omegaExact: NaN,
      omegaPL,
      meanExact: NaN,
      meanPL,
      energy0,
      maxRelEnergyDrift: maxDrift,
    };
  }

  return {
    turningPoints: [qMin, qMax],
    omegaExact: (2 * Math.PI) / period,
    omegaPL,
    meanExact: sumQ / period,
    meanPL,
    energy0,
    maxRelEnergyDrift: maxDrift,
  };
}
