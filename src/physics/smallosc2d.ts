/**
 * Pure physics models for 2-DOF small oscillations (generalized eigenvalue problem,
 * M-orthogonality, normal coordinates) and 3-DOF symmetric linear triatomic molecule.
 */

export type Vec2 = [number, number];
export type Mat2 = [[number, number], [number, number]];

export interface Eigen2D {
  /** Sorted squared angular frequencies: w2[0] <= w2[1] */
  w2: [number, number];
  /** Angular frequencies [rad/s] */
  w: [number, number];
  /** M-orthonormal mode vectors: v_i^T M v_j = delta_ij */
  modes: [Vec2, Vec2];
  /** Euclidean dot product v_1 . v_2 (non-zero in general when M != c I) */
  euclideanDot: number;
  /** M-inner product v_1^T M v_2 (should be ~0) */
  mDot: number;
}

export function dot2(a: Vec2, b: Vec2): number {
  return a[0] * b[0] + a[1] * b[1];
}

export function matVec2(A: Mat2, v: Vec2): Vec2 {
  return [A[0][0] * v[0] + A[0][1] * v[1], A[1][0] * v[0] + A[1][1] * v[1]];
}

export function quadForm2(A: Mat2, v: Vec2): number {
  return 0.5 * dot2(v, matVec2(A, v));
}

export function det2(A: Mat2): number {
  return A[0][0] * A[1][1] - A[0][1] * A[1][0];
}

export function mInner2(M: Mat2, u: Vec2, v: Vec2): number {
  return dot2(u, matVec2(M, v));
}

/** Characteristic polynomial P(lambda) = det(K - lambda M). */
export function charPoly2(M: Mat2, K: Mat2, lambda: number): number {
  const a00 = K[0][0] - lambda * M[0][0];
  const a01 = K[0][1] - lambda * M[0][1];
  const a10 = K[1][0] - lambda * M[1][0];
  const a11 = K[1][1] - lambda * M[1][1];
  return a00 * a11 - a01 * a10;
}

/** Rayleigh quotient R(theta) = (u^T K u) / (u^T M u) for u = (cos theta, sin theta). */
export function rayleigh2(M: Mat2, K: Mat2, theta: number): number {
  const u: Vec2 = [Math.cos(theta), Math.sin(theta)];
  const denom = mInner2(M, u, u);
  return mInner2(K, u, u) / denom;
}

/**
 * Exact solver for the symmetric 2x2 generalized eigenvalue problem K v = lambda M v,
 * assuming M is symmetric positive-definite and K is symmetric positive-semidefinite.
 * Returns M-orthonormal eigenvectors sorted so w2[0] <= w2[1].
 */
export function solveGeneralizedEigen2(M: Mat2, K: Mat2): Eigen2D {
  // Cholesky factorization M = L L^T
  const l00 = Math.sqrt(Math.max(1e-15, M[0][0]));
  const l10 = M[1][0] / l00;
  const l11 = Math.sqrt(Math.max(1e-15, M[1][1] - l10 * l10));

  // L^{-1} = [[1/l00, 0], [-l10/(l00*l11), 1/l11]]
  const i00 = 1 / l00;
  const i10 = -l10 / (l00 * l11);
  const i11 = 1 / l11;

  // Symmetric matrix A = L^{-1} K L^{-T}
  // First compute B = L^{-1} K
  const b00 = i00 * K[0][0];
  const b01 = i00 * K[0][1];
  const b10 = i10 * K[0][0] + i11 * K[1][0];
  const b11 = i10 * K[0][1] + i11 * K[1][1];

  // A = B L^{-T}
  const a00 = b00 * i00;
  const a01 = b00 * i10 + b01 * i11;
  const a11 = b10 * i10 + b11 * i11;

  // Eigenvalues of 2x2 symmetric matrix [[a00, a01], [a01, a11]]
  const halfTr = 0.5 * (a00 + a11);
  const halfDiff = 0.5 * (a00 - a11);
  const rad = Math.hypot(halfDiff, a01);
  const lam1 = Math.max(0, halfTr - rad);
  const lam2 = Math.max(0, halfTr + rad);

  // Orthonormal eigenvectors of A
  let u1: Vec2;
  if (Math.abs(a01) < 1e-13 && Math.abs(halfDiff) < 1e-13) {
    u1 = [Math.SQRT1_2, Math.SQRT1_2];
  } else {
    const angle = 0.5 * Math.atan2(2 * a01, a00 - a11);
    // eigvec for halfTr + rad is (cos angle, sin angle); for halfTr - rad is (-sin angle, cos angle)
    u1 = [-Math.sin(angle), Math.cos(angle)];
  }
  const u2: Vec2 = [-u1[1], u1[0]];

  // Transform back: v = L^{-T} u = [i00*u0 + i10*u1, i11*u1]
  const mapBack = (u: Vec2): Vec2 => {
    const v: Vec2 = [i00 * u[0] + i10 * u[1], i11 * u[1]];
    // Canonical sign: first non-tiny component positive
    if (v[0] < -1e-12 || (Math.abs(v[0]) <= 1e-12 && v[1] < 0)) {
      return [-v[0], -v[1]];
    }
    return v;
  };

  const v1 = mapBack(u1);
  const v2 = mapBack(u2);

  return {
    w2: [lam1, lam2],
    w: [Math.sqrt(lam1), Math.sqrt(lam2)],
    modes: [v1, v2],
    euclideanDot: dot2(v1, v2),
    mDot: mInner2(M, v1, v2),
  };
}

