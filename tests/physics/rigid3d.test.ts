import { describe, expect, it } from 'vitest';
import {
  angleBetween3,
  axisAngleFromMatrix,
  boxPrincipalMoments,
  det3,
  eulerMatrixZXZ,
  eulerOmegaBody,
  freeSymTop,
  heavyTopUeff,
  integrateEulerFree,
  integrateHeavyTop,
  matMul3,
  matTranspose3,
  matVec3,
  rodrigues,
  rotX,
  rotZ,
  sleepingTopStability,
} from '../../src/physics/rigid3d';
import { steadyPrecession } from '../../src/physics/rigidbody';

describe('rigid3d: SO(3), Euler angles, Euler equations, free top, and heavy Lagrange top', () => {
  it('enforces SO(3) orthogonality, det=+1, non-commutativity, and Rodrigues round-trip', () => {
    const R1 = matMul3(rotX(Math.PI / 2), rotZ(Math.PI / 2));
    const R2 = matMul3(rotZ(Math.PI / 2), rotX(Math.PI / 2));
    expect(det3(R1)).toBeCloseTo(1, 10);
    expect(det3(R2)).toBeCloseTo(1, 10);

    // R^T R = I
    const I = matMul3(matTranspose3(R1), R1);
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        expect(I[i][j]).toBeCloseTo(i === j ? 1 : 0, 10);
      }
    }

    // Non-commutativity on (1, 0, 0)
    const v1 = matVec3(R1, [1, 0, 0]);
    const v2 = matVec3(R2, [1, 0, 0]);
    expect(angleBetween3(v1, v2)).toBeCloseTo(Math.PI / 2, 10);

    // Axis-angle extraction reproduces R1 via Rodrigues
    const { angle, axis } = axisAngleFromMatrix(R1);
    const rebuilt = rodrigues(axis, angle);
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        expect(rebuilt[i][j]).toBeCloseTo(R1[i][j], 8);
      }
    }
  });

  it('matches body angular velocity from R^T Rdot for ZXZ Euler angles', () => {
    const phi = 0.7;
    const theta = 0.9;
    const psi = 1.2;
    const phiDot = 1.3;
    const thetaDot = -0.5;
    const psiDot = 2.1;

    const eps = 1e-6;
    const R = eulerMatrixZXZ(phi, theta, psi);
    const Rp = eulerMatrixZXZ(phi + eps * phiDot, theta + eps * thetaDot, psi + eps * psiDot);
    const Rm = eulerMatrixZXZ(phi - eps * phiDot, theta - eps * thetaDot, psi - eps * psiDot);
    const Rdot = Rp.map((row, i) => row.map((v, j) => (v - Rm[i][j]) / (2 * eps))) as typeof R;

    // Skew matrix Omega_b = R^T Rdot has entries [0,-w3,w2; w3,0,-w1; -w2,w1,0]
    const OmB = matMul3(matTranspose3(R), Rdot);
    const wNum = [OmB[2][1], OmB[0][2], OmB[1][0]];
    const wAna = eulerOmegaBody(theta, psi, phiDot, thetaDot, psiDot);
    expect(wNum[0]).toBeCloseTo(wAna[0], 6);
    expect(wNum[1]).toBeCloseTo(wAna[1], 6);
    expect(wNum[2]).toBeCloseTo(wAna[2], 6);
  });

  it('conserves T and L^2 and demonstrates intermediate-axis instability (Dzhanibekov flip)', () => {
    const I = boxPrincipalMoments(12, 1, 2, 3); // [13, 10, 5] -> let's use sorted [1, 2, 4]
    expect(I[0]).toBeCloseTo(13, 10);
    expect(I[1]).toBeCloseTo(10, 10);
    expect(I[2]).toBeCloseTo(5, 10);

    // Near intermediate axis (I2 = 2) with small perturbation
    const flip = integrateEulerFree([1, 2, 4], [0.05, 2.0, 0.0], 18, 0.01);
    const T0 = flip[0].T;
    const L20 = flip[0].L2;
    for (const s of flip) {
      expect(s.T).toBeCloseTo(T0, 6);
      expect(s.L2).toBeCloseTo(L20, 6);
    }
    // Must flip w2 from +2 to near -2!
    const minW2 = Math.min(...flip.map(s => s.w[1]));
    expect(minW2).toBeLessThan(-1.9);

    // Near smallest axis (I1 = 1): stays stably near +2
    const stable = integrateEulerFree([1, 2, 4], [2.0, 0.05, 0.0], 18, 0.01);
    const minW1 = Math.min(...stable.map(s => s.w[0]));
    expect(minW1).toBeGreaterThan(1.95);
  });

  it('satisfies exact free symmetric top relations tan(alpha) = (I1/I3) tan(beta)', () => {
    const oblate = freeSymTop(2, 3.5, 4, 1.5, 1.1);
    expect(oblate.omegaBody).toBeCloseTo(((3.5 - 2) / 2) * 4, 10);
    expect(Math.tan(oblate.alpha)).toBeCloseTo((2 / 3.5) * Math.tan(oblate.beta), 10);
    // For oblate top (I3 > I1), alpha < beta (L is closer to e3 than omega)
    expect(oblate.alpha).toBeLessThan(oblate.beta);

    const prolate = freeSymTop(3, 1.2, 4, 1.5, 1.1);
    expect(prolate.alpha).toBeGreaterThan(prolate.beta);
    expect(prolate.omegaBody).toBeLessThan(0);
  });

  it('conserves energy in the heavy Lagrange top and holds steady precession at exact roots', () => {
    const I1 = 1;
    const I3 = 0.8;
    const mgd = 2;
    const w3 = 8;
    const L3 = I3 * w3; // 6.4
    const theta0 = Math.PI / 3; // 60 deg

    const roots = steadyPrecession(1, 1, I1, I3, w3, theta0, mgd);
    expect(roots).not.toBeNull();
    const slowOmega = roots![0];

    // Exact Lz for steady precession: Lz = I1 * sin^2(theta0) * Omega_p + L3 * cos(theta0)
    const Lz = I1 * Math.sin(theta0) ** 2 * slowOmega + L3 * Math.cos(theta0);
    const params = { I1, I3, mgd, L3, Lz };
    const traj = integrateHeavyTop(params, theta0, 0, 8, 0.005);

    const E0 = traj[0].energy;
    for (const s of traj) {
      expect(s.energy).toBeCloseTo(E0, 5);
      expect(s.theta).toBeCloseTo(theta0, 4);
      expect(s.phiDot).toBeCloseTo(slowOmega, 4);
    }

    // Release from rest (phiDot = 0 => Lz = L3 cos theta0) produces cusps dipping below theta0
    const cuspTraj = integrateHeavyTop({ I1, I3, mgd, L3, Lz: L3 * Math.cos(theta0) }, theta0, 0, 4, 0.005);
    const maxTheta = Math.max(...cuspTraj.map(s => s.theta));
    expect(maxTheta).toBeGreaterThan(theta0 + 0.05);
    expect(heavyTopUeff({ I1, I3, mgd, L3, Lz: L3 * Math.cos(theta0) }, theta0)).toBeCloseTo(
      mgd * Math.cos(theta0),
      10,
    );
    expect(sleepingTopStability(I1, mgd, L3)).toBeCloseTo((6.4 * 6.4) / 8, 10);
  });
});
