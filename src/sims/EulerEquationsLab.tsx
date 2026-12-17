import { useEffect, useMemo, useState } from 'preact/hooks';
import { subscribeSteps } from '~/ui/steps';
import { integrateEulerFree, project3D } from '../physics/rigid3d';
import type { Vec3 } from '../physics/vec';

type SpinAxis = 'axis1' | 'axis2' | 'axis3';

interface State {
  axis: SpinAxis;
  eps: number;
  I2: number;
}

const initial: State = { axis: 'axis2', eps: 0.08, I2: 2.0 };
const fmt = (n: number) => Number(n.toFixed(3));

export default function EulerEquationsLab({ id = 'fig-7-5-laba' }: { id?: string }) {
  const [state, set] = useState<State>(initial);

  useEffect(
    () =>
      subscribeSteps(id, s =>
        set(prev => ({
          axis: s.axis === 'axis1' || s.axis === 'axis2' || s.axis === 'axis3' ? s.axis : prev.axis,
          eps: typeof s.eps === 'number' ? s.eps : prev.eps,
          I2: typeof s.I2 === 'number' ? s.I2 : prev.I2,
        })),
      ),
    [id],
  );

  const I: Vec3 = [1.0, state.I2, 4.0];
  const w0: Vec3 =
    state.axis === 'axis1'
      ? [2.0, state.eps, 0.0]
      : state.axis === 'axis2'
        ? [state.eps, 2.0, 0.0]
        : [state.eps, 0.0, 2.0];

  const traj = useMemo(() => integrateEulerFree(I, w0, 18, 0.025), [state.axis, state.eps, state.I2]);
  const s0 = traj[0];

  // Top: 3D polhode in angular momentum sphere L_k = I_k w_k normalized by L
  const Lmag = Math.sqrt(s0.L2) || 1;
  const cx = 195;
  const cy = 66;
  const rSphere = 52;
  const p3 = (w: Vec3) => project3D([(I[0] * w[0]) / Lmag, (I[1] * w[1]) / Lmag, (I[2] * w[2]) / Lmag], cx, cy, rSphere);
  const polhode = traj
    .filter((_, i) => i % 2 === 0)
    .map(s => p3(s.w).map(v => v.toFixed(1)).join(','))
    .join(' ');
  const o = project3D([0, 0, 0], cx, cy, rSphere);
  const a1 = project3D([1.15, 0, 0], cx, cy, rSphere);
  const a2 = project3D([0, 1.15, 0], cx, cy, rSphere);
  const a3 = project3D([0, 0, 1.15], cx, cy, rSphere);

  // Bottom: w1(t), w2(t), w3(t)
  const tMax = 18;
  const tx = (t: number) => 28 + (336 * t) / tMax;
  const ty = (val: number) => 190 - 18 * val;
  const lineOf = (idx: 0 | 1 | 2) =>
    traj
      .filter((_, i) => i % 2 === 0)
      .map(s => `${tx(s.t).toFixed(1)},${ty(s.w[idx]).toFixed(1)}`)
      .join(' ');

  const flipped =
    state.axis === 'axis2' && Math.min(...traj.map(s => s.w[1])) < -1.0;

  return (
    <div style={{ padding: '0.8rem', textAlign: 'center' }}>
      <strong>משפט ציר הביניים (אפקט דז׳ניבקוב): פולהוד ו־ω(t)</strong>
      <svg
        viewBox="0 0 390 245"
        style={{ width: '100%', maxHeight: 250, display: 'block' }}
        direction="ltr"
        role="img"
        aria-label="למעלה מסלול התנע הזוויתי במערכת הגוף (פולהוד) ולמטה רכיבי המהירות הזוויתית בזמן"
      >
        <circle cx={cx} cy={cy} r={rSphere} fill="currentColor" opacity=".05" stroke="currentColor" strokeOpacity=".22" />
        <line x1={o[0]} y1={o[1]} x2={a1[0]} y2={a1[1]} stroke="#0c9687" opacity=".45" />
        <line x1={o[0]} y1={o[1]} x2={a2[0]} y2={a2[1]} stroke="#dc7234" opacity=".45" />
        <line x1={o[0]} y1={o[1]} x2={a3[0]} y2={a3[1]} stroke="#2d6a9f" opacity=".45" />
        <text x={a1[0] + 4} y={a1[1]} fill="#0c9687" fontSize="11">1</text>
        <text x={a2[0] + 4} y={a2[1]} fill="#dc7234" fontSize="11">2</text>
        <text x={a3[0] + 4} y={a3[1]} fill="#2d6a9f" fontSize="11">3</text>
        <polyline fill="none" stroke={flipped ? '#dc7234' : '#0c9687'} strokeWidth="2.4" points={polhode} />

        <line x1="28" y1="190" x2="364" y2="190" stroke="currentColor" opacity=".3" />
        <polyline fill="none" stroke="#0c9687" strokeWidth="2" points={lineOf(0)} />
        <polyline fill="none" stroke="#dc7234" strokeWidth="2.4" points={lineOf(1)} />
        <polyline fill="none" stroke="#2d6a9f" strokeWidth="1.8" strokeDasharray="5 3" points={lineOf(2)} />
        <text x="30" y="142" fill="currentColor" fontSize="11">ω₁, ω₂, ω₃</text>
        <text x="364" y="238" fill="currentColor" fontSize="11" textAnchor="end">t</text>
      </svg>

      <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', flexWrap: 'wrap', marginBlock: 6 }}>
        {([
          ['axis1', 'ציר קטן (I₁=1)'],
          ['axis2', 'ציר ביניים (I₂)'],
          ['axis3', 'ציר גדול (I₃=4)'],
        ] as [SpinAxis, string][]).map(([key, label]) => (
          <button
            key={key}
            class="btn"
            style={{ opacity: state.axis === key ? 1 : 0.65 }}
            onClick={() => set({ ...state, axis: key })}
          >
            {label}
          </button>
        ))}
      </div>

      <label style={{ display: 'block', marginBlock: 6 }}>
        מומנט ביניים I₂ (בין 1.2 ל־3.8) <bdi>{fmt(state.I2)}</bdi>
        <input
          dir="ltr"
          style={{ width: '100%', accentColor: '#0c9687' }}
          type="range"
          min="1.2"
          max="3.8"
          step="0.1"
          value={state.I2}
          onInput={e => set({ ...state, I2: Number(e.currentTarget.value) })}
        />
      </label>
      <label style={{ display: 'block', marginBlock: 6 }}>
        הפרעה התחלתית ε <bdi>{fmt(state.eps)}</bdi>
        <input
          dir="ltr"
          style={{ width: '100%', accentColor: '#0c9687' }}
          type="range"
          min="0.02"
          max="0.5"
          step="0.02"
          value={state.eps}
          onInput={e => set({ ...state, eps: Number(e.currentTarget.value) })}
        />
      </label>

      <output style={{ display: 'block', marginBlock: 6 }} aria-live="polite">
        <strong>{flipped ? 'היפוך מחזורי (לא יציב!)' : 'תנודה קטנה (יציב)'}</strong>
        <br />
        נשמרים במדויק: <bdi>T = {fmt(s0.T)}</bdi> · <bdi>|L| = {fmt(Lmag)}</bdi>
      </output>
      <button class="btn" onClick={() => set(initial)}>
        איפוס
      </button>
    </div>
  );
}
