import { useEffect, useState } from 'preact/hooks';
import { subscribeSteps } from '~/ui/steps';
import { circleScale, oscH, oscMotion, scalingCheck, type Oscillator } from '../physics/canonical';
import type { PhasePoint } from '../physics/hamiltonian';

interface State {
  a: number;
  b: number;
  m: number;
  w: number;
  t: number;
}

const initial: State = { a: 2, b: 0.5, m: 1, w: 1, t: 1 };
const start: PhasePoint = { q: 1, p: 0 };
const fmt = (n: number) => Number(n.toFixed(3));
const num = (v: unknown, prev: number) => (typeof v === 'number' && Number.isFinite(v) ? v : prev);

export default function ScalingLab({ id = 'fig-9-1-laba' }: { id?: string }) {
  const [state, set] = useState<State>(initial);

  useEffect(
    () =>
      subscribeSteps(id, s =>
        set(prev => ({
          a: num(s.a, prev.a),
          b: num(s.b, prev.b),
          m: num(s.m, prev.m),
          w: num(s.w, prev.w),
          t: num(s.t, prev.t),
        })),
      ),
    [id],
  );

  const { a, b, m, w, t } = state;
  const o: Oscillator = { m, w };
  const s = oscMotion(o, start, t);
  const E = oscH(o, s);
  const c = scalingCheck(o, a, b, s);
  // actual rates in the new variables against what Hamilton's equations with K(Q,P) = H predict
  const Q = a * s.q;
  const P = b * s.p;
  const Pdot = b * (-m * w * w * s.q);
  const KQ = (m * w * w * Q) / (a * a);
  const actual = { q: c.Qdot, p: Pdot };
  const predicted = { q: c.KP, p: -KQ };
  const ratio = Math.abs(predicted.q) > 1e-9 ? actual.q / predicted.q : Math.abs(predicted.p) > 1e-9 ? actual.p / predicted.p : NaN;
  const canonical = Math.abs(a * b - 1) < 1e-6;
  const circle = Math.abs(a - b * m * w) < 1e-3 * Math.max(1, a);

  // both panels share one scale, so equal areas look equal
  const half = 1.15 * Math.max(1, m * w, a, b * m * w);
  const R = 82;
  const k = R / half;
  const panels = [
    { cx: 100, title: '(q, p)', semi: [1, m * w], pt: s, xs: 'q', ys: 'p' },
    { cx: 300, title: '(Q, P)', semi: [a, b * m * w], pt: { q: Q, p: P }, xs: 'Q', ys: 'P' },
  ];
  const cy = 112;
  const clip = (v: number) => Math.max(-half, Math.min(half, v));
  // velocity arrows drawn at a fixed length scale
  const vScale = 0.35 * Math.min(1, 2 / Math.max(1e-9, Math.hypot(actual.q, actual.p), Math.hypot(predicted.q, predicted.p)));

  function arrow(x1: number, y1: number, d: PhasePoint, color: string, dashed = false) {
    const x2 = x1 + k * vScale * d.q;
    const y2 = y1 - k * vScale * d.p;
    const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
    return (
      <g>
        <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth="2.4" strokeDasharray={dashed ? '5 4' : undefined} />
        {Math.hypot(x2 - x1, y2 - y1) > 6 && <path d="M0 0L-8 -4V4Z" fill={color} transform={`translate(${x2} ${y2}) rotate(${ang})`} />}
      </g>
    );
  }

  function slider(key: keyof State, label: string, min: number, max: number, step: number) {
    return (
      <label style={{ display: 'block', marginBlock: 6 }}>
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
      <strong>מתיחת הצירים Q=aq, P=bp במתנד הרמוני</strong>
      <svg
        viewBox="0 0 400 230"
        style={{ width: '100%', maxHeight: 250, display: 'block' }}
        direction="ltr"
        role="img"
        aria-label="שני מישורי פאזה: אליפסת האנרגיה של המתנד במשתנים הישנים ותמונתה אחרי מתיחת הצירים, עם המצב הנע וחצי המהירות בפועל ולפי משוואות המילטון"
      >
        {panels.map((pan, i) => (
          <g>
            <rect x={pan.cx - R} y={cy - R} width={2 * R} height={2 * R} fill="currentColor" opacity=".04" />
            <line x1={pan.cx - R} y1={cy} x2={pan.cx + R} y2={cy} stroke="currentColor" opacity=".3" />
            <line x1={pan.cx} y1={cy - R} x2={pan.cx} y2={cy + R} stroke="currentColor" opacity=".3" />
            <text x={pan.cx + R - 4} y={cy - 5} fill="currentColor" fontSize="12" textAnchor="end">
              {pan.xs}
            </text>
            <text x={pan.cx + 5} y={cy - R + 12} fill="currentColor" fontSize="12">
              {pan.ys}
            </text>
            <text x={pan.cx} y={cy - R - 6} fill="currentColor" fontSize="12" textAnchor="middle">
              {pan.title}
            </text>
            <polyline
              fill={i ? '#0c9687' : 'currentColor'}
              fillOpacity={i ? 0.12 : 0.06}
              stroke={i ? '#0c9687' : 'currentColor'}
              strokeWidth="2"
              points={Array.from({ length: 121 }, (_, j) => {
                const f = (2 * Math.PI * j) / 120;
                return `${(pan.cx + k * clip(pan.semi[0] * Math.cos(f))).toFixed(1)},${(cy - k * clip(pan.semi[1] * Math.sin(f))).toFixed(1)}`;
              }).join(' ')}
            />
            <circle cx={pan.cx + k * clip(pan.pt.q)} cy={cy - k * clip(pan.pt.p)} r="5.5" fill="#dc7234" />
          </g>
        ))}
        {arrow(300 + k * clip(Q), cy - k * clip(P), actual, '#c0392b')}
        {arrow(300 + k * clip(Q), cy - k * clip(P), predicted, '#2d6a9f', true)}
        <text x="200" y="226" fontSize="11" fill="currentColor" textAnchor="middle">
          אדום: מהירות בפועל (Q̇, Ṗ) · כחול מקווקו: לפי המילטון (∂K/∂P, −∂K/∂Q)
        </text>
      </svg>

      {slider('a', 'מקדם המקום a', 0.3, 3, 0.01)}
      {slider('b', 'מקדם התנע b', 0.2, 3, 0.01)}
      {slider('m', 'מסה m', 0.5, 3, 0.1)}
      {slider('w', 'תדירות ω', 0.5, 3, 0.1)}
      {slider('t', 'זמן t', 0, 6.3, 0.05)}

      <output style={{ display: 'block', marginBlock: 6 }} aria-live="polite">
        סוגר <bdi>{'{Q,P}'} = ab = {fmt(c.bracket)}</bdi> · יחס שטחים <bdi>{fmt(c.area)}</bdi> · אנרגיה <bdi>E = {fmt(E)}</bdi>
        <br />
        <bdi>Q̇ = {fmt(c.Qdot)}</bdi> · <bdi>∂K/∂P = {fmt(c.KP)}</bdi> · יחס <bdi>{Number.isFinite(ratio) ? fmt(ratio) : '—'}</bdi>
        <br />
        <strong>{canonical ? 'השינוי קנוני: משוואות המילטון נשמרות עם K=H' : 'השינוי אינו קנוני: המהירות בפועל שונה פי ab מן התחזית'}</strong>
        {circle && (
          <>
            <br />
            האליפסה החדשה היא מעגל ברדיוס <bdi>{fmt(a)}</bdi>
          </>
        )}
      </output>

      <button
        class="btn"
        onClick={() => {
          const r = circleScale(o);
          set({ ...state, a: r, b: 1 / r });
        }}
      >
        מעגל: a=√(mω), b=1/a
      </button>{' '}
      <button class="btn" onClick={() => set(initial)}>
        איפוס
      </button>
    </div>
  );
}
