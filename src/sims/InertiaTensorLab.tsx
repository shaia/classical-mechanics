import { useEffect, useState } from 'preact/hooks';
import { subscribeSteps } from '~/ui/steps';
import { angleBetween3, boxPrincipalMoments, dot3, norm3, project3D } from '../physics/rigid3d';
import type { Vec3 } from '../physics/vec';

interface State {
  aspect: number;
  tiltDeg: number;
  azimDeg: number;
}

const initial: State = { aspect: 2.4, tiltDeg: 45, azimDeg: 25 };
const fmt = (n: number) => Number(n.toFixed(2));

export default function InertiaTensorLab({ id = 'fig-7-4-laba' }: { id?: string }) {
  const [state, set] = useState<State>(initial);

  useEffect(
    () =>
      subscribeSteps(id, s =>
        set(prev => ({
          aspect: typeof s.aspect === 'number' ? s.aspect : prev.aspect,
          tiltDeg: typeof s.tiltDeg === 'number' ? s.tiltDeg : prev.tiltDeg,
          azimDeg: typeof s.azimDeg === 'number' ? s.azimDeg : prev.azimDeg,
        })),
      ),
    [id],
  );

  // Uniform brick of mass 12, dimensions (a=aspect, b=1.4, c=0.6)
  const [I1, I2, I3] = boxPrincipalMoments(12, state.aspect, 1.4, 0.6);
  const th = (state.tiltDeg * Math.PI) / 180;
  const ph = (state.azimDeg * Math.PI) / 180;
  const w: Vec3 = [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)];
  const L: Vec3 = [I1 * w[0], I2 * w[1], I3 * w[2]];
  const Lnorm = norm3(L) || 1;
  const Lunit: Vec3 = [L[0] / Lnorm, L[1] / Lnorm, L[2] / Lnorm];
  const angleDeg = (angleBetween3(w, L) * 180) / Math.PI;
  const T = 0.5 * dot3(w, L);

  const cx = 195;
  const cy = 112;
  const sc = 76;
  const p = (v: Vec3) => project3D(v, cx, cy, sc);
  const o = p([0, 0, 0]);
  const pW = p([1.15 * w[0], 1.15 * w[1], 1.15 * w[2]]);
  const pL = p([1.22 * Lunit[0], 1.22 * Lunit[1], 1.22 * Lunit[2]]);

  // Inertia ellipsoid curves in the 3 principal planes (1/sqrt(I_k))
  const r1 = 1.6 / Math.sqrt(I1);
  const r2 = 1.6 / Math.sqrt(I2);
  const r3 = 1.6 / Math.sqrt(I3);
  const loop = (fn: (a: number) => Vec3) =>
    Array.from({ length: 65 }, (_, i) => p(fn((2 * Math.PI * i) / 64)).map(v => v.toFixed(1)).join(',')).join(' ');

  return (
    <div style={{ padding: '0.8rem', textAlign: 'center' }}>
      <strong>טנזור ההתמד: מתי L = Iω אינו מקביל ל־ω</strong>
      <svg
        viewBox="0 0 390 212"
        style={{ width: '100%', maxHeight: 220, display: 'block' }}
        direction="ltr"
        role="img"
        aria-label="אליפסואיד ההתמד עם שלושת הצירים הראשיים, וקטור המהירות הזוויתית ω ווקטור התנע הזוויתי L"
      >
        <polygon points={loop(a => [r1 * Math.cos(a), r2 * Math.sin(a), 0])} fill="#0c968712" stroke="#0c9687" opacity=".45" />
        <polygon points={loop(a => [r1 * Math.cos(a), 0, r3 * Math.sin(a)])} fill="none" stroke="#0c9687" opacity=".35" />
        <polygon points={loop(a => [0, r2 * Math.cos(a), r3 * Math.sin(a)])} fill="none" stroke="#0c9687" opacity=".35" />
        <line x1={o[0]} y1={o[1]} x2={p([1.2, 0, 0])[0]} y2={p([1.2, 0, 0])[1]} stroke="currentColor" opacity=".3" strokeDasharray="3 3" />
        <line x1={o[0]} y1={o[1]} x2={p([0, 1.2, 0])[0]} y2={p([0, 1.2, 0])[1]} stroke="currentColor" opacity=".3" strokeDasharray="3 3" />
        <line x1={o[0]} y1={o[1]} x2={p([0, 0, 1.2])[0]} y2={p([0, 0, 1.2])[1]} stroke="currentColor" opacity=".3" strokeDasharray="3 3" />

        <line x1={o[0]} y1={o[1]} x2={pW[0]} y2={pW[1]} stroke="#0c9687" strokeWidth="3" />
        <circle cx={pW[0]} cy={pW[1]} r="4.5" fill="#0c9687" />
        <text x={pW[0] + 6} y={pW[1] - 4} fill="#0c9687" fontSize="13">
          ω
        </text>

        <line x1={o[0]} y1={o[1]} x2={pL[0]} y2={pL[1]} stroke="#dc7234" strokeWidth="3" />
        <circle cx={pL[0]} cy={pL[1]} r="4.5" fill="#dc7234" />
        <text x={pL[0] + 6} y={pL[1] + 12} fill="#dc7234" fontSize="13">
          L
        </text>
      </svg>

      <label style={{ display: 'block', marginBlock: 6 }}>
        אורך התיבה a (קובע את I₂, I₃) <bdi>{fmt(state.aspect)}</bdi>
        <input
          dir="ltr"
          style={{ width: '100%', accentColor: '#0c9687' }}
          type="range"
          min="0.6"
          max="3.2"
          step="0.1"
          value={state.aspect}
          onInput={e => set({ ...state, aspect: Number(e.currentTarget.value) })}
        />
      </label>
      <label style={{ display: 'block', marginBlock: 6 }}>
        זווית נטיית ω מציר e₃ (מעלות) <bdi>{state.tiltDeg}°</bdi>
        <input
          dir="ltr"
          style={{ width: '100%', accentColor: '#0c9687' }}
          type="range"
          min="0"
          max="90"
          step="5"
          value={state.tiltDeg}
          onInput={e => set({ ...state, tiltDeg: Number(e.currentTarget.value) })}
        />
      </label>
      <label style={{ display: 'block', marginBlock: 6 }}>
        אזימוט ω במישור e₁–e₂ (מעלות) <bdi>{state.azimDeg}°</bdi>
        <input
          dir="ltr"
          style={{ width: '100%', accentColor: '#0c9687' }}
          type="range"
          min="0"
          max="90"
          step="5"
          value={state.azimDeg}
          onInput={e => set({ ...state, azimDeg: Number(e.currentTarget.value) })}
        />
      </label>

      <output style={{ display: 'block', marginBlock: 6 }} aria-live="polite">
        מומנטים ראשיים <bdi>({fmt(I1)}, {fmt(I2)}, {fmt(I3)})</bdi>
        <br />
        זווית בין L ל־ω: <bdi>{fmt(angleDeg)}°</bdi> · אנרגיה קינטית <bdi>T = {fmt(T)}</bdi>
      </output>
      <button class="btn" onClick={() => set(initial)}>
        איפוס
      </button>
    </div>
  );
}
