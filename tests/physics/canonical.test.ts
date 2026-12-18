import { describe, expect, it } from 'vitest';
import {
  actionK,
  areaRatio,
  bracketQP,
  circleScale,
  det,
  divergence,
  equilibrium,
  fieldBlob,
  forcedH,
  fromActionAngle,
  generating,
  generatingResidual,
  jacobian,
  lieDet,
  lieMap,
  linearMaps,
  oscH,
  oscMotion,
  scalingCheck,
  symplecticDefect,
  systemField,
  toActionAngle,
  twoPairMap,
  type GeneratingKind,
} from '../../src/physics/canonical';
import { generators } from '../../src/physics/hamiltonian';

describe('canonical transformations (chapter 9)', () => {
  it('scaling is canonical only when ab = 1, and √(mω) makes the ellipse a circle', () => {
    const o = { m: 2, w: 3 };
    const s = { q: 0.4, p: -1.1 };
    for (const [a, b] of [[2, 0.5], [0.3, 1 / 0.3]]) {
      const c = scalingCheck(o, a, b, s);
      expect(c.bracket).toBeCloseTo(1, 12);
      expect(c.Qdot).toBeCloseTo(c.KP, 12);
    }
    const bad = scalingCheck(o, 2, 2, s);
    expect(bad.Qdot / bad.KP).toBeCloseTo(4, 12);
    const a = circleScale(o);
    const E = oscH(o, s);
    expect((a * s.q) ** 2 + (s.p / a) ** 2).toBeCloseTo((2 * E) / o.w, 12);
    const later = oscMotion(o, s, 1.7);
    expect(oscH(o, later)).toBeCloseTo(E, 12);
  });

  it('the symplectic condition: det = 1 in one pair, more than volume in two', () => {
    expect(symplecticDefect(linearMaps.shear.M(1.3))).toBeLessThan(1e-12);
    expect(symplecticDefect(linearMaps.rotation.M(0.8))).toBeLessThan(1e-12);
    expect(symplecticDefect(linearMaps.squeeze.M(2.5))).toBeLessThan(1e-12);
    expect(det(linearMaps.lesson.M(5))).toBeCloseTo(1, 12);
    expect(symplecticDefect(linearMaps.lesson.M(5))).toBeLessThan(1e-12);
    expect(det(linearMaps.lesson.M(4))).toBeCloseTo(2, 12);
    expect(det(linearMaps.stretch.M(1.5))).toBeCloseTo(2.25, 12);
    const pairs = twoPairMap('pairs', 2);
    const swap = twoPairMap('swap', 2);
    expect(det(pairs)).toBeCloseTo(1, 12);
    expect(det(swap)).toBeCloseTo(1, 12);
    expect(symplecticDefect(pairs)).toBeLessThan(1e-12);
    expect(symplecticDefect(swap)).toBeCloseTo(3, 12);
  });

  it('every generating function gives a canonical map that satisfies its own relations', () => {
    const s = { q: 0.7, p: 1.3 };
    for (const kind of Object.keys(generating) as GeneratingKind[]) {
      const x = 0.6;
      const [r1, r2] = generatingResidual(kind, s, x);
      expect(Math.abs(r1)).toBeLessThan(1e-6);
      expect(Math.abs(r2)).toBeLessThan(1e-6);
      expect(bracketQP(T => generating[kind].map(T, x), s)).toBeCloseTo(1, 6);
    }
    const aa = generating.actionangle.map({ q: 1, p: 1 }, 0);
    expect(aa.q).toBeCloseTo(Math.PI / 4, 12);
    expect(aa.p).toBeCloseTo(1, 12);
    expect(generating.shear.map({ q: 1, p: 0.5 }, 2).q).toBeCloseTo(2, 12);
  });

  it('the cut Lie series is canonical only to its order; the full flow exactly', () => {
    const s = { q: 1, p: 0 };
    expect(lieDet('rotate', s, 0.5, 1)).toBeCloseTo(1.25, 6);
    expect(lieDet('rotate', s, 0.5, Infinity)).toBeCloseTo(1, 6);
    const two = lieDet('rotate', s, 0.1, 2) - 1;
    expect(Math.abs(two)).toBeLessThan(1e-4);
    const exact = generators.squeeze.flow({ q: 1.2, p: 0.4 }, 0.3);
    const series = lieMap('squeeze', { q: 1.2, p: 0.4 }, 0.3, 12);
    expect(series.q).toBeCloseTo(exact.q, 10);
    expect(series.p).toBeCloseTo(exact.p, 10);
    expect(lieMap('shiftq', s, 0.7, 1).q).toBeCloseTo(1.7, 12);
  });

  it('Liouville: Hamiltonian flows keep blob area, friction shrinks it like e^{−γt}', () => {
    const s = { q: 0.3, p: -0.2 };
    expect(divergence(systemField('pendulum'), s)).toBeCloseTo(0, 8);
    expect(divergence(systemField('oscillator', 0.4), s)).toBeCloseTo(-0.4, 8);
    const ham = fieldBlob(systemField('pendulum'), { q: 1, p: 0.5 }, 0.3, 5);
    expect(areaRatio(ham, 0.3)).toBeCloseTo(1, 2);
    const damped = fieldBlob(systemField('oscillator', 0.3), { q: 1, p: 0 }, 0.3, 4);
    expect(areaRatio(damped, 0.3)).toBeCloseTo(Math.exp(-1.2), 2);
  });

  it('shift plus action-angle variables make the forced oscillator trivial', () => {
    const o = { m: 1.5, w: 2, F: 3 };
    expect(equilibrium(o)).toBeCloseTo(0.5, 12);
    const s = { q: 1.1, p: -0.7 };
    const a = toActionAngle(o, s);
    const back = fromActionAngle(o, a);
    expect(back.q).toBeCloseTo(s.q, 12);
    expect(back.p).toBeCloseTo(s.p, 12);
    expect(actionK(o, a)).toBeCloseTo(forcedH(o, s), 12);
    expect(det(jacobian(z => toActionAngle(o, z), s))).toBeCloseTo(1, 6);
    // Q advances by ωt and P stays fixed along the true motion
    const x0 = { q: s.q - equilibrium(o), p: s.p };
    const x = oscMotion(o, x0, 0.9);
    const later = toActionAngle(o, { q: x.q + equilibrium(o), p: x.p });
    expect(later.p).toBeCloseTo(a.p, 12);
    const turn = (((later.q - a.q - o.w * 0.9) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
    expect(turn).toBeCloseTo(0, 10);
  });
});
