import { describe, expect, it } from 'vitest';
import {
  action,
  angleOf,
  elliptic,
  energy,
  exact,
  flightTime,
  frequency,
  motion,
  periodNumeric,
  periodQuadrature,
  start,
  turningPoint,
  wrap2pi,
  type ActionSystem,
} from '../../src/physics/actionarea';
import { QUARTIC } from '../../src/physics/mechanics';

const all: ActionSystem[] = ['osc', 'box', 'quartic', 'pendulum'];
const energies = [0.3, 1, 1.9, 2.5, 4];

describe('action–angle variables from the area (lesson 10.5)', () => {
  it('elliptic integrals match known values', () => {
    expect(elliptic(0).K).toBeCloseTo(Math.PI / 2, 12);
    expect(elliptic(0).E).toBeCloseTo(Math.PI / 2, 12);
    // K(1/√2) = Γ(1/4)²/(4√π), E(1/√2) = K/2 + π/(4K)
    const k = elliptic(Math.SQRT1_2);
    expect(k.K).toBeCloseTo(1.8540746773013719, 12);
    expect(k.E).toBeCloseTo(k.K / 2 + Math.PI / (4 * k.K), 12);
  });

  it('the oscillator has J = E and ω = 1', () => {
    for (const E of energies) {
      expect(action('osc', E)).toBeCloseTo(E, 10);
      expect(frequency('osc', E)).toBeCloseTo(1, 7);
    }
  });

  it('the box has E = π²J²/(2mL²) with L = 2', () => {
    for (const E of energies) {
      const J = action('box', E);
      expect((Math.PI ** 2 * J * J) / 8).toBeCloseTo(E, 10);
      expect(frequency('box', E)).toBeCloseTo((Math.PI ** 2 * J) / 4, 6);
    }
  });

  it('the quartic action is J = QUARTIC·E^{3/4} (the constant of mechanics.ts)', () => {
    for (const E of energies) {
      expect(action('quartic', E)).toBeCloseTo(QUARTIC * E ** 0.75, 10);
      expect(frequency('quartic', E)).toBeCloseTo(((4 / 3) * E) / (QUARTIC * E ** 0.75), 6);
    }
  });

  it('the pendulum matches the elliptic closed forms on both sides of the separatrix', () => {
    for (const E of [0.1, 0.5, 1, 1.5, 1.9, 1.99, 2.01, 2.5, 4]) {
      const ex = exact('pendulum', E);
      expect(action('pendulum', E)).toBeCloseTo(ex.J, 8);
      expect(periodQuadrature('pendulum', E)).toBeCloseTo(ex.T, 6);
    }
    // the libration action tends to 8/π, the rotation action to half of it
    expect(exact('pendulum', 2 - 1e-12).J).toBeCloseTo(8 / Math.PI, 5);
    expect(exact('pendulum', 2 + 1e-12).J).toBeCloseTo(4 / Math.PI, 5);
    // small oscillations: T → 2π
    expect(exact('pendulum', 1e-6).T).toBeCloseTo(2 * Math.PI, 5);
  });

  it('the period from Hamilton’s equations equals 2π/(dE/dJ) and the closed form', () => {
    for (const sys of all)
      for (const E of energies) {
        const T = exact(sys, E).T;
        expect(periodNumeric(sys, E)).toBeCloseTo(T, 6);
        expect((2 * Math.PI) / frequency(sys, E)).toBeCloseTo(T, 5);
      }
  });

  it('the period grows without bound near the pendulum separatrix', () => {
    const below = [1.9, 1.99, 1.999].map(E => exact('pendulum', E).T);
    expect(below[1] - below[0]).toBeGreaterThan(2);
    expect(below[2] - below[1]).toBeGreaterThan(2);
    expect(frequency('pendulum', 2)).toBe(0);
  });

  it('dJ/dE = T/2π: the area derivative is the period', () => {
    for (const sys of all)
      for (const E of [0.5, 1.5, 3]) {
        const h = 1e-4;
        const slope = (action(sys, E + h) - action(sys, E - h)) / (2 * h);
        expect(slope).toBeCloseTo(exact(sys, E).T / (2 * Math.PI), 5);
      }
  });

  it('the time of flight to the turning point is a quarter period', () => {
    for (const sys of ['osc', 'box', 'quartic'] as ActionSystem[])
      for (const E of energies) expect(flightTime(sys, E, turningPoint(sys, E)!)).toBeCloseTo(exact(sys, E).T / 4, 8);
    expect(flightTime('osc', 0.5, 0.5)).toBeCloseTo(Math.PI / 6, 10); // asin(q/√(2E))
  });

  it('the angle variable computed from the state grows uniformly, w = ωt (mod 2π)', () => {
    for (const sys of all)
      for (const E of [0.7, 1.6, 3]) {
        const w = frequency(sys, E);
        for (const { t, s } of motion(sys, E, 15, 0.01).filter((_, i) => i % 50 === 0)) {
          const d = wrap2pi(angleOf(sys, E, s, w) - w * t + Math.PI) - Math.PI;
          expect(Math.abs(d)).toBeLessThan(1e-5);
        }
      }
  });

  it('the motion conserves the energy', () => {
    for (const sys of all) {
      const path = motion(sys, 1.5, 20);
      const E = energy(sys, start(1.5));
      for (const { s } of path) expect(energy(sys, s)).toBeCloseTo(E, 6);
    }
  });
});
