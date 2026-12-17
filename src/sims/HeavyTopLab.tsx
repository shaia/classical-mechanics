import { useEffect, useMemo, useState } from 'preact/hooks';
import { subscribeSteps } from '~/ui/steps';
import {
  heavyTopUeff,
  integrateHeavyTop,
  project3D,
  sleepingTopStability,
} from '../physics/rigid3d';
import { steadyPrecession } from '../physics/rigidbody';

interface State {
  L3: number;
  phiDot0: number;
  thetaDeg: number;
}

const initial: State = { L3: 5.5, phiDot0: 0.0, thetaDeg: 45 };
const fmt = (n: number) => Number(n.toFixed(2));

export default function HeavyTopLab({ id = 'fig-7-7-laba' }: { id?: string }) {
  const [state, set] = useState<State>(initial);

  useEffect(
    () =>
      subscribeSteps(id, s =>
        set(prev => ({
          L3: typeof s.L3 === 'number' ? s.L3 : prev.L3,
          phiDot0: typeof s.phiDot0 === 'number' ? s.phiDot0 : prev.phiDot0,
          thetaDeg: typeof s.thetaDeg === 'number' ? s.thetaDeg : prev.thetaDeg,
        })),
      ),
    [id],
  );

  const I1 = 1.0;
  const I3 = 0.8;
  const mgd = 2.0;
  const theta0 = (state.thetaDeg * Math.PI) / 180;
  const Lz = I1 * Math.sin(theta0) ** 2 * state.phiDot0 + state.L3 * Math.cos(theta0);
  const params = { I1, I3, mgd, L3: state.L3, Lz };

  const traj = useMemo(
    () => integrateHeavyTop(params, theta0, 0, 8.5, 0.015),
    [state.L3, state.phiDot0, state.thetaDeg],
  );
  const E0 = traj[0].energy;
  const thMin = Math.min(...traj.map(s => s.theta));
  const thMax = Math.max(...traj.map(s => s.theta));

  const roots = steadyPrecession(1, 1, I1, I3, state.L3 / I3, theta0, mgd);
  const sleepRatio = sleepingTopStability(I1, mgd, state.L3);

  // Left panel: U_eff(theta) over [0.12, 2.5]
  const uPts = Array.from({ length: 101 }, (_, i) => {
    const th = 0.12 + (2.38 * i) / 100;
    return [th, heavyTopUeff(params, th)] as [number, number];
  });
  const uMin = Math.min(-2, E0 - 1.5);
  const uMax = Math.max(E0 + 3.5, 4);
  const ux = (th: number) => 22 + (152 * (th - 0.12)) / 2.38;
  const uy = (u: number) => 176 - (146 * (Math.max(uMin, Math.min(uMax, u)) - uMin)) / (uMax - uMin);

  // Right panel: 3D unit-sphere trace of the top's symmetry axis
  const cx = 294;
  const cy = 104;
  const rS = 72;
  const tracePts = traj
    .filter((_, i) => i % 2 === 0)
    .map(s => project3D(s.tip, cx, cy, rS, -0.5, 0.35).map(v => v.toFixed(1)).join(','))
    .join(' ');
  const o = project3D([0, 0, 0], cx, cy, rS, -0.5, 0.35);
  const zTop = project3D([0, 0, 1.05], cx, cy, rS, -0.5, 0.35);
  const tip0 = project3D(traj[0].tip, cx, cy, rS, -0.5, 0.35);

  const pattern =
    Math.abs(thMax - thMin) < 0.02
      ? 'נקיפה אחידה'
      : state.phiDot0 < -0.05
        ? 'לולאות (היפוך זמני של φ̇)'
        : Math.abs(state.phiDot0) <= 0.05
          ? 'שפיצים / חודים (שחרור ממנוחה)'
          : 'גלים חלקים';

  return (
    <div style={{ padding: '0.8rem', textAlign: 'center' }}>
      <strong>סביבון כבד (לגרנז׳): פוטנציאל אפקטיבי ונוטציה על ספירת היחידה</strong>
      <svg
        viewBox="0 0 390 198"
        style={{ width: '100%', maxHeight: 215, display: 'block' }}
        direction="ltr"
        role="img"
        aria-label="משמאל הפוטנציאל האפקטיבי U_eff(θ) ורמת האנרגיה; מימין עקבת קצה ציר הסביבון על ספירת היחידה"
      >
        <line x1="22" y1="176" x2="176" y2="176" stroke="currentColor" opacity=".35" />
        <line x1="22" y1="24" x2="22" y2="176" stroke="currentColor" opacity=".35" />
        <polyline
          fill="none"
          stroke="#0c9687"
          strokeWidth="2.3"
          points={uPts.map(([th, u]) => `${ux(th).toFixed(1)},${uy(u).toFixed(1)}`).join(' ')}
        />
        <line x1={ux(thMin)} y1={uy(E0)} x2={ux(thMax)} y2={uy(E0)} stroke="#dc7234" strokeWidth="2.4" />
        <circle cx={ux(theta0)} cy={uy(E0)} r="4" fill="#dc7234" />
        <text x="99" y="18" fill="currentColor" fontSize="11" textAnchor="middle">
          U_eff(θ)
        </text>
        <text x="99" y="192" fill="currentColor" fontSize="11" textAnchor="middle">
          θ
        </text>

        <circle cx={cx} cy={cy} r={rS} fill="currentColor" opacity=".05" stroke="currentColor" strokeOpacity=".22" />
        <line x1={o[0]} y1={o[1]} x2={zTop[0]} y2={zTop[1]} stroke="currentColor" opacity=".4" strokeDasharray="3 3" />
        <polyline fill="none" stroke="#dc7234" strokeWidth="2.2" points={tracePts} />
        <line x1={o[0]} y1={o[1]} x2={tip0[0]} y2={tip0[1]} stroke="#0c9687" strokeWidth="2.6" />
        <circle cx={tip0[0]} cy={tip0[1]} r="4" fill="#0c9687" />
        <text x={zTop[0] + 5} y={zTop[1] + 4} fill="currentColor" fontSize="11">z</text>
      </svg>

      <label style={{ display: 'block', marginBlock: 5 }}>
        תנע סחרור <bdi>L₃ = {fmt(state.L3)}</bdi>
        <input
          dir="ltr"
          style={{ width: '100%', accentColor: '#0c9687' }}
          type="range"
          min="2.5"
          max="10"
          step="0.5"
          value={state.L3}
          onInput={e => set({ ...state, L3: Number(e.currentTarget.value) })}
        />
      </label>
      <label style={{ display: 'block', marginBlock: 5 }}>
        קצב נקיפה התחלתי <bdi>φ̇₀ = {fmt(state.phiDot0)}</bdi>
        <input
          dir="ltr"
          style={{ width: '100%', accentColor: '#0c9687' }}
          type="range"
          min="-0.8"
          max="1.5"
          step="0.05"
          value={state.phiDot0}
          onInput={e => set({ ...state, phiDot0: Number(e.currentTarget.value) })}
        />
      </label>
      <label style={{ display: 'block', marginBlock: 5 }}>
        זווית נטייה התחלתית <bdi>θ₀ = {state.thetaDeg}°</bdi>
        <input
          dir="ltr"
          style={{ width: '100%', accentColor: '#0c9687' }}
          type="range"
          min="20"
          max="85"
          step="5"
          value={state.thetaDeg}
          onInput={e => set({ ...state, thetaDeg: Number(e.currentTarget.value) })}
        />
      </label>

      <output style={{ display: 'block', marginBlock: 6 }} aria-live="polite">
        דפוס נוטציה: <strong>{pattern}</strong> · תחום{' '}
        <bdi>
          θ ∈ [{fmt((thMin * 180) / Math.PI)}°, {fmt((thMax * 180) / Math.PI)}°]
        </bdi>
        <br />
        נקיפה איטית צפויה <bdi>Ω_slow ≈ {roots ? fmt(roots[0]) : 'אין'}</bdi> · מדד סביבון ישן{' '}
        <bdi>L₃²/(4I₁mgd) = {fmt(sleepRatio)}</bdi>
      </output>
      <button class="btn" onClick={() => set(initial)}>
        איפוס
      </button>
    </div>
  );
}
