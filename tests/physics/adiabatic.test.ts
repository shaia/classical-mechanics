import { describe, expect, it } from 'vitest';
import {
  actionRatio,
  adiabaticEnergy,
  adiabaticRun,
  boxAction,
  boxFromAction,
  evolveBox,
  evolveOscillator,
  oscEnergy,
  oscFromAction,
  oscillatorEstimate,
  phaseSpread,
  rampShape,
  rampValue,
  suddenAverage,
  suddenRatio,
} from '../../src/physics/adiabatic';
import { ramp } from '../../src/physics/mechanics';

const osc = { system: 'oscillator' as const, ramp: 'smooth' as const, from: 1, to: 2, tau: 10, phi: 0 };
const box = { system: 'box' as const, ramp: 'smooth' as const, from: 2, to: 1, tau: 10, phi: 0 };

describe('adiabatic invariants (lesson 10.7)', () => {
  it('ramp shapes start at 0, end at 1 and are clamped outside the ramp', () => {
    for (const kind of ['smooth', 'linear'] as const) {
      expect(rampShape(kind, 0)).toBe(0);
      expect(rampShape(kind, 1)).toBeCloseTo(1, 15);
      expect(rampShape(kind, -2)).toBe(0);
      expect(rampShape(kind, 3)).toBe(1);
      expect(rampShape(kind, 0.5)).toBeCloseTo(0.5, 15);
    }
    expect(rampValue('smooth', 1, 2, 10, 5)).toBeCloseTo(1.5, 15);
    expect(rampValue('linear', 1, 3, 10, 2.5)).toBeCloseTo(1.5, 15);
  });

  it('the action–angle state has J = E/ω for the oscillator and J = |p|L/π for the box', () => {
    const s = oscFromAction(1.7, 0.8, 1.1);
    expect(oscEnergy(s.q, s.p, 1.7) / 1.7).toBeCloseTo(0.8, 14);
    for (const phi of [0, 1, 3, 4.5]) {
      const b = boxFromAction(1.5, 0.8, phi);
      expect(boxAction(b.p, 1.5)).toBeCloseTo(0.8, 14);
      expect(b.q).toBeGreaterThanOrEqual(0);
      expect(b.q).toBeLessThanOrEqual(1.5 + 1e-12);
    }
  });

  it('RK4 reproduces the exact oscillator at constant ω and an exactly solvable ω(t) = ω₀/(1+εt)', () => {
    const w = 1.3;
    const s = evolveOscillator(() => w, 0, 1, 0, 7, 700);
    expect(s.q).toBeCloseTo(Math.sin(w * 7) / w, 8);
    expect(s.p).toBeCloseTo(Math.cos(w * 7), 8);
    // q̈ + ω₀²/(1+εt)² q = 0 is an Euler equation in u = 1+εt: q = √u·cos(μ ln u), μ = √(k² − ¼), k = ω₀/ε
    const w0 = 2,
      e = 0.1,
      k = w0 / e,
      mu = Math.sqrt(k * k - 0.25);
    const exact = (t: number) => {
      const u = 1 + e * t;
      return Math.sqrt(u) * Math.cos(mu * Math.log(u));
    };
    const dexact = (t: number) => {
      const u = 1 + e * t;
      return e * ((0.5 / Math.sqrt(u)) * Math.cos(mu * Math.log(u)) - (mu / Math.sqrt(u)) * Math.sin(mu * Math.log(u)));
    };
    const r = evolveOscillator(t => w0 / (1 + e * t), exact(0), dexact(0), 0, 20, 4000);
    expect(r.q).toBeCloseTo(exact(20), 8);
    expect(r.p).toBeCloseTo(dexact(20), 8);
  });

  it('reproduces the opening model ramp(τ, φ) of mechanics.ts', () => {
    for (const [tau, phi] of [
      [10, 0],
      [3, 1.2],
      [0.5, 2.9],
    ]) {
      expect(actionRatio({ ...osc, tau, phi })).toBeCloseTo(ramp(tau, phi), 10);
    }
  });

  it('keeps J exactly when nothing changes', () => {
    expect(actionRatio({ ...osc, to: 1, phi: 0.7 })).toBeCloseTo(1, 9);
    expect(actionRatio({ ...box, to: 2, phi: 0.7 })).toBeCloseTo(1, 12);
  });

  it('a sudden jump keeps q and p: J_f/Jᵢ = (ωᵢ/ω_f)cos²φ + (ω_f/ωᵢ)sin²φ, averaging (ωᵢ/ω_f + ω_f/ωᵢ)/2', () => {
    for (const phi of [0, 0.4, Math.PI / 4, 1.3, Math.PI / 2]) {
      expect(actionRatio({ ...osc, tau: 0, phi })).toBeCloseTo(suddenRatio(1, 2, phi), 12);
      expect(actionRatio({ ...osc, tau: 1e-4, phi })).toBeCloseTo(suddenRatio(1, 2, phi), 3);
    }
    expect(phaseSpread({ ...osc, tau: 0 }, 36).mean).toBeCloseTo(suddenAverage(1, 2), 12);
    expect(suddenAverage(1, 2)).toBeCloseTo(1.25, 15);
    // the average of a sudden change never lowers the action: x + 1/x ≥ 2
    for (const x of [0.3, 0.9, 1, 2.5]) expect(suddenAverage(1, x)).toBeGreaterThanOrEqual(1);
  });

  it('a slow ramp conserves J, and the oscillator energy follows E_f = Eᵢω_f/ωᵢ', () => {
    const run = adiabaticRun({ ...osc, tau: 40 });
    expect(run.Jf / run.Ji).toBeCloseTo(1, 2);
    expect(run.Ef / run.EfAdiabatic).toBeCloseTo(1, 2);
    expect(adiabaticEnergy('oscillator', 6, 2, 4)).toBe(12);
    // the error shrinks as the ramp lengthens, for every initial angle
    const spread = (tau: number, kind: 'smooth' | 'linear') => {
      const s = phaseSpread({ ...osc, ramp: kind, tau }, 48);
      return Math.max(Math.log(s.max), -Math.log(s.min));
    };
    expect(spread(40, 'smooth')).toBeLessThan(spread(10, 'smooth') / 10);
    // the smooth ramp beats the linear one, whose kinks give an error ∝ 1/τ
    expect(spread(30, 'smooth')).toBeLessThan(spread(30, 'linear') / 5);
  });

  it('the first-order estimate from the ends of the ramp matches the numerical spread', () => {
    for (const kind of ['smooth', 'linear'] as const) {
      for (const tau of [20, 30, 40]) {
        const s = phaseSpread({ ...osc, ramp: kind, tau }, 72);
        const worst = Math.max(Math.log(s.max), -Math.log(s.min));
        const est = oscillatorEstimate(kind, 1, 2, tau).bound;
        expect(Math.abs(worst - est) / est).toBeLessThan(0.05);
      }
    }
  });

  it('a bounce on a wall moving at speed u turns p into 2u − p', () => {
    const u = 0.3;
    // particle at q = 0.5 with p = 2 towards a wall at L = 1 + 0.3t: meets it at t = 0.5/1.7
    const hits: number[][] = [];
    const r = evolveBox(t => 1 + u * t, () => u, 0.5, 2, 0, 0.4, (t, q, p) => hits.push([t, q, p]));
    expect(hits.length).toBe(1);
    expect(hits[0][0]).toBeCloseTo(0.5 / 1.7, 10);
    expect(hits[0][2]).toBeCloseTo(2 * u - 2, 12);
    expect(r.p).toBeCloseTo(-1.4, 12);
  });

  it('a slowly moving wall conserves |p|L, so EL² is constant', () => {
    const run = adiabaticRun({ ...box, tau: 40 });
    expect(run.Jf / run.Ji).toBeCloseTo(1, 2);
    expect(run.Ef * 1 ** 2).toBeCloseTo(run.Ei * 2 ** 2, 1);
    expect(run.EfAdiabatic).toBeCloseTo(run.Ei * 4, 12);
    const fast = phaseSpread({ ...box, tau: 2 }, 24);
    const slow = phaseSpread({ ...box, tau: 20 }, 24);
    expect(slow.max - slow.min).toBeLessThan((fast.max - fast.min) / 10);
  });
});
