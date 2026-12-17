import { useEffect, useState } from 'preact/hooks';
import { subscribeSteps } from '~/ui/steps';
import { cross3, norm3, project3D } from '../physics/rigid3d';
import type { Vec3 } from '../physics/vec';

interface State {
  omega: number;
  polarDeg: number;
  v0: number;
  t: number;
}

const initial: State = { omega: 2.0, polarDeg: 55, v0: 0.6, t: 0 };
const fmt = (n: number) => Number(n.toFixed(2));

export default function AngularVelocityLab({ id = 'fig-7-2-laba' }: { id?: string }) {
  const [state, set] = useState<State>(initial);
  const [playing, setPlaying] = useState(false);

  useEffect(
    () =>
      subscribeSteps(id, s => {
        setPlaying(false);
        set(prev => ({
          omega: typeof s.omega === 'number' ? s.omega : prev.omega,
          polarDeg: typeof s.polarDeg === 'number' ? s.polarDeg : prev.polarDeg,
          v0: typeof s.v0 === 'number' ? s.v0 : prev.v0,
          t: typeof s.t === 'number' ? s.t : 0,
        }));
      }),
    [id],
  );

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      set(prev => ({ ...prev, t: (prev.t + 0.04) % (2 * Math.PI) }));
    }, 30);
    return () => clearInterval(timer);
  }, [playing]);

  const theta = (state.polarDeg * Math.PI) / 180;
  const phi = state.omega * state.t;
  const rPerp = Math.sin(theta);
  const rVec: Vec3 = [rPerp * Math.cos(phi), rPerp * Math.sin(phi), Math.cos(theta)];
  const wVec: Vec3 = [0, 0, state.omega];
  const vRot = cross3(wVec, rVec);
  const vTot: Vec3 = [state.v0 + vRot[0], vRot[1], vRot[2]];

  const cx = 195;
  const cy = 114;
  const sc = 82;
  const o = project3D([0, 0, 0], cx, cy, sc);
  const zTop = project3D([0, 0, 1.2], cx, cy, sc);
  const p = project3D(rVec, cx, cy, sc);
  const vScale = 0.28;
  const pVrot = project3D([rVec[0] + vScale * vRot[0], rVec[1] + vScale * vRot[1], rVec[2] + vScale * vRot[2]], cx, cy, sc);
  const pVtot = project3D([rVec[0] + vScale * vTot[0], rVec[1] + vScale * vTot[1], rVec[2] + vScale * vTot[2]], cx, cy, sc);

  const circlePts = Array.from({ length: 65 }, (_, i) => {
    const a = (2 * Math.PI * i) / 64;
    return project3D([rPerp * Math.cos(a), rPerp * Math.sin(a), Math.cos(theta)], cx, cy, sc)
      .map(v => v.toFixed(1))
      .join(',');
  }).join(' ');

  return (
    <div style={{ padding: '0.8rem', textAlign: 'center' }}>
      <strong>מהירות נקודה בגוף מסתובב: v = V_O + ω × r</strong>
      <svg
        viewBox="0 0 390 212"
        style={{ width: '100%', maxHeight: 220, display: 'block' }}
        direction="ltr"
        role="img"
        aria-label="ציר סיבוב ω, וקטור מקום r, מעגל התנועה ווקטורי המהירות הסיבובית והכוללת"
      >
        <line x1={o[0]} y1={o[1] + 55} x2={zTop[0]} y2={zTop[1]} stroke="currentColor" opacity=".45" strokeWidth="2" />
        <polygon points={circlePts} fill="none" stroke="currentColor" strokeDasharray="4 4" opacity=".4" />
        <line x1={o[0]} y1={o[1]} x2={p[0]} y2={p[1]} stroke="#0c9687" strokeWidth="2.5" />
        <line x1={p[0]} y1={p[1]} x2={pVrot[0]} y2={pVrot[1]} stroke="#2d6a9f" strokeWidth="2.5" strokeDasharray="5 3" />
        <line x1={p[0]} y1={p[1]} x2={pVtot[0]} y2={pVtot[1]} stroke="#dc7234" strokeWidth="3" />
        <circle cx={o[0]} cy={o[1]} r="4" fill="currentColor" />
        <circle cx={p[0]} cy={p[1]} r="5.5" fill="#0c9687" />
        <circle cx={pVtot[0]} cy={pVtot[1]} r="3.5" fill="#dc7234" />
        <g fontSize="12" fill="currentColor">
          <text x={zTop[0] + 8} y={zTop[1] + 4}>ω</text>
          <text x={p[0] + 8} y={p[1] - 6} fill="#0c9687">r</text>
          <text x={pVtot[0] + 6} y={pVtot[1] - 4} fill="#dc7234">v</text>
        </g>
      </svg>

      <label style={{ display: 'block', marginBlock: 6 }}>
        מהירות זוויתית ω <bdi>{fmt(state.omega)}</bdi>
        <input
          dir="ltr"
          style={{ width: '100%', accentColor: '#0c9687' }}
          type="range"
          min="0"
          max="4"
          step="0.1"
          value={state.omega}
          onInput={e => set({ ...state, omega: Number(e.currentTarget.value) })}
        />
      </label>
      <label style={{ display: 'block', marginBlock: 6 }}>
        זווית הנטייה מציר הסיבוב (במעלות) <bdi>{state.polarDeg}°</bdi>
        <input
          dir="ltr"
          style={{ width: '100%', accentColor: '#0c9687' }}
          type="range"
          min="0"
          max="90"
          step="5"
          value={state.polarDeg}
          onInput={e => set({ ...state, polarDeg: Number(e.currentTarget.value) })}
        />
      </label>
      <label style={{ display: 'block', marginBlock: 6 }}>
        מהירות תרגום V_O <bdi>{fmt(state.v0)}</bdi>
        <input
          dir="ltr"
          style={{ width: '100%', accentColor: '#0c9687' }}
          type="range"
          min="0"
          max="2.5"
          step="0.1"
          value={state.v0}
          onInput={e => set({ ...state, v0: Number(e.currentTarget.value) })}
        />
      </label>

      <output style={{ display: 'block', marginBlock: 6 }} aria-live="polite">
        מרחק ניצב <bdi>r_⊥ = {fmt(rPerp)}</bdi> · גודל <bdi>|ω×r| = {fmt(norm3(vRot))}</bdi> ·{' '}
        מהירות כוללת <bdi>|v| = {fmt(norm3(vTot))}</bdi>
      </output>
      <button class="btn" onClick={() => setPlaying(p => !p)}>
        {playing ? 'עצירה' : 'הפעלה'}
      </button>{' '}
      <button
        class="btn"
        onClick={() => {
          setPlaying(false);
          set(initial);
        }}
      >
        איפוס
      </button>
    </div>
  );
}