/** Standard 2-mass wall-spring-mass-spring-mass-spring-wall matrices. */
export function coupledMatrices(m1: number, m2: number, k1: number, k2: number, kc: number): { M: Mat2; K: Mat2 } {
  return {
    M: [
      [m1, 0],
      [0, m2],
    ],
    K: [
      [k1 + kc, -kc],
      [-kc, k2 + kc],
    ],
  };
}

export interface NormalMotion2D {
  eta: Vec2;
  etaDot: Vec2;
  Q: Vec2;
  QDot: Vec2;
  modeEnergy: [number, number];
  totalEnergy: number;
  /** Individual coordinate kinetic + own-spring share (excluding coupling spring) */
  coordEnergy: [number, number];
}

/**
 * Exact closed-form evolution of M eta'' + K eta = 0 using normal coordinates
 * Q_i(0) = v_i^T M eta0, QDot_i(0) = v_i^T M v0.
 */
export function evaluateNormalMotion2(
  M: Mat2,
  K: Mat2,
  eta0: Vec2,
  v0: Vec2,
  t: number,
  eigen = solveGeneralizedEigen2(M, K),
): NormalMotion2D {
  const [v1, v2] = eigen.modes;
  const [w1, w2] = eigen.w;

  const Q0: Vec2 = [mInner2(M, v1, eta0), mInner2(M, v2, eta0)];
  const Qd0: Vec2 = [mInner2(M, v1, v0), mInner2(M, v2, v0)];

  const evolveOne = (q0: number, qd0: number, w: number): [number, number] => {
    if (w < 1e-12) return [q0 + qd0 * t, qd0];
    const c = Math.cos(w * t);
    const s = Math.sin(w * t);
    return [q0 * c + (qd0 / w) * s, -q0 * w * s + qd0 * c];
  };

  const [Q1, Q1d] = evolveOne(Q0[0], Qd0[0], w1);
  const [Q2, Q2d] = evolveOne(Q0[1], Qd0[1], w2);

  const eta: Vec2 = [Q1 * v1[0] + Q2 * v2[0], Q1 * v1[1] + Q2 * v2[1]];
  const etaDot: Vec2 = [Q1d * v1[0] + Q2d * v2[0], Q1d * v1[1] + Q2d * v2[1]];

  const e1 = 0.5 * (Q1d * Q1d + w1 * w1 * Q1 * Q1);
  const e2 = 0.5 * (Q2d * Q2d + w2 * w2 * Q2 * Q2);

  // Diagonal coordinate share (for diagonal M, K)
  const k11 = K[0][0] + K[0][1];
  const k22 = K[1][1] + K[1][0];
  const ce1 = 0.5 * M[0][0] * etaDot[0] * etaDot[0] + 0.5 * Math.max(0, k11) * eta[0] * eta[0];
  const ce2 = 0.5 * M[1][1] * etaDot[1] * etaDot[1] + 0.5 * Math.max(0, k22) * eta[1] * eta[1];

  return {
    eta,
    etaDot,
    Q: [Q1, Q2],
    QDot: [Q1d, Q2d],
    modeEnergy: [e1, e2],
    totalEnergy: e1 + e2,
    coordEnergy: [ce1, ce2],
  };
}

