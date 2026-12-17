/**
 * Pure 3D rigid body dynamics engine for Chapter 7:
 * - SO(3) rotation matrices, Rodrigues axis-angle, and 3D->2D projection
 * - ZXZ Euler angles (phi, theta, psi) and body-frame angular velocity
 * - Torque-free Euler equations RK4 integrator (Intermediate Axis Theorem / Dzhanibekov)
 * - Exact force-free symmetric top (body cone, space cone, Chandler wobble)
 * - Heavy symmetric Lagrange top (effective potential, steady precession, nutation RK4)
 */

import type { Mat3 } from './rigidbody';
import type { Vec3 } from './vec';

export function dot3(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function cross3(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

export function norm3(a: Vec3): number {
  return Math.hypot(a[0], a[1], a[2]);
}

export function angleBetween3(a: Vec3, b: Vec3): number {
  const na = norm3(a);
  const nb = norm3(b);
  if (na < 1e-12 || nb < 1e-12) return 0;
  const c = Math.max(-1, Math.min(1, dot3(a, b) / (na * nb)));
  return Math.acos(c);
}

export function matVec3(M: Mat3, v: Vec3): Vec3 {
  return [
    M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2],
    M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2],
    M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2],
  ];
}

export function matMul3(A: Mat3, B: Mat3): Mat3 {
  const C: Mat3 = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      C[i][j] = A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j];
    }
  }
  return C;
}

export function matTranspose3(A: Mat3): Mat3 {
  return [
    [A[0][0], A[1][0], A[2][0]],
    [A[0][1], A[1][1], A[2][1]],
    [A[0][2], A[1][2], A[2][2]],
  ];
}

export function det3(A: Mat3): number {
  return (
    A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) -
    A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) +
    A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0])
  );
}

export function rotX(a: number): Mat3 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [
    [1, 0, 0],
    [0, c, -s],
    [0, s, c],
  ];
}

export function rotY(a: number): Mat3 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [
    [c, 0, s],
    [0, 1, 0],
    [-s, 0, c],
  ];
}

export function rotZ(a: number): Mat3 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [
    [c, -s, 0],
    [s, c, 0],
    [0, 0, 1],
  ];
}

/** Rodrigues rotation matrix about unit axis n by angle alpha. */
export function rodrigues(axis: Vec3, alpha: number): Mat3 {
  const len = norm3(axis);
  if (len < 1e-12) {
    return [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ];
  }
  const [nx, ny, nz] = [axis[0] / len, axis[1] / len, axis[2] / len];
  const c = Math.cos(alpha);
  const s = Math.sin(alpha);
  const omc = 1 - c;
  return [
    [c + nx * nx * omc, nx * ny * omc - nz * s, nx * nz * omc + ny * s],
    [ny * nx * omc + nz * s, c + ny * ny * omc, ny * nz * omc - nx * s],
    [nz * nx * omc - ny * s, nz * ny * omc + nx * s, c + nz * nz * omc],
  ];
}

/** Extract rotation angle [0, pi] and unit Euler axis from a proper rotation matrix R in SO(3). */
export function axisAngleFromMatrix(R: Mat3): { angle: number; axis: Vec3 } {
  const tr = R[0][0] + R[1][1] + R[2][2];
  const cosA = Math.max(-1, Math.min(1, 0.5 * (tr - 1)));
  const angle = Math.acos(cosA);
  const sinA = Math.sin(angle);
  if (sinA > 1e-6) {
    const k = 1 / (2 * sinA);
    return {
      angle,
      axis: [(R[2][1] - R[1][2]) * k, (R[0][2] - R[2][0]) * k, (R[1][0] - R[0][1]) * k],
    };
  }
  if (angle < 1e-6) {
    return { angle: 0, axis: [0, 0, 1] };
  }
  // angle ~ pi: extract axis from largest diagonal entry of (R + I)/2
  const dx = Math.max(0, 0.5 * (R[0][0] + 1));
  const dy = Math.max(0, 0.5 * (R[1][1] + 1));
  const dz = Math.max(0, 0.5 * (R[2][2] + 1));
  let axis: Vec3;
  if (dx >= dy && dx >= dz) {
    const x = Math.sqrt(dx);
    axis = [x, R[0][1] / (2 * x), R[0][2] / (2 * x)];
  } else if (dy >= dx && dy >= dz) {
    const y = Math.sqrt(dy);
    axis = [R[0][1] / (2 * y), y, R[1][2] / (2 * y)];
  } else {
    const z = Math.sqrt(dz);
    axis = [R[0][2] / (2 * z), R[1][2] / (2 * z), z];
  }
  const n = norm3(axis) || 1;
  return { angle, axis: [axis[0] / n, axis[1] / n, axis[2] / n] };
}

/**
 * ZXZ Euler rotation matrix mapping body coordinates to lab coordinates:
 *   R(phi, theta, psi) = R_z(phi) R_x(theta) R_z(psi)
 */
