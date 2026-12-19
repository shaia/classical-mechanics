import { describe, expect, it } from 'vitest';
import {
  TAU,
  angles,
  circleDistance,
  circleGaps,
  closure,
  convergents,
  crossings,
  distinctPoints,
  exactFraction,
  firstReturn,
  frequencies,
  gapKinds,
  henonHeilesGrad,
  henonHeilesV,
  HENON_HEILES_ESCAPE,
  keplerFrequencyRatio,
  lissajous,
  minGap,
  nearestRational,
  precessionPerTurn,
  sectionPoints,
  torusSegments,
  wrapAngle,
} from '../../src/physics/torus';

const golden = (Math.sqrt(5) - 1) / 2;

describe('motion on an invariant torus (lesson 10.6)', () => {
  it('advances both angles uniformly and matches the Lissajous coordinates', () => {
    const a = angles(0.618, 5, 0.3);
    expect(a.th1).toBeCloseTo(5, 12);
    expect(a.th2).toBeCloseTo(0.618 * 5 + 0.3, 12);
    const b = angles(1.7, 40);
    expect(b.th1).toBeCloseTo(40 - 6 * TAU, 12);
    expect(b.th2).toBeCloseTo(68 - 10 * TAU, 12);
    const q = lissajous(0.618, 5);
    expect(q.q1).toBeCloseTo(Math.cos(5), 14);
    expect(q.q2).toBeCloseTo(Math.cos(0.618 * 5), 14);
    expect(wrapAngle(-0.5)).toBeCloseTo(TAU - 0.5, 14);
    expect(circleDistance(0.1, TAU - 0.1)).toBeCloseTo(0.2, 12);
  });

  it('closes after q turns of θ₁ exactly when ρ = p/q', () => {
    const half = closure(0.5, 12.6);
    expect(half.fraction).toEqual({ p: 1, q: 2 });
    expect(half.period).toBeCloseTo(2 * TAU, 12);
    expect(half.closed).toBe(true);
    expect(closure(0.5, 12.5).closed).toBe(false);
    expect(closure(2 / 3, 100).fraction).toEqual({ p: 2, q: 3 });
    // a slider value is the exact fraction it represents
    expect(exactFraction(0.618)).toEqual({ p: 309, q: 500 });
    expect(exactFraction(0.619)).toEqual({ p: 619, q: 1000 });
    expect(exactFraction(golden)).toBeNull();
    expect(closure(golden, 1e6).closed).toBe(false);
    // the orbit really returns: θ(2πq) ≡ θ(0)
    const back = angles(3 / 7, 7 * TAU, 0.4);
    expect(circleDistance(back.th1, 0)).toBeLessThan(1e-9);
    expect(circleDistance(back.th2, 0.4)).toBeLessThan(1e-9);
  });

  it('puts q equally spaced points on the section of a resonant torus', () => {
    const pts = sectionPoints(2 / 5, 20 * TAU);
    expect(pts).toHaveLength(21);
    expect(distinctPoints(pts)).toBe(5);
    expect(minGap(pts)).toBeCloseTo(TAU / 5, 9);
    expect(gapKinds(pts)).toBe(1);
    expect(circleGaps([1])).toEqual([TAU]);
    expect(crossings(TAU - 1e-3)).toBe(0);
    expect(crossings(TAU)).toBe(1);
  });

  it('fills the section densely for an irrational ratio, with at most three gap lengths', () => {
    let last = TAU;
    for (const n of [10, 50, 200, 1000]) {
      const pts = sectionPoints(golden, n * TAU);
      expect(distinctPoints(pts)).toBe(n + 1);
      expect(gapKinds(pts)).toBeLessThanOrEqual(3);
      const g = minGap(pts);
      expect(g).toBeLessThan(last);
      // pigeonhole: among n + 1 points two are closer than 2π/n
      expect(g).toBeLessThanOrEqual(TAU / n);
      last = g;
    }
    for (let n = 1; n < 300; n++) expect(gapKinds(sectionPoints(Math.SQRT2, n * TAU, 0.2))).toBeLessThanOrEqual(3);
  });

  it('returns close to the start at the convergent denominators', () => {
    expect(convergents(golden, 7)).toEqual([
      { p: 0, q: 1 },
      { p: 1, q: 1 },
      { p: 1, q: 2 },
      { p: 2, q: 3 },
      { p: 3, q: 5 },
      { p: 5, q: 8 },
      { p: 8, q: 13 },
    ]);
    expect(firstReturn(golden, 0.5)).toBe(8);
    expect(firstReturn(golden, 0.1)).toBe(34);
    expect(nearestRational(0.618, 10)).toEqual({ p: 5, q: 8 });
    expect(nearestRational(0.667, 10)).toEqual({ p: 2, q: 3 });
    expect(nearestRational(1, 10)).toEqual({ p: 1, q: 1 });
  });

  it('draws the orbit on the unrolled torus as straight pieces inside the square', () => {
    for (const [rho, T, phi] of [
      [0.618, 60, 0],
      [1.37, 90, 2],
      [2, 25, 0.5],
    ]) {
      const segs = torusSegments(rho, T, phi);
      let length = 0;
      for (const [a1, a2, b1, b2] of segs) {
        for (const v of [a1, a2, b1, b2]) {
          expect(v).toBeGreaterThanOrEqual(-1e-9);
          expect(v).toBeLessThanOrEqual(TAU + 1e-9);
        }
        expect((b2 - a2) / (b1 - a1)).toBeCloseTo(rho, 9);
        length += b1 - a1;
      }
      expect(length).toBeCloseTo(T, 9);
    }
  });

  it('gives the frequencies of H = J₁² + cJ₂ and the Kepler degeneracy', () => {
    expect(frequencies(1, 3)).toEqual({ w1: 2, w2: 3 });
    // compare with a numerical derivative of H
    const H = (J1: number, J2: number) => J1 * J1 + 3 * J2;
    const h = 1e-6;
    expect((H(1.2 + h, 1) - H(1.2 - h, 1)) / (2 * h)).toBeCloseTo(frequencies(1.2, 3).w1, 6);
    expect(keplerFrequencyRatio(1, 0)).toBe(1);
    // E(J_r, ℓ) = −1/(2(J_r + √(ℓ² + 2β))²): ratio of the numerical derivatives
    const E = (Jr: number, l: number, beta: number) => -1 / (2 * (Jr + Math.sqrt(l * l + 2 * beta)) ** 2);
    const wr = (E(0.5 + h, 1, 0.05) - E(0.5 - h, 1, 0.05)) / (2 * h);
    const wphi = (E(0.5, 1 + h, 0.05) - E(0.5, 1 - h, 0.05)) / (2 * h);
    expect(wphi / wr).toBeCloseTo(keplerFrequencyRatio(1, 0.05), 6);
    expect(precessionPerTurn(1, 0.05)).toBeLessThan(0);
  });

  it('has its Hénon–Heiles saddles at energy 1/6', () => {
    for (const [x, y] of [
      [0, 1],
      [Math.sqrt(3) / 2, -0.5],
      [-Math.sqrt(3) / 2, -0.5],
    ]) {
      const [gx, gy] = henonHeilesGrad(x, y);
      expect(Math.hypot(gx, gy)).toBeLessThan(1e-12);
      expect(henonHeilesV(x, y)).toBeCloseTo(HENON_HEILES_ESCAPE, 12);
    }
    expect(henonHeilesV(0, 0)).toBe(0);
  });
});
