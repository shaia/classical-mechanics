import { describe, expect, it } from 'vitest';
import {
  branches,
  forwardBranch,
  hamiltonPath,
  integrate,
  LEMNISCATE_HALF,
  maxDeviation,
  momentum,
  numericHalfPeriod,
  potentials,
  quadratureHalfPeriod,
  quadratureQ,
  quadratureTime,
  reducedAction,
  turningInstants,
  turningTimes,
  type PotentialKind,
} from '../../src/physics/separation';
import { mechanics } from '../../src/physics/mechanics';

const kinds: PotentialKind[] = ['oscillator', 'quartic', 'wedge', 'morse'];
const energies: Record<PotentialKind, number[]> = {
  oscillator: [0.3, 1, 3],
  quartic: [0.1, 1, 3.5],
  wedge: [0.2, 1, 2.5],
  morse: [0.1, 0.5, 0.85],
};

describe('separation of variables (lesson 10.3)', () => {
  it('Gauss–Legendre integrates smooth functions to machine precision', () => {
    expect(integrate(Math.sin, 0, Math.PI)).toBeCloseTo(2, 13);
    expect(integrate(x => x ** 7, -1, 2)).toBeCloseTo((2 ** 8 - 1) / 8, 11);
  });

  it('the lemniscate constant: ∫₀¹ du/√(1−u⁴)', () => {
    // u = 1 − s² removes the end singularity: 1 − u⁴ = s²(1 + u)(1 + u²)
    const val = integrate(s => 2 / Math.sqrt((2 - s * s) * (1 + (1 - s * s) ** 2)), 0, 1, 64);
    expect(val).toBeCloseTo(LEMNISCATE_HALF, 9);
  });

  it('turning points satisfy V(q±) = E and bracket the minimum', () => {
    for (const k of kinds)
      for (const E of energies[k]) {
        const [lo, hi] = potentials[k].turning(E);
        expect(lo).toBeLessThan(0);
        expect(hi).toBeGreaterThan(0);
        expect(potentials[k].V(lo)).toBeCloseTo(E, 12);
        expect(potentials[k].V(hi)).toBeCloseTo(E, 12);
      }
  });

  it('W′ solves the reduced Hamilton–Jacobi equation (W′)²/2m + V = E on both branches', () => {
    for (const m of [1, 2.5])
      for (const q of [-0.7, 0, 0.4, 1.1]) {
        const b = branches('oscillator', 2, q, m)!;
        for (const p of b) expect((p * p) / (2 * m) + potentials.oscillator.V(q)).toBeCloseTo(2, 12);
        expect(b[0]).toBe(-b[1]);
      }
    expect(branches('oscillator', 1, 2)).toBeNull();
    expect(momentum('oscillator', 1, 2)).toBe(0);
  });

  it('oscillator: W and ∂W/∂E match the closed forms (and the opening model 10.3-1)', () => {
    for (const E of [0.5, 1, 2.2])
      for (const q of [-1.2, -0.3, 0.6, 1]) {
        const a = Math.sqrt(2 * E);
        if (Math.abs(q) >= a) continue;
        expect(quadratureTime('oscillator', E, q)).toBeCloseTo(Math.asin(q / a), 11);
        expect(reducedAction('oscillator', E, q)).toBeCloseTo((q * Math.sqrt(a * a - q * q)) / 2 + E * Math.asin(q / a), 11);
        const [W, dWdE] = mechanics['10.3-1'].evaluate(q, E);
        expect(reducedAction('oscillator', E, q)).toBeCloseTo(W, 10);
        expect(quadratureTime('oscillator', E, q)).toBeCloseTo(dWdE, 10);
      }
  });

  it('∂W/∂E by finite differences equals the quadrature time, for every potential', () => {
    const h = 1e-5;
    for (const k of kinds) {
      const E = energies[k][1];
      const [lo, hi] = potentials[k].turning(E);
      for (const f of [-0.6, 0.3, 0.8]) {
        const q = f < 0 ? -f * lo : f * hi;
        const fd = (reducedAction(k, E + h, q) - reducedAction(k, E - h, q)) / (2 * h);
        expect(fd).toBeCloseTo(quadratureTime(k, E, q), 6);
      }
    }
  });

  it('wedge: t(q) is uniform deceleration, √(2mE) − √(2m(E − q)) for q > 0', () => {
    for (const m of [1, 3]) {
      const E = 1.5;
      for (const q of [0.2, 0.9, 1.4]) expect(quadratureTime('wedge', E, q, m)).toBeCloseTo(Math.sqrt(2 * m * E) - Math.sqrt(2 * m * (E - q)), 11);
      expect(quadratureTime('wedge', E, -0.9, m)).toBeCloseTo(-quadratureTime('wedge', E, 0.9, m), 12);
    }
  });

  it('half period by quadrature equals the closed form for each potential', () => {
    for (const k of kinds)
      for (const E of energies[k]) expect(quadratureHalfPeriod(k, E)).toBeCloseTo(potentials[k].halfPeriod(E), 9);
    // the period scales as √m
    expect(quadratureHalfPeriod('quartic', 1, 4)).toBeCloseTo(2 * potentials.quartic.halfPeriod(1), 9);
    // the oscillator is isochronous; the quartic is faster and the Morse well slower at higher energy
    expect(quadratureHalfPeriod('oscillator', 0.2)).toBeCloseTo(quadratureHalfPeriod('oscillator', 3.5), 10);
    expect(quadratureHalfPeriod('quartic', 3)).toBeLessThan(quadratureHalfPeriod('quartic', 0.3));
    expect(quadratureHalfPeriod('morse', 0.8)).toBeGreaterThan(quadratureHalfPeriod('morse', 0.1));
    // the Morse well: ω = √2·√(1 − E)
    expect(quadratureHalfPeriod('morse', 0.75)).toBeCloseTo(Math.PI / Math.sqrt(0.5), 9);
  });

  it('Morse: t(q) matches the closed form from the substitution y = e^q', () => {
    // t(q) = [arcsin(((1−E)e^q − 1)/√E) + arcsin √E] / √(2(1−E))
    for (const E of [0.2, 0.5, 0.75])
      for (const f of [-0.9, -0.3, 0.4, 0.95]) {
        const [lo, hi] = potentials.morse.turning(E);
        const q = f < 0 ? -f * lo : f * hi;
        const a = 1 - E;
        const closed = (Math.asin((a * Math.exp(q) - 1) / Math.sqrt(E)) + Math.asin(Math.sqrt(E))) / Math.sqrt(2 * a);
        expect(quadratureTime('morse', E, q)).toBeCloseTo(closed, 10);
      }
  });

  it('Morse: the time to the far turning point exceeds the time to the near one', () => {
    const [tLo, tHi] = turningTimes('morse', 0.5);
    expect(-tLo).toBeLessThan(tHi);
    const [tl, th] = turningTimes('oscillator', 0.5);
    expect(-tl).toBeCloseTo(th, 12);
  });

  it('Runge–Kutta integration of Hamilton’s equations conserves E and reproduces the half period', () => {
    for (const k of kinds)
      for (const E of energies[k]) {
        const path = hamiltonPath(k, E, 3, 0.01);
        for (const s of path.filter((_, i) => i % 50 === 0)) expect(s.p * s.p / 2 + potentials[k].V(s.q)).toBeCloseTo(E, 6);
        expect(numericHalfPeriod(k, E)).toBeCloseTo(quadratureHalfPeriod(k, E), 6);
      }
  });

  it('numerical turning instants agree with t(q±) from the quadrature', () => {
    for (const k of kinds) {
      const E = energies[k][1];
      const [tLo, tHi] = turningTimes(k, E);
      const turns = turningInstants(hamiltonPath(k, E, 2.2 * (tHi - tLo), 0.002));
      expect(turns[0].t).toBeCloseTo(tHi, 6);
      expect(turns[1].t).toBeCloseTo(tHi + (tHi - tLo), 6);
      expect(turns[0].q).toBeCloseTo(potentials[k].turning(E)[1], 5);
    }
  });

  it('inverting the quadrature gives the same q(t) as the numerical motion', () => {
    for (const k of kinds) expect(maxDeviation(k, energies[k][1], 24)).toBeLessThan(1e-6);
    // on the return branch W′ < 0, and the motion is the time mirror of the forward branch
    const [, tHi] = turningTimes('quartic', 1);
    const a = quadratureQ('quartic', 1, tHi - 0.4);
    const b = quadratureQ('quartic', 1, tHi + 0.4);
    expect(a.branch).toBe(1);
    expect(b.branch).toBe(-1);
    expect(a.q).toBeCloseTo(b.q, 10);
    expect(quadratureQ('oscillator', 1, 1).q).toBeCloseTo(Math.SQRT2 * Math.sin(1), 10);
  });

  it('a coarse step makes the numerical integration drift, not the quadrature', () => {
    expect(maxDeviation('quartic', 2, 24, 0.5)).toBeGreaterThan(maxDeviation('quartic', 2, 24, 0.05));
  });

  it('the forward branch runs from q₋ to q₊ with t increasing', () => {
    const pts = forwardBranch('morse', 0.6, 60);
    const [lo, hi] = potentials.morse.turning(0.6);
    expect(pts[0].q).toBeCloseTo(lo, 12);
    expect(pts[60].q).toBeCloseTo(hi, 12);
    for (let i = 1; i < pts.length; i++) expect(pts[i].t).toBeGreaterThan(pts[i - 1].t);
  });
});
