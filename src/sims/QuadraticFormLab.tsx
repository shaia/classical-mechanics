import { useEffect, useState } from 'preact/hooks';
import { subscribeSteps } from '~/ui/steps';
import {
  contourEllipse2,
  det2,
  matVec2,
  quadForm2,
  solveGeneralizedEigen2,
  type Mat2,
  type Vec2,
} from '../physics/smallosc2d';

interface State {
  k12: number;
  m12: number;
  m2: number;
  angleDeg: number;
}

const initial: State = { k12: -1.5, m12: 0, m2: 1.5, angleDeg: 35 };
const fmt = (n: number) => Number(n.toFixed(3));

export default function QuadraticFormLab({ id = 'fig-6-2-laba' }: { id?: string }) {
  const [state, set] = useState<State>(initial);

  useEffect(
    () =>
      subscribeSteps(id, s =>
        set(prev => ({
          k12: typeof s.k12 === 'number' ? s.k12 : prev.k12,
          m12: typeof s.m12 === 'number' ? s.m12 : prev.m12,
          m2: typeof s.m2 === 'number' ? s.m2 : prev.m2,
          angleDeg: typeof s.angleDeg === 'number' ? s.angleDeg : prev.angleDeg,
        })),
      ),
    [id],
  );

  const { k12, m12, m2, angleDeg } = state;
  // Keep M positive definite: |m12| < sqrt(1 * m2)
  const maxM12 = Math.sqrt(m2) * 0.85;
  const safeM12 = Math.max(-maxM12, Math.min(maxM12, m12));
  const M: Mat2 = [
    [1, safeM12],
    [safeM12, m2],
  ];
  const K: Mat2 = [
    [4, k12],
    [k12, 4],
  ];

  const kPts = contourEllipse2(K, 1, 96);
  const mPts = contourEllipse2(M, 1, 96);
  const eig = solveGeneralizedEigen2(M, K);

  const theta = (angleDeg * Math.PI) / 180;
  const u: Vec2 = [Math.cos(theta), Math.sin(theta)];
  const Vval = quadForm2(K, u);
  const Tval = quadForm2(M, u);
  const force = matVec2(K, u).map(v => -v) as Vec2;

  const cx = 190;
  const cy = 118;
  const sc = 76;
  const toSvg = (pts: Vec2[]) =>
    pts.map(([x, y]) => `${(cx + sc * x).toFixed(1)},${(cy - sc * y).toFixed(1)}`).join(' ');

  const rOnK = Math.sqrt(1 / Math.max(1e-6, Vval));
  const px = cx + sc * rOnK * u[0];
  const py = cy - sc * rOnK * u[1];
  const fNorm = Math.hypot(force[0], force[1]) || 1;
  const fx = px + (36 * force[0]) / fNorm;
  const fy = py - (36 * force[1]) / fNorm;

  function slider(key: keyof State, label: string, min: number, max: number, step: number) {
    return (
      <label style={{ display: 'block', marginBlock: 8 }}>
        {label} <bdi>{fmt(state[key])}</bdi>
        <input
          dir="ltr"
          style={{ width: '100%', accentColor: '#0c9687' }}
          type="range"
          min={min}
          max={max}
          step={step}
          value={state[key]}
          onInput={e => set({ ...state, [key]: Number(e.currentTarget.value) })}
        />
      </label>
    );
  }

  return (
    <div style={{ padding: '0.8rem', textAlign: 'center' }}>
      <strong>אליפסות קשיחות ומסה במישור הקואורדינטות</strong>
      <svg
        viewBox="0 0 380 236"
        style={{ width: '100%', maxHeight: 240, display: 'block' }}
        direction="ltr"
        role="img"
        aria-label="אליפסות שוות אנרגיה של מטריצת הקשיחות ומטריצת המסה וכיוון הכוח המחזיר"
      >
        <path d={`M20 ${cy}H360M${cx} 14V222`} stroke="currentColor" opacity=".3" />
        <polygon points={toSvg(mPts)} fill="#dc72341a" stroke="#dc7234" strokeWidth="2" strokeDasharray="6 4" />
        <polygon points={toSvg(kPts)} fill="#0c968718" stroke="#0c9687" strokeWidth="2.5" />
        {eig.modes.map((v, i) => {
          const n = Math.hypot(v[0], v[1]) || 1;
          const dx = (92 * v[0]) / n;
          const dy = (-92 * v[1]) / n;
          return (
            <line
              key={i}
              x1={cx - dx}
              y1={cy - dy}
              x2={cx + dx}
              y2={cy + dy}
              stroke={i === 0 ? '#2d6a9f' : '#8e44ad'}
              strokeWidth="1.5"
              strokeDasharray="3 3"
              opacity=".75"
            />
          );
        })}
        <line x1={cx} y1={cy} x2={px} y2={py} stroke="currentColor" strokeWidth="1.5" opacity=".7" />
        <circle cx={px} cy={py} r="5" fill="#0c9687" />
        <line x1={px} y1={py} x2={fx} y2={fy} stroke="#dc7234" strokeWidth="2.5" />
        <circle cx={fx} cy={fy} r="3" fill="#dc7234" />
        <g fill="currentColor" fontSize="13">
          <text x="348" y={cy - 6}>η₁</text>
          <text x={cx + 8} y="24">η₂</text>
          <text x="24" y="24" fill="#0c9687">V = 1</text>
          <text x="24" y="42" fill="#dc7234">T = 1</text>
        </g>
      </svg>
      {slider('k12', 'צימוד קשיחות K₁₂', -3.2, 3.2, 0.1)}
      {slider('m12', 'צימוד קינטי M₁₂', -0.9, 0.9, 0.05)}
      {slider('m2', 'מסה שנייה M₂₂', 0.5, 3, 0.1)}
      {slider('angleDeg', 'כיוון ההעתק במעלות', 0, 180, 5)}
      <output style={{ display: 'block', marginBlock: 8 }} aria-live="polite">
        <bdi>det(K) = {fmt(det2(K))}</bdi> · <bdi>det(M) = {fmt(det2(M))}</bdi>
        <br />
        בכיוון הנבחר: <bdi>V(u) = {fmt(Vval)}</bdi> · <bdi>T(u) = {fmt(Tval)}</bdi>
        <br />
        תדירויות עצמיות בריבוע: <bdi>ω₁² = {fmt(eig.w2[0])}</bdi> · <bdi>ω₂² = {fmt(eig.w2[1])}</bdi>
      </output>
      <button class="btn" onClick={() => set(initial)}>
        איפוס
      </button>
    </div>
  );
}
