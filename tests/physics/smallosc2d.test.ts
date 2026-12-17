import { describe, expect, it } from 'vitest';
import {
  charPoly2,
  coupledMatrices,
  evaluateNormalMotion2,
  matVec2,
  mInner2,
  quadForm2,
  rayleigh2,
  solveGeneralizedEigen2,
  triatomicState,
  type Mat2,
} from '../../src/physics/smallosc2d';

describe('smallosc2d: generalized eigenproblem, normal coordinates, and triatomic molecule', () => {
  it('solves symmetric coupled oscillators with exact frequencies and M-orthonormality', () => {
    const { M, K } = coupledMatrices(1, 1, 4, 4, 3);
    const res = solveGeneralizedEigen2(M, K);
    expect(res.w2[0]).toBeCloseTo(4, 10);
    expect(res.w2[1]).toBeCloseTo(10, 10);
    expect(res.w[0]).toBeCloseTo(2, 10);
    expect(res.w[1]).toBeCloseTo(Math.sqrt(10), 10);
    expect(res.mDot).toBeCloseTo(0, 10);
    expect(mInner2(M, res.modes[0], res.modes[0])).toBeCloseTo(1, 10);
    expect(mInner2(M, res.modes[1], res.modes[1])).toBeCloseTo(1, 10);
    expect(charPoly2(M, K, res.w2[0])).toBeCloseTo(0, 10);
    expect(charPoly2(M, K, res.w2[1])).toBeCloseTo(0, 10);
  });

  it('satisfies K v = w^2 M v and M-orthogonality even for non-diagonal M and unequal masses', () => {
    const M: Mat2 = [
      [3, 1],
      [1, 2],
    ];
    const K: Mat2 = [
      [7, -2],
      [-2, 5],
    ];
    const res = solveGeneralizedEigen2(M, K);
    for (let i = 0; i < 2; i++) {
      const Kv = matVec2(K, res.modes[i]);
      const w2Mv = matVec2(M, res.modes[i]).map(c => c * res.w2[i]);
      expect(Kv[0]).toBeCloseTo(w2Mv[0], 10);
      expect(Kv[1]).toBeCloseTo(w2Mv[1], 10);
      expect(mInner2(M, res.modes[i], res.modes[i])).toBeCloseTo(1, 10);
      expect(mInner2(K, res.modes[i], res.modes[i])).toBeCloseTo(res.w2[i], 10);
    }
    expect(res.mDot).toBeCloseTo(0, 10);
    // Euclidean dot product is genuinely non-zero when M is non-scalar
    expect(Math.abs(res.euclideanDot)).toBeGreaterThan(0.05);
  });

  it('bounds the Rayleigh quotient between w1^2 and w2^2', () => {
    const { M, K } = coupledMatrices(1, 2.5, 4, 6, 3);
    const res = solveGeneralizedEigen2(M, K);
    let minR = Infinity;
    let maxR = -Infinity;
    for (let i = 0; i < 360; i++) {
      const r = rayleigh2(M, K, (Math.PI * i) / 360);
      minR = Math.min(minR, r);
      maxR = Math.max(maxR, r);
    }
    expect(minR).toBeCloseTo(res.w2[0], 3);
    expect(maxR).toBeCloseTo(res.w2[1], 3);
  });

  it('conserves individual mode energies and total energy in normal coordinate evolution', () => {
    const { M, K } = coupledMatrices(1, 2, 4, 4, 2);
    const eta0: [number, number] = [1, 0];
    const v0: [number, number] = [0, 0.5];
    const s0 = evaluateNormalMotion2(M, K, eta0, v0, 0);
    const expectedTotal = quadForm2(M, v0) + quadForm2(K, eta0);
    expect(s0.totalEnergy).toBeCloseTo(expectedTotal, 10);

    for (const t of [0.3, 1.7, 4.2, 9.5]) {
      const st = evaluateNormalMotion2(M, K, eta0, v0, t);
      expect(st.modeEnergy[0]).toBeCloseTo(s0.modeEnergy[0], 10);
      expect(st.modeEnergy[1]).toBeCloseTo(s0.modeEnergy[1], 10);
      expect(st.totalEnergy).toBeCloseTo(expectedTotal, 10);
      const exactE = quadForm2(M, st.etaDot) + quadForm2(K, st.eta);
      expect(exactE).toBeCloseTo(expectedTotal, 10);
    }
  });

  it('gives exact frequencies and center-of-mass conservation for the free triatomic molecule', () => {
    // M/m = 2, k = 1, m = 1 => w_s = 1, w_a = sqrt(1 + 1) = sqrt(2)
    const sym = triatomicState(2, 'symmetric', 1.2, 1, 1);
    expect(sym.frequencies[0]).toBe(0);
    expect(sym.frequencies[1]).toBeCloseTo(1, 10);
    expect(sym.frequencies[2]).toBeCloseTo(Math.SQRT2, 10);
    expect(sym.x[1]).toBe(0);
    expect(sym.xCm).toBeCloseTo(0, 10);

    const anti = triatomicState(2, 'antisymmetric', 0.9, 1, 1);
    expect(anti.xCm).toBeCloseTo(0, 10);
    expect(anti.x[0]).toBeCloseTo(anti.x[2], 10);

    // Mixed starts at [amp, 0, 0] and preserves x_cm = m*amp / (2m + M)
    const m0 = triatomicState(2, 'mixed', 0, 1, 1, 0.4);
    expect(m0.x[0]).toBeCloseTo(0.4, 10);
    expect(m0.x[1]).toBeCloseTo(0, 10);
    expect(m0.x[2]).toBeCloseTo(0, 10);
    const m1 = triatomicState(2, 'mixed', 3.7, 1, 1, 0.4);
    expect(m1.xCm).toBeCloseTo(m0.xCm, 10);
  });
});
