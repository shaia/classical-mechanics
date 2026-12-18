import { describe, expect, it } from 'vitest';
import {
  bracketField,
  circleBlob,
  adaptiveBlob,
  flowLoop,
  hoopE,
  hoopEquilibrium,
  hoopField,
  hoopH,
  legendreBranches,
  legendreFamily,
  legendreSup,
  observables,
  oscillator,
  poisson,
  polygonArea,
  rk4Path,
  systems,
  trajectory,
  type GeneratorKind,
  type LegendreKind,
  type ObservableKind,
} from '../../src/physics/hamiltonian';

describe('hamiltonian: Legendre transform', () => {
  it('matches the closed forms and returns the velocity as dg/dp', () => {
    for (const kind of ['quadratic', 'quartic', 'relativistic'] as LegendreKind[]) {
      const { g } = legendreFamily[kind];
      for (const p of [-1.5, -0.4, 0.3, 1.2]) {
        const [branch] = legendreBranches(kind, p);
        expect(legendreBranches(kind, p)).toHaveLength(1);
        expect(branch.g).toBeCloseTo(g!(p), 6);
        const h = 1e-5;
        expect((g!(p + h) - g!(p - h)) / (2 * h)).toBeCloseTo(branch.v, 4);
        expect(legendreSup(kind, p).g).toBeCloseTo(g!(p), 3);
      }
    }
  });

  it('gives the relativistic energy sqrt(1+p^2) and three branches for the non-convex case', () => {
    expect(legendreFamily.relativistic.g!(0)).toBe(1);
    expect(legendreBranches('nonconvex', 0.1)).toHaveLength(3);
    expect(legendreBranches('nonconvex', 1)).toHaveLength(1);
    // the supremum picks the largest branch value
    const sup = legendreSup('nonconvex', 0.1).g;
    const best = Math.max(...legendreBranches('nonconvex', 0.1).map(b => b.g));
    expect(sup).toBeCloseTo(best, 3);
  });
});

describe('hamiltonian: rotating hoop', () => {
  it('conserves H while the lab energy E changes', () => {
    const params = { Omega: 2, g: 1 };
    const path = rk4Path(hoopField(params), { q: 0.3, p: 0 }, 0.005, 2000);
    const H = path.map(({ s }) => hoopH(params, s));
    const E = path.map(({ s }) => hoopE(params, s));
    expect(Math.max(...H) - Math.min(...H)).toBeLessThan(1e-8);
    expect(Math.max(...E) - Math.min(...E)).toBeGreaterThan(0.5);
    // H and E differ exactly by Omega^2 sin^2 q
    const { s } = path[700];
    expect(E[700] - H[700]).toBeCloseTo(4 * Math.sin(s.q) ** 2, 10);
  });

  it('finds the off-bottom equilibrium only above the critical speed', () => {
    expect(hoopEquilibrium({ Omega: 0.9, g: 1 })).toBeNull();
    expect(hoopEquilibrium({ Omega: Math.SQRT2, g: 1 })).toBeCloseTo(Math.PI / 3, 10);
    const q = hoopEquilibrium({ Omega: 2, g: 1 })!;
    expect(hoopField({ Omega: 2, g: 1 })({ q, p: 0 }).p).toBeCloseTo(0, 12);
  });
});

describe('hamiltonian: integrators', () => {
  it('explicit Euler multiplies oscillator energy by 1+dt^2 per step; symplectic methods stay bounded', () => {
    const sys = systems.oscillator;
    const dt = 0.1;
    const euler = trajectory(sys, { q: 1, p: 0 }, dt, 100, 'euler');
    expect(sys.H(euler[100])).toBeCloseTo(0.5 * (1 + dt * dt) ** 100, 8);
    for (const method of ['symplectic', 'leapfrog'] as const) {
      const path = trajectory(sys, { q: 1, p: 0 }, dt, 5000, method);
      const err = Math.max(...path.map(s => Math.abs(sys.H(s) - 0.5)));
      expect(err).toBeLessThan(method === 'symplectic' ? 0.06 : 0.002);
    }
  });

  it('leapfrog and RK4 follow the exact oscillator', () => {
    const exact = oscillator({ q: 1, p: 0.5 }, 3, 1);
    for (const method of ['leapfrog', 'rk4'] as const) {
      const end = trajectory(systems.oscillator, { q: 1, p: 0.5 }, 0.001, 3000, method)[3000];
      expect(end.q).toBeCloseTo(exact.q, 5);
      expect(end.p).toBeCloseTo(exact.p, 5);
    }
  });
});

