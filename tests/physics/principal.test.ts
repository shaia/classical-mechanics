import { describe, expect, it } from 'vitest';
import {
  actionIntegral,
  endpointDerivatives,
  energy,
  fan,
  focalEvents,
  launchVelocity,
  motion,
  principalS,
  readout,
  truePath,
  unit,
  type Boundary,
  type Params,
  type SystemKind,
} from '../../src/physics/principal';

const kinds: SystemKind[] = ['free', 'gravity', 'oscillator'];
const params: Params = { m: 2, g: 3, w: 1.5 };
const ends: Boundary[] = [
  { x0: 0, x: 2, T: 4 },
  { x0: 0.5, x: -1, T: 1.3 },
  { x0: -1, x: 1.5, T: 0.7 },
];

describe('principal function (lesson 10.1)', () => {
  it('the true path joins the two events', () => {
    for (const kind of kinds)
      for (const b of ends) {
        const path = truePath(kind, params, b);
        expect(path(0).x).toBeCloseTo(b.x0, 12);
        expect(path(b.T).x).toBeCloseTo(b.x, 10);
      }
  });

  it('the numerical action matches the closed forms', () => {
    for (const kind of kinds)
      for (const b of ends) expect(actionIntegral(kind, params, b)).toBeCloseTo(principalS(kind, params, b), 6);
  });

  it('free particle: S = m(x−x₀)²/2T, the model 10.1-0 with m = 2', () => {
    const b = { x0: 0, x: 2, T: 4 };
    expect(principalS('free', { ...unit, m: 2 }, b)).toBeCloseTo(1, 12);
    expect(endpointDerivatives('free', { ...unit, m: 2 }, b).Sx).toBeCloseTo(1, 6);
  });

  it('oscillator from 0 to 1: S = (ω/2)cot ωT and −∂S/∂T = ω²/2sin²ωT, the model 10.1-1', () => {
    for (const [T, w] of [
      [1, 1],
      [2.5, 0.8],
    ]) {
      const b = { x0: 0, x: 1, T };
      const p = { ...unit, w };
      expect(principalS('oscillator', p, b)).toBeCloseTo(w / (2 * Math.tan(w * T)), 10);
      expect(-endpointDerivatives('oscillator', p, b).ST).toBeCloseTo((w * w) / (2 * Math.sin(w * T) ** 2), 5);
    }
  });

  it('dS = p dx − p₀ dx₀ − E dT along every true path', () => {
    for (const kind of kinds)
      for (const b of ends) {
        const r = readout(kind, params, b);
        expect(r.Sx).toBeCloseTo(r.p, 6);
        expect(r.Sx0).toBeCloseTo(-r.p0, 6);
        expect(-r.ST / r.E).toBeCloseTo(1, 6);
      }
  });

  it('the energy is the same at both ends of the path', () => {
    for (const kind of kinds)
      for (const b of ends) {
        const path = truePath(kind, params, b);
        expect(energy(kind, params, path(0))).toBeCloseTo(energy(kind, params, path(b.T)), 10);
      }
  });

  it('uniform gravity: the closed form and v₀ = (x−x₀)/T + gT/2', () => {
    const b = { x0: 0, x: 0, T: 2 };
    expect(launchVelocity('gravity', unit, b)).toBeCloseTo(1, 12);
    // S = −mg²T³/24 for a path that returns to its start
    expect(principalS('gravity', unit, b)).toBeCloseTo(-8 / 24, 12);
  });

  it('oscillator focal point: every path from x₀ meets at (π/ω, −x₀) and S diverges', () => {
    const x0 = 0.7;
    const paths = fan('oscillator', params, x0, 0.3, 0.5, 3, Math.PI / params.w, 60);
    for (const { points } of paths) expect(points[60].x).toBeCloseTo(-x0, 10);
    expect(focalEvents('oscillator', unit, x0, 6.5)).toEqual([
      { t: Math.PI, x: -x0 },
      { t: 2 * Math.PI, x: x0 },
    ]);
    expect(focalEvents('free', unit, x0, 6.5)).toEqual([]);
    const near = Math.abs(principalS('oscillator', unit, { x0: 0, x: 1, T: Math.PI - 1e-3 }));
    expect(near).toBeGreaterThan(400);
    expect(launchVelocity('oscillator', unit, { x0: 0, x: 1, T: 0 })).toBeNaN();
  });

  it('S is a type-1 generating function: −S maps (x₀, p₀) to (x, p) with unit Jacobian', () => {
    // the map (x₀, p₀) ↦ (x, p) at fixed T must preserve area
    const T = 1.1;
    const flow = (x0: number, p0: number) => {
      const s = motion('oscillator', params, x0, p0 / params.m, T);
      return [s.x, params.m * s.v];
    };
    const h = 1e-5;
    const [ax, ap] = flow(0.4 + h, 1);
    const [bx, bp] = flow(0.4 - h, 1);
    const [cx, cp] = flow(0.4, 1 + h);
    const [dx, dp] = flow(0.4, 1 - h);
    const jac = ((ax - bx) * (cp - dp) - (ap - bp) * (cx - dx)) / (4 * h * h);
    expect(jac).toBeCloseTo(1, 6);
    // and the momenta it generates agree with the path that joins the images
    const [x, p] = flow(0.4, 1);
    const r = readout('oscillator', params, { x0: 0.4, x, T });
    expect(r.p0).toBeCloseTo(1, 8);
    expect(r.p).toBeCloseTo(p, 8);
  });
});
