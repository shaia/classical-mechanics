import { useEffect, useState } from 'preact/hooks';
import { subscribeSteps } from '~/ui/steps';
import { actionK, equilibrium, forcedH, fromActionAngle, toActionAngle, type Forced } from '../physics/canonical';

interface State {
  m: number;
  w: number;
  F: number;
  t: number;
  /** the action P, fixed by the initial state */
  P: number;
  /** the initial angle Q₀ */
  Q0: number;
}

const initial: State = { m: 1, w: 1, F: 0, t: 0, P: 1, Q0: 0 };
const fmt = (n: number) => Number(n.toFixed(3));
/** wrap into (−π, π] */
const wrap = (a: number) => {
  const b = a - 2 * Math.PI * Math.floor((a + Math.PI) / (2 * Math.PI));
  return b <= -Math.PI ? b + 2 * Math.PI : b;
};

export default function ActionAngleLab({ id = 'fig-9-6-laba' }: { id?: string }) {
  const [state, set] = useState<State>(initial);

  useEffect(
    () =>
      subscribeSteps(id, s =>
        set(prev => {
          const next = { ...prev };
          for (const key of ['m', 'w', 'F', 't', 'P', 'Q0'] as const) if (typeof s[key] === 'number') next[key] = s[key] as number;
          return next;
        }),
      ),
    [id],
  );

  const o: Forced = { m: state.m, w: state.w, F: state.F };
  const q0 = equilibrium(o);
  const angle = wrap(state.Q0 + state.w * state.t);
  const now = fromActionAngle(o, { q: angle, p: state.P });
  const back = toActionAngle(o, now);
  const H = forcedH(o, now);
  const K = actionK(o, { q: angle, p: state.P });
  const aq = Math.sqrt((2 * state.P) / (state.m * state.w));
  const ap = Math.sqrt(2 * state.P * state.m * state.w);

  // left panel: (q, p) with one scale for both axes, fitted to the orbit and the origin
  const qLo = Math.min(0, q0 - aq);
  const qHi = Math.max(0, q0 + aq);
  const k = Math.min(160 / (qHi - qLo || 1), 82 / ap);
  const lx = (q: number) => 100 + k * (q - (qLo + qHi) / 2);
  const ly = (p: number) => 100 - k * p;
  const ellipse = Array.from({ length: 121 }, (_, i) => {
    const a = (2 * Math.PI * i) / 120;
    return `${lx(q0 + aq * Math.sin(a)).toFixed(1)},${ly(ap * Math.cos(a)).toFixed(1)}`;
  }).join(' ');
  const trail = Array.from({ length: 41 }, (_, i) => {
    const s = fromActionAngle(o, { q: state.Q0 + (state.w * state.t * i) / 40, p: state.P });
    return `${lx(s.q).toFixed(1)},${ly(s.p).toFixed(1)}`;
  }).join(' ');

  // right panel: (Q, P), Q in (−π, π], P from 0 to 3.2
  const rx = (Q: number) => 290 + (88 * Q) / Math.PI;
  const ry = (P: number) => 185 - 52 * P;
  const swept = Math.min(2 * Math.PI, state.w * state.t);
  const start = wrap(state.Q0);
  const segments: [number, number][] = [];
  if (swept >= 2 * Math.PI - 1e-9) segments.push([-Math.PI, Math.PI]);
  else if (start + swept <= Math.PI) segments.push([start, start + swept]);
  else segments.push([start, Math.PI], [-Math.PI, start + swept - 2 * Math.PI]);

  function slider(key: keyof State, label: string, min: number, max: number, step: number) {
    return (
      <label style={{ display: 'block', marginBlock: 6 }}>
        {label} <bdi>{state[key]}</bdi>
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
      <strong>אותה תנועה בשני זוגות משתנים: מקום ותנע לעומת זווית ופעולה</strong>
      <svg
        viewBox="0 0 400 200"
        style={{ width: '100%', maxHeight: 260, display: 'block' }}
        direction="ltr"
        role="img"
        aria-label="משמאל מישור הפאזה של מתנד עם כוח קבוע ובו אליפסת האנרגיה סביב שיווי המשקל והמצב הנע; מימין מישור הזווית והפעולה שבו אותו מצב נע על קו אופקי"
      >
        <rect x="4" y="4" width="192" height="192" fill="none" stroke="currentColor" opacity=".2" />
        <line x1="4" y1={ly(0)} x2="196" y2={ly(0)} stroke="currentColor" opacity=".25" />
        <line x1={lx(0)} y1="4" x2={lx(0)} y2="196" stroke="currentColor" opacity=".25" />
        <line x1={lx(q0)} y1="10" x2={lx(q0)} y2="190" stroke="#dc7234" strokeDasharray="3 3" opacity=".7" />
        <polyline points={ellipse} fill="none" stroke="#0c9687" strokeWidth="1.6" />
        {state.t > 0 && <polyline points={trail} fill="none" stroke="#dc7234" strokeWidth="2.4" opacity=".6" />}
        <circle cx={lx(now.q)} cy={ly(now.p)} r="5" fill="#dc7234" />
        <g fill="currentColor" fontSize="11">
          <text x="192" y={ly(0) - 4} textAnchor="end">
            q
          </text>
          <text x={lx(0) + 4} y="16">
            p
          </text>
          <text x={lx(q0) + 3} y="196" fill="#dc7234">
            q₀
          </text>
        </g>

        <rect x="202" y="4" width="194" height="192" fill="none" stroke="currentColor" opacity=".2" />
        <line x1="202" y1={ry(0)} x2="396" y2={ry(0)} stroke="currentColor" opacity=".25" />
        <line x1={rx(0)} y1="8" x2={rx(0)} y2={ry(0)} stroke="currentColor" opacity=".25" />
        {[-Math.PI, Math.PI].map(Q => (
          <line x1={rx(Q)} y1="8" x2={rx(Q)} y2={ry(0)} stroke="currentColor" strokeDasharray="2 3" opacity=".35" />
        ))}
        <line x1={rx(-Math.PI)} y1={ry(state.P)} x2={rx(Math.PI)} y2={ry(state.P)} stroke="#0c9687" strokeWidth="1.6" />
        {state.t > 0 &&
          segments.map(([a, b]) => (
            <line x1={rx(a)} y1={ry(state.P)} x2={rx(b)} y2={ry(state.P)} stroke="#dc7234" strokeWidth="3" opacity=".6" />
          ))}
        <circle cx={rx(back.q)} cy={ry(state.P)} r="5" fill="#dc7234" />
        <g fill="currentColor" fontSize="11">
          <text x="392" y={ry(0) - 4} textAnchor="end">
            Q
          </text>
          <text x={rx(0) + 4} y="16">
            P
          </text>
          <text x={rx(-Math.PI)} y="196" textAnchor="middle">
            −π
          </text>
          <text x={rx(Math.PI)} y="196" textAnchor="middle">
            π
          </text>
        </g>
      </svg>

      {slider('m', 'מסה m', 0.5, 3, 0.05)}
      {slider('w', 'תדירות ω', 0.5, 3, 0.05)}
      {slider('F', 'כוח קבוע F', -3, 3, 0.1)}
      {slider('P', 'פעולה P', 0.1, 3, 0.05)}
      {slider('Q0', 'זווית התחלתית Q₀', -3.14, 3.14, 0.01)}
      {slider('t', 'זמן t', 0, 12.6, 0.05)}

      <output style={{ display: 'block', marginBlock: 6 }} aria-live="polite">
        <bdi>q = {fmt(now.q)}</bdi> · <bdi>p = {fmt(now.p)}</bdi> · <bdi>q₀ = F/mω² = {fmt(q0)}</bdi> · <bdi>Q = {fmt(back.q)}</bdi> ·{' '}
        <bdi>P = {fmt(back.p)}</bdi> · <bdi>ωt = {fmt(state.w * state.t)}</bdi> · <bdi>H = {fmt(H)}</bdi> · <bdi>K = {fmt(K)}</bdi>
      </output>

      <button class="btn" onClick={() => set(initial)}>
        איפוס
      </button>
    </div>
  );
}