describe('hamiltonian: phase-space flow', () => {
  it('preserves the area of a blob for every system, even after long stretching', () => {
    const area = Math.PI * 0.3 ** 2;
    expect(polygonArea(adaptiveBlob(systems.oscillator, { q: 1, p: 0 }, 0.3, 0))).toBeCloseTo(area, 2);
    for (const kind of ['oscillator', 'pendulum', 'doublewell'] as const) {
      for (const t of [2.5, 8]) {
        const later = adaptiveBlob(systems[kind], { q: 1, p: 0 }, 0.3, t);
        expect(polygonArea(later) / area).toBeCloseTo(1, 1);
      }
    }
    expect(polygonArea(circleBlob({ q: 0, p: 0 }, 1, 400))).toBeCloseTo(Math.PI, 3);
  });
});

describe('hamiltonian: Poisson brackets', () => {
  it('is antisymmetric and gives the canonical bracket', () => {
    const s = { q: 0.7, p: -1.3 };
    expect(poisson('shiftp', 'shiftq', s)).toBe(1); // {q, p} = 1
    const kinds = Object.keys({ drift: 0, kick: 0, squeeze: 0, rotate: 0 }) as GeneratorKind[];
    for (const a of kinds) for (const b of kinds) expect(poisson(a, b, s)).toBeCloseTo(-poisson(b, a, s), 12);
    expect(poisson('drift', 'kick', s)).toBeCloseTo(-s.q * s.p, 12);
  });

  it('a drift-kick loop moves a point by eps^2 times the field of {B, A}', () => {
    const start = { q: 0.8, p: 0.5 };
    const eps = 1e-3;
    const end = flowLoop('drift', 'kick', start, eps)[4];
    const X = bracketField('drift', 'kick', start);
    expect((end.q - start.q) / eps ** 2).toBeCloseTo(X.q, 2);
    expect((end.p - start.p) / eps ** 2).toBeCloseTo(X.p, 2);
    // {kick, drift} = qp generates the squeeze (q, -p)
    expect(X.q).toBeCloseTo(start.q, 4);
    expect(X.p).toBeCloseTo(-start.p, 4);
    // commuting flows close the loop exactly
    const closed = flowLoop('shiftq', 'shiftp', start, 0.3)[4];
    expect(closed.q).toBeCloseTo(start.q, 12);
    expect(closed.p).toBeCloseTo(start.p, 12);
  });
});

describe('hamiltonian: total time derivative', () => {
  it('df/dt = {f,H} + partial f for every observable', () => {
    const s0 = { q: 0.9, p: 0.4 };
    for (const w of [0, 0.7, 1.6]) {
      for (const kind of Object.keys(observables) as ObservableKind[]) {
        const { f, bracket, partial } = observables[kind];
        for (const t of [0.3, 1.1, 2.4]) {
          const h = 1e-5;
          const numeric = (f(oscillator(s0, t + h, w), t + h, w) - f(oscillator(s0, t - h, w), t - h, w)) / (2 * h);
          const s = oscillator(s0, t, w);
          expect(bracket(s, t, w) + partial(s, t, w)).toBeCloseTo(numeric, 5);
        }
      }
    }
  });

  it('keeps the initial position and, for the free particle, the boost charge', () => {
    const s0 = { q: 0.9, p: 0.4 };
    for (const t of [0.5, 2, 5]) {
      expect(observables.initial.f(oscillator(s0, t, 1.3), t, 1.3)).toBeCloseTo(0.9, 10);
      expect(observables.galilean.f(oscillator(s0, t, 0), t, 0)).toBeCloseTo(0.9, 10);
      expect(observables.galilean.f(oscillator(s0, t, 1), t, 1)).not.toBeCloseTo(0.9, 2);
    }
  });
});
