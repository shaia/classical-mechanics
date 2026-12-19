import { describe, expect, it } from 'vitest';
import {
  closedForm,
  conicRadius,
  elements,
  minimumEnergy,
  orbitPoints,
  quadrature,
  radialMomentum,
  solveKepler,
  stateAt,
  trueFromEccentric,
  veff,
} from '../../src/physics/keplerhj';

describe('Kepler problem by Hamilton–Jacobi separation (lesson 10.4)', () => {
  it('turning points are the roots of E = V_eff and match a(1 ± e)', () => {
    const q = { E: -0.3, l: 1 };
    const el = elements(q);
    expect(el.bound).toBe(true);
    expect(veff(el.rMin, 1)).toBeCloseTo(-0.3, 12);
    expect(veff(el.rMax, 1)).toBeCloseTo(-0.3, 12);
    expect(el.rMin).toBeCloseTo(el.a * (1 - el.e), 12);
    expect(el.a).toBeCloseTo(1 / 0.6, 12);
    expect(el.e).toBeCloseTo(Math.sqrt(0.4), 12);
    expect(radialMomentum(el.rMin, q)).toBeCloseTo(0, 6);
  });

  it('no bound motion below the minimum of V_eff or at E ≥ 0', () => {
    expect(minimumEnergy(1)).toBe(-0.5);
    expect(elements({ E: -0.6, l: 1 }).bound).toBe(false);
    expect(elements({ E: 0.1, l: 1 }).bound).toBe(false);
    const circ = elements({ E: -0.5, l: 1 });
    expect(circ.bound).toBe(true);
    expect(circ.e).toBe(0);
    expect(circ.rMin).toBeCloseTo(1, 12);
  });

  it('∂W/∂ℓ = const: the angle from r₋ to r₊ is π, so the orbit closes', () => {
    for (const [E, l] of [
      [-0.3, 1],
      [-0.5, 0.5],
      [-0.05, 0.2],
      [-1.2, 0.6],
    ]) {
      const Q = quadrature({ E, l })!;
      expect(Q.dphi).toBeCloseTo(Math.PI, 9);
    }
  });

  it('the numerically built orbit lies on the conic r = ℓ²/(1 + e cos φ)', () => {
    const Q = quadrature({ E: -0.3, l: 1 })!;
    let worst = 0;
    for (let j = 0; j < Q.r.length; j += 7) worst = Math.max(worst, Math.abs(Q.r[j] - conicRadius(Q.phi[j], -0.3, 1)));
    expect(worst).toBeLessThan(1e-5);
    const pts = orbitPoints(Q, 2);
    const [x, y] = pts[pts.length - 1];
    expect(Math.hypot(x, y)).toBeCloseTo(Q.el.rMin, 9);
  });

  it('∂W/∂E gives the period 2πa^{3/2} (Kepler III, m = k = 1)', () => {
    for (const [E, l] of [
      [-0.3, 1],
      [-0.5, 0.5],
      [-0.1, 1.5],
    ]) {
      const Q = quadrature({ E, l })!;
      expect(Q.period).toBeCloseTo(closedForm({ E, l }).period, 9);
    }
  });

  it('radial action J_r = 1/√(−2E) − ℓ, so J_r + ℓ depends on E only', () => {
    const a = quadrature({ E: -0.5, l: 0.5 })!;
    expect(a.Jr).toBeCloseTo(0.5, 9);
    const b = quadrature({ E: -0.3, l: 1 })!;
    expect(b.Jr).toBeCloseTo(1 / Math.sqrt(0.6) - 1, 9);
    // ∂J_r/∂E = T/2π
    const dE = 1e-5;
    const dJ = (quadrature({ E: -0.3 + dE, l: 1 })!.Jr - quadrature({ E: -0.3 - dE, l: 1 })!.Jr) / (2 * dE);
    expect(dJ).toBeCloseTo(b.period / (2 * Math.PI), 6);
  });

  it('a λ/r² term keeps the period but makes the orbit precess: Δφ = πℓ/√(ℓ² + 2λ)', () => {
    const q = { E: -0.3, l: 1, lam: 0.1 };
    const Q = quadrature(q)!;
    expect(Q.dphi).toBeCloseTo(Math.PI / Math.sqrt(1.2), 9);
    expect(Q.dphi).toBeCloseTo(closedForm(q).dphi, 9);
    expect(Q.period).toBeCloseTo(2 * Math.PI * (1 / 0.6) ** 1.5, 9);
    expect(Q.Jr).toBeCloseTo(closedForm(q).Jr, 9);
  });

  it('the inverted time table agrees with Kepler’s equation', () => {
    const q = { E: -0.3, l: 1 };
    const Q = quadrature(q)!;
    const { a, e } = Q.el;
    for (const f of [0.1, 0.25, 0.5, 0.8]) {
      const s = stateAt(Q, f);
      const U = solveKepler(2 * Math.PI * f, e);
      expect(s.r).toBeCloseTo(a * (1 - e * Math.cos(U)), 4);
      const phi = trueFromEccentric(U, e);
      expect(s.phi).toBeCloseTo(phi < 0 ? phi + 2 * Math.PI : phi, 4);
    }
    expect(stateAt(Q, 0.5).r).toBeCloseTo(Q.el.rMax, 9);
  });

  it('solveKepler inverts U − e sin U', () => {
    for (const e of [0, 0.3, 0.9, 0.99]) {
      const U = solveKepler(2, e);
      expect(U - e * Math.sin(U)).toBeCloseTo(2, 12);
    }
  });
});
