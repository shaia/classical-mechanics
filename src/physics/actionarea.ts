/**
 * Lesson 10.5: action–angle variables from the Hamilton–Jacobi reduced action W(q, J).
 *
 * Four one-dimensional systems with m = 1 and H = p²/2 + V(q):
 *   - `osc`      the unit oscillator V = q²/2 (ω = 1),
 *   - `box`      a particle between hard walls at q = ±1 (length L = 2),
 *   - `quartic`  V = q⁴/4,
 *   - `pendulum` V = 1 − cos q (g = ℓ = 1); libration for E < 2, rotation for E > 2.
 *
 * Every quantity is computed two ways: by quadrature or by integrating Hamilton's equations,
 * and (where it exists) in closed form, so the tests can compare them. The action is
 * J = (1/2π)∮p dq, the frequency ω = dE/dJ, and the angle w = ∂W/∂J = ω·∂W/∂E = ω·(time of
 * flight along the orbit), measured from q = 0 with p > 0.
 */
import type { PhasePoint } from './hamiltonian';

export type ActionSystem = 'osc' | 'box' | 'quartic' | 'pendulum';

/** The pendulum separatrix energy (V at the top, q = ±π). */
export const SEPARATRIX = 2;

/** Potential energy V(q). The box returns 0 inside and Infinity outside. */
export function potential(sys: ActionSystem, q: number): number {
  switch (sys) {
    case 'osc':
      return (q * q) / 2;
    case 'box':
      return Math.abs(q) <= 1 ? 0 : Infinity;
    case 'quartic':
      return q ** 4 / 4;
    case 'pendulum':
      return 1 - Math.cos(q);
  }
}

/** Force −dV/dq (the box walls act only through reflection). */
export function force(sys: ActionSystem, q: number): number {
  switch (sys) {
    case 'osc':
      return -q;
    case 'box':
      return 0;
    case 'quartic':
      return -(q ** 3);
    case 'pendulum':
      return -Math.sin(q);
  }
}

export const energy = (sys: ActionSystem, s: PhasePoint) => (s.p * s.p) / 2 + potential(sys, s.q);

/** True when the orbit at energy E goes all the way round (pendulum above the separatrix). */
export const rotates = (sys: ActionSystem, E: number) => sys === 'pendulum' && E > SEPARATRIX;

/**
 * Right turning point q₊ of the symmetric well at energy E (the orbit spans −q₊ ≤ q ≤ q₊), or
 * null for a rotation.
 */
export function turningPoint(sys: ActionSystem, E: number): number | null {
  switch (sys) {
    case 'osc':
      return Math.sqrt(2 * E);
    case 'box':
      return 1;
    case 'quartic':
      return (4 * E) ** 0.25;
    case 'pendulum':
      return E >= SEPARATRIX ? (E === SEPARATRIX ? Math.PI : null) : 2 * Math.asin(Math.sqrt(E / 2));
  }
}

/** |p| on the orbit of energy E at position q (0 outside the allowed region). */
export function momentum(sys: ActionSystem, E: number, q: number): number {
  const k = 2 * (E - potential(sys, q));
  return k > 0 ? Math.sqrt(k) : 0;
}

/* ---------- quadrature ---------- */

const GL = [
  [-0.906179845938664, 0.236926885056189],
  [-0.538469310105683, 0.478628670499366],
  [0, 0.568888888888889],
  [0.538469310105683, 0.478628670499366],
  [0.906179845938664, 0.236926885056189],
];

/** Composite 5-point Gauss–Legendre rule on [a, b]; it never evaluates f at the end points. */
export function gauss(f: (x: number) => number, a: number, b: number, panels = 64): number {
  const h = (b - a) / panels;
  let sum = 0;
  for (let i = 0; i < panels; i++) {
    const mid = a + (i + 0.5) * h;
    for (const [x, w] of GL) sum += w * f(mid + (x * h) / 2);
  }
  return (sum * h) / 2;
}

/**
 * Time of flight from q = 0 to q along the branch p > 0, t(q) = ∫₀^q dq′/p = ∂W/∂E.
 * In a well the substitution q′ = q₊ sin φ removes the inverse square root at the turning point,
 * because E − V(q₊ sin φ) vanishes like cos²φ there.
 */