export function eulerMatrixZXZ(phi: number, theta: number, psi: number): Mat3 {
  return matMul3(matMul3(rotZ(phi), rotX(theta)), rotZ(psi));
}

/**
 * Body-frame angular velocity components [omega1, omega2, omega3] for ZXZ Euler angles:
 *   omega_1 = phiDot sin(theta) sin(psi) + thetaDot cos(psi)
 *   omega_2 = phiDot sin(theta) cos(psi) - thetaDot sin(psi)
 *   omega_3 = psiDot + phiDot cos(theta)
 */
export function eulerOmegaBody(
  theta: number,
  psi: number,
  phiDot: number,
  thetaDot: number,
  psiDot: number,
): Vec3 {
  const st = Math.sin(theta);
  const ct = Math.cos(theta);
  const sp = Math.sin(psi);
  const cp = Math.cos(psi);
  return [
    phiDot * st * sp + thetaDot * cp,
    phiDot * st * cp - thetaDot * sp,
    psiDot + phiDot * ct,
  ];
}

/** Simple orthographic 3D->2D projection (z up, x right-front, y right-back). */
export function project3D(
  v: Vec3,
  cx: number,
  cy: number,
  scale: number,
  yaw = -0.62,
  pitch = 0.36,
): [number, number] {
  const cyw = Math.cos(yaw);
  const syw = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  // Rotate around z by yaw so screen-x is right, depth is into screen, screen-y is up
  const xr = v[0] * cyw - v[1] * syw;
  const yr = v[0] * syw + v[1] * cyw;
  const zr = v[2];
  const sx = cx + scale * xr;
  const sy = cy - scale * (zr * cp - yr * sp);
  return [sx, sy];
}

/** Principal moments of a uniform rectangular box m, dimensions (a, b, c) along (1, 2, 3). */
export function boxPrincipalMoments(m: number, a: number, b: number, c: number): Vec3 {
  return [(m * (b * b + c * c)) / 12, (m * (a * a + c * c)) / 12, (m * (a * a + b * b)) / 12];
}

export interface EulerSample {
  t: number;
  w: Vec3;
  T: number;
  L2: number;
}

/**
 * Integrate torque-free Euler equations via RK4:
 *   I_1 w1' = (I_2 - I_3) w2 w3
 *   I_2 w2' = (I_3 - I_1) w3 w1
 *   I_3 w3' = (I_1 - I_2) w1 w2
 */
