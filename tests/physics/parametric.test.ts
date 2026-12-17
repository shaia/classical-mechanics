import { describe, expect, it } from 'vitest';
import {
  floquetAnalysis,
  primaryGrowthRate,
  primaryThreshold,
  simulateMathieu,
} from '../../src/physics/parametric';

describe('parametric: damped Mathieu Floquet analysis and resonance tongues', () => {
  it('conserves monodromy determinant det(Phi(T)) = exp(-2*gamma*T)', () => {
    for (const gamma of [0, 0.05, 0.15]) {
      const p = { omega0: 1, Omega: 2, h: 0.3, gamma };
      const T = (2 * Math.PI) / p.Omega;
      const res = floquetAnalysis(p, 120);
      expect(res.det).toBeCloseTo(Math.exp(-2 * gamma * T), 6);
    }
  });

  it('matches perturbative growth rate s = h*omega0/4 - gamma at exact 2*omega0 resonance for small h', () => {
    const p = { omega0: 1, Omega: 2, h: 0.08, gamma: 0 };
    const exact = floquetAnalysis(p, 160);
    const pert = primaryGrowthRate(p);
    expect(exact.unstable).toBe(true);
    expect(exact.growthRate).toBeCloseTo(pert, 4);

    // With damping above threshold gamma = 0.03 > h*omega0/4 = 0.02, it becomes stable
    const damped = floquetAnalysis({ ...p, gamma: 0.03 }, 160);
    expect(damped.unstable).toBe(false);
    expect(damped.growthRate).toBeLessThan(0);
  });

  it('identifies stable vs unstable points across the primary tongue boundary', () => {
    // For h = 0.2, gamma = 0, boundary is roughly Omega = 2 +/- 0.1
    const inside = floquetAnalysis({ omega0: 1, Omega: 2.0, h: 0.2, gamma: 0 }, 120);
    const outside = floquetAnalysis({ omega0: 1, Omega: 2.35, h: 0.2, gamma: 0 }, 120);
    expect(inside.unstable).toBe(true);
    expect(outside.unstable).toBe(false);
    expect(primaryThreshold(2, 0.05)).toBeCloseTo(0.2, 10);
    expect(primaryThreshold(2.1, 0)).toBeCloseTo(0.2, 10);
  });

  it('simulates exponential growth inside the primary tongue and bounded motion outside', () => {
    const grow = simulateMathieu({ omega0: 1, Omega: 2, h: 0.4, gamma: 0 }, 0.2, 0, 35, 0.02);
    const stay = simulateMathieu({ omega0: 1, Omega: 2.5, h: 0.2, gamma: 0 }, 0.2, 0, 35, 0.02);
    const maxGrow = Math.max(...grow.map(s => Math.abs(s.q)));
    const maxStay = Math.max(...stay.map(s => Math.abs(s.q)));
    expect(maxGrow).toBeGreaterThan(4);
    expect(maxStay).toBeLessThan(0.5);
  });
});
