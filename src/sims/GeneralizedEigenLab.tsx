import { useEffect, useState } from 'preact/hooks';
import { subscribeSteps } from '~/ui/steps';
import { charPoly2, coupledMatrices, solveGeneralizedEigen2 } from '../physics/smallosc2d';

interface State {
  m2: number;
  kc: number;
  k2: number;
}

const initial: State = { m2: 2, kc: 2, k2: 4 };
const fmt = (n: number) => Number(n.toFixed(3));

export default function GeneralizedEigenLab({ id = 'fig-6-3-laba' }: { id?: string }) {
  const [state, set] = useState<State>(initial);

  useEffect(
    () =>
      subscribeSteps(id, s =>
        set(prev => ({
          m2: typeof s.m2 === 'number' ? s.m2 : prev.m2,
          kc: typeof s.kc === 'number' ? s.kc : prev.kc,
          k2: typeof s.k2 === 'number' ? s.k2 : prev.k2,
        })),
      ),
    [id],
  );

  const { m2, kc, k2 } = state;
  const { M, K } = coupledMatrices(1, m2, 4, k2, kc);
  const eig = solveGeneralizedEigen2(M, K);

  // Left panel: characteristic polynomial det(K - lam M) over [0, lamMax]
  const lamMax = Math.max(12, Math.ceil(eig.w2[1] * 1.25));
  const polySamples = Array.from({ length: 121 }, (_, i) => {
    const lam = (lamMax * i) / 120;
    return [lam, charPoly2(M, K, lam)] as [number, number];
  });
  const pMin = Math.min(-2, ...polySamples.map(p => p[1]));
  const pMax = Math.max(4, ...polySamples.map(p => p[1]));

  const px = (lam: number) => 22 + (170 * lam) / lamMax;
  const py = (val: number) => 176 - (140 * (val - pMin)) / (pMax - pMin);

  // Right panel: mode vectors in (eta1, eta2)
  const cx = 300;
  const cy = 108;
  const scale = 68;
  const drawMode = (v: [number, number], color: string, label: string) => {
    const n = Math.hypot(v[0], v[1]) || 1;
    const ux = (scale * v[0]) / n;
    const uy = (-scale * v[1]) / n;
    return (
      <g>
        <line x1={cx - ux * 0.4} y1={cy - uy * 0.4} x2={cx + ux} y2={cy + uy} stroke={color} strokeWidth="3" />
        <circle cx={cx + ux} cy={cy + uy} r="4.5" fill={color} />
        <text x={cx + ux * 1.15} y={cy + uy * 1.15} fill={color} fontSize="13" textAnchor="middle">
          {label}
        </text>
      </g>
    );
  };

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
      <strong>פולינום אופייני ואורתוגונליות לפי מטריצת המסה</strong>
      <svg
        viewBox="0 0 400 205"
        style={{ width: '100%', maxHeight: 220, display: 'block' }}
        direction="ltr"
        role="img"
        aria-label="הפולינום האופייני det(K - ω²M) משמאל ווקטורי האופנים העצמיים מימין"
      >
        <line x1="22" y1={py(0)} x2="194" y2={py(0)} stroke="currentColor" opacity=".4" />
        <line x1="22" y1="24" x2="22" y2="180" stroke="currentColor" opacity=".4" />
        <polyline
          fill="none"
          stroke="#0c9687"
          strokeWidth="2.5"
          points={polySamples.map(([l, v]) => `${px(l).toFixed(1)},${py(v).toFixed(1)}`).join(' ')}
        />
        <circle cx={px(eig.w2[0])} cy={py(0)} r="5" fill="#0c9687" />
        <circle cx={px(eig.w2[1])} cy={py(0)} r="5" fill="#dc7234" />
        <text x="108" y="196" fill="currentColor" fontSize="12" textAnchor="middle">
          ω²
        </text>
        <text x="108" y="18" fill="currentColor" fontSize="12" textAnchor="middle">
          det(K − ω²M)
        </text>

        <line x1="222" y1={cy} x2="378" y2={cy} stroke="currentColor" opacity=".35" />
        <line x1={cx} y1="24" x2={cx} y2="190" stroke="currentColor" opacity=".35" />
        {drawMode(eig.modes[0], '#0c9687', 'v₁')}
        {drawMode(eig.modes[1], '#dc7234', 'v₂')}
        <text x="372" y={cy - 6} fill="currentColor" fontSize="12">
          η₁
        </text>
        <text x={cx + 8} y="32" fill="currentColor" fontSize="12">
          η₂
        </text>
      </svg>
      {slider('m2', 'מסה שנייה m₂ (כאשר m₁ = 1)', 0.5, 4, 0.1)}
      {slider('kc', 'קבוע צימוד k_c', 0.2, 6, 0.2)}
      {slider('k2', 'קשיחות חיצונית k₂ (כאשר k₁ = 4)', 1, 8, 0.2)}
      <output style={{ display: 'block', marginBlock: 8 }} aria-live="polite">
        <bdi>ω₁ = {fmt(eig.w[0])}</bdi> (<bdi>ω₁² = {fmt(eig.w2[0])}</bdi>) ·{' '}
        <bdi>ω₂ = {fmt(eig.w[1])}</bdi> (<bdi>ω₂² = {fmt(eig.w2[1])}</bdi>)
        <br />
        מכפלת מסה <bdi>v₁ᵀMv₂ = {fmt(eig.mDot)}</bdi> · מכפלה אוקלידית{' '}
        <bdi>v₁·v₂ = {fmt(eig.euclideanDot)}</bdi>
      </output>
      <button class="btn" onClick={() => set(initial)}>
        איפוס
      </button>
    </div>
  );
}