export function flightTime(sys: ActionSystem, E: number, q: number): number {
  const top = turningPoint(sys, E);
  if (top === null) return gauss(x => 1 / momentum(sys, E, x), 0, q, 96);
  const u = Math.max(-1, Math.min(1, q / top));
  const g = (phi: number) => {
    const c = Math.cos(phi);
    const k = 2 * (E - potential(sys, top * Math.sin(phi)));
    return k > 0 ? (top * c) / Math.sqrt(k) : 0;
  };
  return gauss(g, 0, Math.asin(u));
}

/**
 * The action J = (1/2π)∮p dq by quadrature. In a well the orbit is closed and symmetric, so
 * J = (2/π)∫₀^{q₊} p dq. For a rotation the "loop" is one turn, q from −π to π, on the branch
 * p > 0: J = (1/2π)∫ p dq, the area between the curve and the axis over one turn, divided by 2π.
 */
export function action(sys: ActionSystem, E: number): number {
  const top = turningPoint(sys, E);
  if (top === null) return gauss(q => momentum(sys, E, q), 0, Math.PI, 96) / Math.PI;
  const f = (phi: number) => momentum(sys, E, top * Math.sin(phi)) * top * Math.cos(phi);
  return (2 / Math.PI) * gauss(f, 0, Math.PI / 2);
}

/** Period by quadrature: four quarter flights in a well, one full turn for a rotation. */
export function periodQuadrature(sys: ActionSystem, E: number): number {
  const top = turningPoint(sys, E);
  if (top === null) return 2 * flightTime(sys, E, Math.PI);
  if (sys === 'pendulum' && E >= SEPARATRIX) return Infinity;
  return 4 * flightTime(sys, E, top);
}

/**
 * ω = dE/dJ by a central difference of the quadrature action. For the pendulum the step is kept
 * on one side of the separatrix, where J jumps.
 */
export function frequency(sys: ActionSystem, E: number): number {
  let h = Math.max(1e-5, 1e-4 * E);
  if (sys === 'pendulum') {
    const gap = Math.abs(E - SEPARATRIX);
    if (gap < 1e-9) return 0;
    h = Math.min(h, gap / 10);
  }
  h = Math.min(h, E / 2);
  return (2 * h) / (action(sys, E + h) - action(sys, E - h));
}

/* ---------- closed forms ---------- */

/** Complete elliptic integrals K(k) and E(k) (modulus k) by the arithmetic–geometric mean. */
export function elliptic(k: number): { K: number; E: number } {
  let a = 1;
  let b = Math.sqrt(1 - k * k);
  let c = k;
  let sum = (c * c) / 2;
  let pow = 0.5;
  for (let i = 0; i < 40 && Math.abs(c) > 1e-16; i++) {
    const an = (a + b) / 2;
    c = (a - b) / 2;
    b = Math.sqrt(a * b);
    a = an;
    pow *= 2;
    sum += pow * c * c;
  }
  const K = Math.PI / (2 * a);
  return { K, E: K * (1 - sum) };
}

/** ∫₀¹√(1−u⁴)du, the constant of the quartic action J = (4I/π)E^{3/4}. */
export const QUARTIC_I = 0.8740191847640399;

/** Closed-form J(E) and T(E) for each system. */
export function exact(sys: ActionSystem, E: number): { J: number; T: number } {
  switch (sys) {
    case 'osc':
      return { J: E, T: 2 * Math.PI };
    case 'box': {
      const v = Math.sqrt(2 * E);
      return { J: (2 * v) / Math.PI, T: 4 / v };
    }
    case 'quartic':
      return { J: ((4 * QUARTIC_I) / Math.PI) * E ** 0.75, T: 6 * QUARTIC_I * E ** -0.25 };
    case 'pendulum': {
      if (E < SEPARATRIX) {
        const k = Math.sqrt(E / 2);
        const { K, E: Ek } = elliptic(k);
        return { J: (8 / Math.PI) * (Ek - (1 - k * k) * K), T: 4 * K };
      }
      if (E === SEPARATRIX) return { J: 8 / Math.PI, T: Infinity };
      const kappa = Math.sqrt(2 / E);
      const { K, E: Ek } = elliptic(kappa);
      return { J: (4 / (Math.PI * kappa)) * Ek, T: 2 * kappa * K };
    }
  }
}

