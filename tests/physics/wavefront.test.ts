import { describe, expect, it } from 'vitest';
import {
  action,
  alpha,
  energy,
  frontCentre,
  frontRadius,
  jacobi,
  momentum,
  pathAt,
  phaseSpeed,
  planeAction,
  pointAction,
  potential,
  probe,
  turningLine,
  unitWave,
  type Wave,
} from '../../src/physics/wavefront';

const waves: Wave[] = [
  unitWave('free', 'plane', 2, Math.PI / 6),
  unitWave('field', 'plane', 2, Math.PI / 3),
  unitWave('field', 'plane', 3, -Math.PI / 4),
  unitWave('free', 'point'),
  unitWave('field', 'point'),
  { sys: 'field', kind: 'point', m: 2, g: 0.5, E: 1, theta: 0 },
];

describe('wavefronts of the Hamilton–Jacobi function (lesson 10.2)', () => {
  it('every solution satisfies S_t + H(r, ∇S) = 0, and |∇S| = √(2m(E − V))', () => {
    for (const w of waves)
      for (const [x, y, t] of [
        [1, 1, 1],
        [-2, 0.5, 2.5],
        [0.3, -1.2, 0.7],
      ]) {
        const r = probe(w, x, y, t, 1e-4);
        expect(r).not.toBeNull();
        expect(Math.abs(r!.residual)).toBeLessThan(1e-6);
        expect(r!.p).toBeCloseTo(r!.local, 6);
        const p = momentum(w, x, y, t)!;
        expect(r!.grad[0]).toBeCloseTo(p[0], 6);
        expect(r!.grad[1]).toBeCloseTo(p[1], 6);
        expect(r!.E).toBeCloseTo(energy(w, x, y, t), 6);
      }
  });

  it('closed forms: the free plane wave α·r − α²t/2m and the point source m r²/2t', () => {
    const w = unitWave('free', 'plane', 2, Math.PI / 6);
    const [ax, ay] = alpha(w);
    expect(Math.hypot(ax, ay)).toBeCloseTo(2, 12);
    expect(action(w, 1, 1, 1)).toBeCloseTo(ax + ay - 2, 12);
    expect(action(unitWave('free', 'point'), 1, 1, 1)).toBeCloseTo(1, 12);
    expect(action(unitWave('free', 'point'), 3, 4, 2)).toBeCloseTo(25 / 4, 12);
    // the 1-D opening model: S = q²/2t gives S_t = −q²/2t² = −H
    const S = (q: number, t: number) => pointAction(1, 0, 0, 0, q, 0, t);
    const h = 1e-5;
    const St = (S(1.5, 2 + h) - S(1.5, 2 - h)) / (2 * h);
    expect(St).toBeCloseTo(-(1.5 * 1.5) / 8, 8);
  });

  it('the field plane wave tends to the free one as g → 0 and is undefined above the turning line', () => {
    const [ax, ay] = [0.7, 1.3];
    expect(planeAction(1, 1e-7, ax, ay, 0.4, 0.9, 1.1)).toBeCloseTo(planeAction(1, 0, ax, ay, 0.4, 0.9, 1.1), 5);
    const w = unitWave('field', 'plane', 2, Math.PI / 2);
    expect(turningLine(w)).toBeCloseTo(2, 12);
    expect(Number.isNaN(action(w, 0, 2.01, 1))).toBe(true);
    expect(probe(w, 0, 2.5, 1)).toBeNull();
    // at the turning line the vertical momentum is zero
    expect(momentum(w, 0, 2, 1)![1]).toBeCloseTo(0, 12);
    expect(turningLine(unitWave('free', 'plane'))).toBe(Infinity);
  });

  it("Jacobi's theorem: ∂S/∂α (plane) and −∂S/∂r₀ (point) stay fixed along the motion", () => {
    for (const w of waves) {
      const [x, y, t] = [0.5, -0.4, 1.2];
      const b0 = jacobi(w, x, y, t);
      for (const s of [0.4, 1.9, 2.6]) {
        const r = pathAt(w, x, y, t, s)!;
        const b = jacobi(w, r[0], r[1], s);
        expect(b[0]).toBeCloseTo(b0[0], 5);
        expect(b[1]).toBeCloseTo(b0[1], 5);
      }
    }
    // the free plane wave: β = r − αt/m, the position at t = 0
    const w = unitWave('free', 'plane', 2, Math.PI / 6);
    const [ax, ay] = alpha(w);
    const b = jacobi(w, 1, 1, 1);
    expect(b[0]).toBeCloseTo(1 - ax, 8);
    expect(b[1]).toBeCloseTo(1 - ay, 8);
    // the point source: −∂S/∂r₀ is the initial momentum m(r/t + g t ŷ/2)
    const f = unitWave('field', 'point');
    const c = jacobi(f, 1, 1, 2);
    expect(c[0]).toBeCloseTo(0.5, 8);
    expect(c[1]).toBeCloseTo(0.5 + 1, 8);
  });

  it('paths of the family obey Newton: the momentum along a path is ∇S at each later time', () => {
    for (const w of waves) {
      const [x, y, t] = [-0.6, 0.2, 1.5];
      const s = 2.3;
      const r = pathAt(w, x, y, t, s)!;
      const p0 = momentum(w, x, y, t)!;
      const p1 = momentum(w, r[0], r[1], s)!;
      const g = w.sys === 'field' ? w.g : 0;
      expect(p1[0]).toBeCloseTo(p0[0], 9);
      expect(p1[1]).toBeCloseTo(p0[1] - w.m * g * (s - t), 9);
      // energy is conserved along a path of a time-independent H
      expect(energy(w, r[0], r[1], s)).toBeCloseTo(energy(w, x, y, t), 9);
    }
    // the point source: every path starts at the origin at t = 0
    const r = pathAt(unitWave('field', 'point'), 1.4, -0.3, 2, 0)!;
    expect(r[0]).toBeCloseTo(0, 12);
    expect(r[1]).toBeCloseTo(0, 12);
  });

  it('fronts: circles about (0, g t²/2) for the source, and plane fronts moving at E/|α| = |α|/2m', () => {
    const w = unitWave('field', 'point');
    const t = 1.5;
    const level = action(w, 1, 0.5, t);
    const [cx, cy] = frontCentre(w, t);
    const R = frontRadius(w, level, t);
    expect(Math.hypot(1 - cx, 0.5 - cy)).toBeCloseTo(R, 10);
    for (const phi of [0.3, 2, 4]) expect(action(w, cx + R * Math.cos(phi), cy + R * Math.sin(phi), t)).toBeCloseTo(level, 10);
    // the momentum is radial from the centre, so the paths cross the front at right angles
    const p = momentum(w, 1, 0.5, t)!;
    expect(p[0] * (0.5 - cy) - p[1] * (1 - cx)).toBeCloseTo(0, 12);
    const free = unitWave('free', 'plane', 2, 0);
    expect(phaseSpeed(free)).toBeCloseTo(1, 12);
    // the front S = 0 is at x = E t/|α|
    expect(action(free, phaseSpeed(free) * 3, 0.7, 3)).toBeCloseTo(0, 12);
    expect(potential(unitWave('field', 'plane'), 2)).toBe(2);
  });
});