export function integrateEulerFree(
  I: Vec3,
  w0: Vec3,
  tMax = 20,
  dt = 0.02,
): EulerSample[] {
  const [I1, I2, I3] = I;
  const rhs = (w: Vec3): Vec3 => [
    ((I2 - I3) * w[1] * w[2]) / I1,
    ((I3 - I1) * w[2] * w[0]) / I2,
    ((I1 - I2) * w[0] * w[1]) / I3,
  ];
  const addS = (a: Vec3, b: Vec3, s: number): Vec3 => [a[0] + s * b[0], a[1] + s * b[1], a[2] + s * b[2]];

  const steps = Math.max(1, Math.round(tMax / dt));
  const out: EulerSample[] = [];
  let w: Vec3 = [...w0];

  for (let i = 0; i <= steps; i++) {
    const t = i * dt;
    const T = 0.5 * (I1 * w[0] * w[0] + I2 * w[1] * w[1] + I3 * w[2] * w[2]);
    const L2 = (I1 * w[0]) ** 2 + (I2 * w[1]) ** 2 + (I3 * w[2]) ** 2;
    out.push({ t, w: [...w], T, L2 });
    if (i < steps) {
      const k1 = rhs(w);
      const k2 = rhs(addS(w, k1, 0.5 * dt));
      const k3 = rhs(addS(w, k2, 0.5 * dt));
      const k4 = rhs(addS(w, k3, dt));
      w = [
        w[0] + (dt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
        w[1] + (dt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
        w[2] + (dt / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]),
      ];
    }
  }
  return out;
}

export interface FreeSymTopState {
  /** Body-frame precession frequency Omega_b = ((I3 - I1)/I1) * w3 */
  omegaBody: number;
  /** Space-frame precession frequency of e3 and omega around L: Omega_s = L / I1 */
  omegaSpace: number;
  /** Angle alpha between symmetry axis e3 and fixed angular momentum L */
  alpha: number;
  /** Angle beta between symmetry axis e3 and instantaneous angular velocity omega */
  beta: number;
  /** Unit symmetry axis e3 in lab frame (with L along +z) */
  e3Lab: Vec3;
  /** Unit direction of instantaneous angular velocity in lab frame */
  wDirLab: Vec3;
  /** Magnitude of L */
  L: number;
  /** Kinetic energy T */
  T: number;
}

/**
 * Exact analytical kinematics of a force-free symmetric top (I1 = I2 != I3)
 * with fixed angular momentum L along lab +z.
 */
export function freeSymTop(
  I1: number,
  I3: number,
  w3: number,
  wPerp: number,
  t: number,
): FreeSymTopState {
  const omegaBody = ((I3 - I1) / I1) * w3;
  const L3 = I3 * w3;
  const LPerp = I1 * wPerp;
  const L = Math.hypot(LPerp, L3);
  const omegaSpace = L / I1;
  const T = 0.5 * (I1 * wPerp * wPerp + I3 * w3 * w3);

  const alpha = Math.atan2(LPerp, L3); // angle(e3, L)
  const beta = Math.atan2(wPerp, w3); // angle(e3, omega)
  // Angle between L and omega is theta_Lw = alpha - beta (signed: >0 for prolate I3 < I1, <0 for oblate I3 > I1)
  const thetaLw = alpha - beta;
  const phi = omegaSpace * t;

  const e3Lab: Vec3 = [Math.sin(alpha) * Math.cos(phi), Math.sin(alpha) * Math.sin(phi), Math.cos(alpha)];
  const wDirLab: Vec3 = [
    Math.sin(thetaLw) * Math.cos(phi),
    Math.sin(thetaLw) * Math.sin(phi),
    Math.cos(thetaLw),
  ];

  return { omegaBody, omegaSpace, alpha, beta, e3Lab, wDirLab, L, T };
}

export interface HeavyTopParams {
  I1: number;
  I3: number;
  mgd: number;
  L3: number;
  Lz: number;
}

export interface HeavyTopSample {
  t: number;
  theta: number;
  thetaDot: number;
  phi: number;
  phiDot: number;
  tip: Vec3;
  energy: number;
}

/** Effective potential U_eff(theta) for the heavy symmetric Lagrange top. */
export function heavyTopUeff(p: HeavyTopParams, theta: number): number {
  const s = Math.sin(theta);
  const c = Math.cos(theta);
  if (Math.abs(s) < 1e-7) return 1e9;
  const diff = p.Lz - p.L3 * c;
  return (diff * diff) / (2 * p.I1 * s * s) + p.mgd * c;
}

/** Sleeping-top stability ratio L3^2 / (4 * I1 * mgd) (> 1 means upright sleeping top is stable). */
export function sleepingTopStability(I1: number, mgd: number, L3: number): number {
  return (L3 * L3) / (4 * I1 * mgd);
}

/**
 * Integrate heavy symmetric top nutation + precession via RK4:
 *   phi' = (Lz - L3 cos theta) / (I1 sin^2 theta)
 *   theta'' = -(Lz - L3 cos theta)(L3 - Lz cos theta) / (I1^2 sin^3 theta) + (mgd / I1) sin theta
 */
export function integrateHeavyTop(
  p: HeavyTopParams,
  theta0: number,
  thetaDot0 = 0,
  tMax = 10,
  dt = 0.01,
): HeavyTopSample[] {
  const rhs = (th: number, thd: number): [number, number, number] => {
    const safeTh = Math.max(0.03, Math.min(Math.PI - 0.03, th));
    const s = Math.sin(safeTh);
    const c = Math.cos(safeTh);
    const s2 = s * s;
    const a = p.Lz - p.L3 * c;
    const b = p.L3 - p.Lz * c;
    const phiDot = a / (p.I1 * s2);
    const thdd = -(a * b) / (p.I1 * p.I1 * s2 * s) + (p.mgd / p.I1) * s;
    return [thd, thdd, phiDot];
  };

  const steps = Math.max(1, Math.round(tMax / dt));
  const out: HeavyTopSample[] = [];
  let th = theta0;
  let thd = thetaDot0;
  let phi = 0;

  for (let i = 0; i <= steps; i++) {
    const t = i * dt;
    const [, , phiDot] = rhs(th, thd);
    const energy = 0.5 * p.I1 * thd * thd + heavyTopUeff(p, th);
    const tip: Vec3 = [Math.sin(th) * Math.cos(phi), Math.sin(th) * Math.sin(phi), Math.cos(th)];
    out.push({ t, theta: th, thetaDot: thd, phi, phiDot, tip, energy });

    if (i < steps) {
      const [k1t, k1v, k1p] = rhs(th, thd);
      const [k2t, k2v, k2p] = rhs(th + 0.5 * dt * k1t, thd + 0.5 * dt * k1v);
      const [k3t, k3v, k3p] = rhs(th + 0.5 * dt * k2t, thd + 0.5 * dt * k2v);
      const [k4t, k4v, k4p] = rhs(th + dt * k3t, thd + dt * k3v);

      th += (dt / 6) * (k1t + 2 * k2t + 2 * k3t + k4t);
      thd += (dt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
      phi += (dt / 6) * (k1p + 2 * k2p + 2 * k3p + k4p);
    }
  }
  return out;
}