/* ---------- Hamilton's equations ---------- */

/** One RK4 step of q̇ = p, ṗ = −V′(q); for the box, free flight with elastic reflection at q = ±1. */
export function advance(sys: ActionSystem, s: PhasePoint, dt: number): PhasePoint {
  if (sys === 'box') {
    let q = s.q + s.p * dt;
    let p = s.p;
    while (Math.abs(q) > 1) {
      q = Math.sign(q) * 2 - q;
      p = -p;
    }
    return { q, p };
  }
  const d = (x: PhasePoint) => ({ q: x.p, p: force(sys, x.q) });
  const k1 = d(s);
  const k2 = d({ q: s.q + (dt / 2) * k1.q, p: s.p + (dt / 2) * k1.p });
  const k3 = d({ q: s.q + (dt / 2) * k2.q, p: s.p + (dt / 2) * k2.p });
  const k4 = d({ q: s.q + dt * k3.q, p: s.p + dt * k3.p });
  return {
    q: s.q + (dt / 6) * (k1.q + 2 * k2.q + 2 * k3.q + k4.q),
    p: s.p + (dt / 6) * (k1.p + 2 * k2.p + 2 * k3.p + k4.p),
  };
}

/** The start used throughout: the bottom of the well, q = 0, moving right with p = √(2E). */
export const start = (E: number): PhasePoint => ({ q: 0, p: Math.sqrt(2 * E) });

/** Samples (t, q, p) of the motion from `start(E)` with step dt up to tMax. */
export function motion(sys: ActionSystem, E: number, tMax: number, dt = 0.005): { t: number; s: PhasePoint }[] {
  const n = Math.ceil(tMax / dt);
  const out = [{ t: 0, s: start(E) }];
  let s = out[0].s;
  for (let i = 1; i <= n; i++) {
    s = advance(sys, s, dt);
    out.push({ t: i * dt, s });
  }
  return out;
}

/**
 * Period measured from Hamilton's equations: the time at which the motion first returns to
 * q = 0 moving right (a well) or reaches q = 2π (a rotation). The crossing is located inside the
 * last step by a Newton correction with q̇ = p. Returns Infinity on the separatrix, where the
 * motion only approaches the top, and if no crossing occurs before tMax.
 */
export function periodNumeric(sys: ActionSystem, E: number, dt = 0.002, tMax = 200): number {
  if (sys === 'pendulum' && E === SEPARATRIX) return Infinity;
  let s = start(E);
  const goal = rotates(sys, E) ? 2 * Math.PI : 0;
  let t = 0;
  let armed = false;
  for (let i = 0; i < Math.ceil(tMax / dt); i++) {
    const next = advance(sys, s, dt);
    t += dt;
    if (goal === 0) {
      if (next.q < 0) armed = true;
      if (armed && s.q < 0 && next.q >= 0 && next.p > 0) return t - next.q / next.p;
    } else if (next.q >= goal) return t - (next.q - goal) / next.p;
    s = next;
  }
  return Infinity;
}

/** Wrap an angle into [0, 2π). */
export const wrap2pi = (a: number) => a - 2 * Math.PI * Math.floor(a / (2 * Math.PI));

/** Wrap a pendulum angle into (−π, π]. */
export const wrapPi = (a: number) => {
  const b = wrap2pi(a + Math.PI) - Math.PI;
  return b === -Math.PI ? Math.PI : b;
};

/**
 * The angle variable w = ∂W/∂J of the state s on the orbit of energy E, in [0, 2π), computed
 * from the state alone: w = ω·t(q) on the branch p ≥ 0 and w = π − ω·t(q) on p < 0 in a well;
 * w = ω·t(q mod 2π) for a rotation. It equals ωt along the motion that starts at `start(E)`.
 */
export function angleOf(sys: ActionSystem, E: number, s: PhasePoint, omega = frequency(sys, E)): number {
  if (rotates(sys, E)) {
    const q = wrapPi(s.q);
    return wrap2pi(omega * flightTime(sys, E, q));
  }
  const t = flightTime(sys, E, s.q);
  return wrap2pi(s.p >= 0 ? omega * t : Math.PI - omega * t);
}
