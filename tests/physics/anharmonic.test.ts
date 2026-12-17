import { describe, expect, it } from 'vitest';
import {
  analyzeAnharmonic,
  poincareLindstedtMean,
  poincareLindstedtOmega,
  poincareLindstedtQ,
  simulateAnharmonic,
} from '../../src/physics/anharmonic';

describe('anharmonic: Velocity-Verlet and Poincare-Lindstedt perturbation theory', () => {
  it('recovers exact harmonic frequency and zero energy drift when alpha=beta=0', () => {
    const res = analyzeAnharmonic({ omega0: 2, beta: 0, alpha: 0 }, 0.8);
    expect(res.omegaExact).toBeCloseTo(2, 4);
    expect(res.omegaPL).toBeCloseTo(2, 10);
    expect(res.meanExact).toBeCloseTo(0, 5);
    expect(res.maxRelEnergyDrift).toBeLessThan(1e-4);
  });

  it('matches Poincare-Lindstedt frequency shift for pure quartic (Duffing) oscillator', () => {
    // Stiffening spring alpha > 0 increases frequency
    const stiff = analyzeAnharmonic({ omega0: 1, beta: 0, alpha: 0.2 }, 0.4);
    expect(stiff.omegaExact).toBeGreaterThan(1);
    expect(stiff.omegaExact).toBeCloseTo(stiff.omegaPL, 3);
    expect(Math.abs(stiff.meanExact)).toBeLessThan(1e-4);

    // Softening spring alpha < 0 decreases frequency
    const soft = analyzeAnharmonic({ omega0: 1, beta: 0, alpha: -0.2 }, 0.4);
    expect(soft.omegaExact).toBeLessThan(1);
    expect(soft.omegaExact).toBeCloseTo(soft.omegaPL, 3);
  });

  it('matches both thermal mean shift and -5*beta^2/(12*w0^3)*A^2 frequency softening for cubic well', () => {
    // Pure cubic asymmetry lowers the frequency and shifts <q> to the softer side (-beta*A^2/(2*w0^2))
    const asym = analyzeAnharmonic({ omega0: 1, beta: 0.25, alpha: 0 }, 0.2);
    expect(asym.omegaExact).toBeLessThan(1);
    expect(asym.omegaExact).toBeCloseTo(asym.omegaPL, 4);
    expect(asym.meanExact).toBeLessThan(0);
    expect(asym.meanExact).toBeCloseTo(asym.meanPL, 3);
    expect(poincareLindstedtMean({ omega0: 1, beta: 0.25, alpha: 0 }, 0.3)).toBeCloseTo(-0.01125, 10);
    expect(poincareLindstedtOmega({ omega0: 1, beta: 0.25, alpha: 0 }, 0.3)).toBeCloseTo(
      1 - (5 * 0.0625 * 0.09) / 12,
      10,
    );
  });

  it('keeps symplectic energy bounded over long integration and matches q_PL at t=0', () => {
    const p = { omega0: 1, beta: 0.15, alpha: 0.3 };
    const traj = simulateAnharmonic(p, 0.5, 40, 0.01);
    const e0 = traj[0].energy;
    const maxRel = Math.max(...traj.map(s => Math.abs(s.energy - e0) / e0));
    expect(maxRel).toBeLessThan(1e-3);
    expect(poincareLindstedtQ(p, 0.5, 0)).toBeCloseTo(0.5, 10);
  });
});