/**
 * Points along the energy contour 1/2 v^T A v = level for a 2x2 symmetric positive-definite matrix A.
 */
export function contourEllipse2(A: Mat2, level = 1, samples = 96): Vec2[] {
  const pts: Vec2[] = [];
  for (let i = 0; i <= samples; i++) {
    const theta = (2 * Math.PI * i) / samples;
    const u: Vec2 = [Math.cos(theta), Math.sin(theta)];
    const val = quadForm2(A, u);
    const r = Math.sqrt(level / Math.max(1e-12, val));
    pts.push([r * u[0], r * u[1]]);
  }
  return pts;
}

export type TriatomicMode = 'translation' | 'symmetric' | 'antisymmetric' | 'mixed';

export interface TriatomicState {
  /** Angular frequencies [0, omega_sym, omega_anti] */
  frequencies: [number, number, number];
  /** Displacements [x1, x2, x3] of left (m), center (M), right (m) */
  x: [number, number, number];
  /** Center of mass displacement */
  xCm: number;
  /** Bond extensions [x2 - x1, x3 - x2] */
  bonds: [number, number];
}

/**
 * Free symmetric linear triatomic molecule m - k - M - k - m.
 * Frequencies:
 *   omega_0 = 0 (rigid translation: [1, 1, 1])
 *   omega_s = sqrt(k/m) (symmetric stretch: [1, 0, -1])
 *   omega_a = sqrt(k * (1/m + 2/M)) (antisymmetric stretch: [1, -2m/M, 1])
 */
export function triatomicState(
  massRatio: number,
  mode: TriatomicMode,
  t: number,
  k = 1,
  m = 1,
  amp = 0.28,
): TriatomicState {
  const M = Math.max(0.2, massRatio) * m;
  const ws = Math.sqrt(k / m);
  const wa = Math.sqrt(k * (1 / m + 2 / M));
  const r = (2 * m) / M;

  let x: [number, number, number];
  if (mode === 'translation') {
    const drift = amp * 0.45 * Math.sin(0.5 * t);
    x = [drift, drift, drift];
  } else if (mode === 'symmetric') {
    const c = amp * Math.cos(ws * t);
    x = [-c, 0, c];
  } else if (mode === 'antisymmetric') {
    const norm = Math.max(1, r);
    const c = (amp / norm) * Math.cos(wa * t);
    x = [c, -r * c, c];
  } else {
    // Pluck only the left mass by amp while center of mass stays fixed?
    // Start from [amp, 0, 0] at rest: decompose into translation + sym + antisym
    // [1, 0, 0] = c0 [1,1,1] + cs [-1,0,1] + ca [1,-r,1]
    // From total mass M_tot = 2m + M:
    // c0 = m / (2m + M)
    // cs = -1/2
    // ca = M / (2*(2m + M))  (check: c0 - cs + ca = (2m + 2m + M + M)/(2(2m+M)) = 1;
    //   center: c0 - r*ca = m/(2m+M) - (2m/M)*M/(2(2m+M)) = 0;
    //   right: c0 + cs + ca = (2m - 2m - M + M)/(2(2m+M)) = 0!)
    const totalM = 2 * m + M;
    const c0 = (amp * m) / totalM;
    const cs = -0.5 * amp;
    const ca = (amp * M) / (2 * totalM);
    const cosS = Math.cos(ws * t);
    const cosA = Math.cos(wa * t);
    x = [
      c0 - cs * cosS + ca * cosA,
      c0 - r * ca * cosA,
      c0 + cs * cosS + ca * cosA,
    ];
  }

  const xCm = (m * x[0] + M * x[1] + m * x[2]) / (2 * m + M);
  return {
    frequencies: [0, ws, wa],
    x,
    xCm,
    bonds: [x[1] - x[0], x[2] - x[1]],
  };
}
