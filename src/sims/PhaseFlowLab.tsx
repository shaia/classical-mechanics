import { useEffect, useMemo, useState } from 'preact/hooks';
import { subscribeSteps } from '~/ui/steps';
import { adaptiveBlob, polygonArea, systems, type SystemKind } from '../physics/hamiltonian';

interface State {
  sys: SystemKind;
  t: number;
  q0: number;
  p0: number;
}

const initial: State = { sys: 'pendulum', t: 0, q0: 1, p0: 0 };
const RADIUS = 0.3;
const names: [SystemKind, string][] = [
  ['oscillator', 'מתנד הרמוני'],
  ['pendulum', 'מטוטלת'],
  ['doublewell', 'בור כפול'],
];
// fixed points: [q, kind] with kind e = elliptic (centre), h = hyperbolic (saddle)
const fixed: Record<SystemKind, [number, 'e' | 'h'][]> = {
  oscillator: [[0, 'e']],
  pendulum: [
    [0, 'e'],
    [-Math.PI, 'h'],
    [Math.PI, 'h'],
  ],
  doublewell: [
    [-1, 'e'],
    [0, 'h'],
    [1, 'e'],
  ],
};
const potential: Record<SystemKind, (q: number) => number> = {
  oscillator: q => (q * q) / 2,
  pendulum: q => -Math.cos(q),
  doublewell: q => q ** 4 / 4 - (q * q) / 2,
};
const levels: Record<SystemKind, number[]> = {
  oscillator: [0.125, 0.5, 1.125, 2, 3.125],
  pendulum: [-0.7, -0.2, 0.4, 1, 1.6, 2.4],
  doublewell: [-0.2, -0.08, 0, 0.3, 1, 2],
};
const fmt = (n: number) => Number(n.toFixed(3));

const px = (q: number) => 195 + 52 * q;
const py = (p: number) => 100 - 36 * p;

function contour(V: (q: number) => number, E: number, sign: number): string[] {
  const runs: string[][] = [[]];
  for (let i = 0; i <= 280; i++) {
    const q = -3.6 + (7.2 * i) / 280;
    const k = 2 * (E - V(q));
    if (k >= 0) runs[runs.length - 1].push(`${px(q).toFixed(1)},${py(sign * Math.sqrt(k)).toFixed(1)}`);
    else if (runs[runs.length - 1].length) runs.push([]);
  }
  return runs.filter(r => r.length > 1).map(r => r.join(' '));
}

export default function PhaseFlowLab({ id = 'fig-8-4-laba' }: { id?: string }) {
  const [state, set] = useState<State>(initial);

  useEffect(
    () =>
      subscribeSteps(id, s =>
        set(prev => ({
          sys: typeof s.sys === 'string' ? (s.sys as SystemKind) : prev.sys,
          t: typeof s.t === 'number' ? s.t : prev.t,
          q0: typeof s.q0 === 'number' ? s.q0 : prev.q0,
          p0: typeof s.p0 === 'number' ? s.p0 : prev.p0,
        })),
      ),
    [id],
  );

  const sys = systems[state.sys];
  const V = potential[state.sys];
  const blob0 = useMemo(() => adaptiveBlob(sys, { q: state.q0, p: state.p0 }, RADIUS, 0), [state.q0, state.p0]);
  const blob = useMemo(
    () => adaptiveBlob(sys, { q: state.q0, p: state.p0 }, RADIUS, state.t),
    [state.sys, state.t, state.q0, state.p0],
  );
  const area0 = polygonArea(blob0);
  const ratio = polygonArea(blob) / area0;
  const perimeter = (pts: { q: number; p: number }[]) =>
    pts.reduce((sum, u, i) => {
      const v = pts[(i + 1) % pts.length];
      return sum + Math.hypot(u.q - v.q, u.p - v.p);
    }, 0);
  const stretch = perimeter(blob) / perimeter(blob0);
  const centreH = sys.H({ q: state.q0, p: state.p0 });

  // arrows of X_H = (dH/dp, -dH/dq), all drawn with the same length
  const arrows: preact.JSX.Element[] = [];
  for (let i = 0; i < 15; i++) {
    for (let j = 0; j < 9; j++) {
      const q = -3.5 + i * 0.5;
      const p = -2.4 + j * 0.6;
      const vq = sys.velocity(p);
      const vp = -sys.force(q);
      const n = Math.hypot(vq, vp);
      if (n < 1e-9) continue;
      const x = px(q);
      const y = py(p);
      const dx = (11 * vq) / n;
      const dy = (-11 * vp) / n;
      const a = (Math.atan2(dy, dx) * 180) / Math.PI;
      arrows.push(
        <g opacity={0.25 + 0.5 * Math.min(1, n / 2)}>
          <line x1={x - dx / 2} y1={y - dy / 2} x2={x + dx / 2} y2={y + dy / 2} stroke="currentColor" strokeWidth="1" />
          <path d="M0 0L-4 -2V2Z" fill="currentColor" transform={`translate(${x + dx / 2} ${y + dy / 2}) rotate(${a})`} />
        </g>,
      );
    }
  }
  const pts = (list: { q: number; p: number }[]) => list.map(s => `${px(s.q).toFixed(1)},${py(s.p).toFixed(1)}`).join(' ');

  function slider(key: 't' | 'q0' | 'p0', label: string, min: number, max: number, step: number) {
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
      <strong>שדה הזרימה ההמילטוניאני, עקומות אנרגיה וחבילת מצבים נישאת</strong>
      <svg
        viewBox="0 0 390 200"
        style={{ width: '100%', maxHeight: 260, display: 'block' }}
        direction="ltr"
        role="img"
        aria-label="מישור הפאזה עם חצי שדה המהירויות, עקומות אנרגיה, נקודות שבת וחבילת מצבים עגולה שנישאת עם הזרימה"
      >
        <defs>
          <clipPath id={id + '-clip'}>
            <rect x="4" y="4" width="382" height="192" />
          </clipPath>
        </defs>
        <g clipPath={`url(#${id}-clip)`}>
          <line x1="4" y1={py(0)} x2="386" y2={py(0)} stroke="currentColor" opacity=".25" />
          <line x1={px(0)} y1="4" x2={px(0)} y2="196" stroke="currentColor" opacity=".25" />
          {arrows}
          {levels[state.sys].flatMap(E =>
            [1, -1].flatMap(sign =>
              contour(V, E, sign).map(points => (
                <polyline points={points} fill="none" stroke="#0c9687" strokeWidth={E === 0 || E === 1 ? 2 : 1.2} opacity=".7" />
              )),
            ),
          )}
          <polygon points={pts(blob0)} fill="#2d6a9f" opacity=".18" stroke="#2d6a9f" strokeDasharray="3 2" />
          <polygon points={pts(blob)} fill="#dc7234" opacity=".55" stroke="#dc7234" strokeWidth="1.2" />
          {fixed[state.sys].map(([q, kind]) =>
            kind === 'e' ? (
              <circle cx={px(q)} cy={py(0)} r="4" fill="none" stroke="currentColor" strokeWidth="2" />
            ) : (
              <path
                d={`M${px(q) - 4} ${py(0) - 4}L${px(q) + 4} ${py(0) + 4}M${px(q) - 4} ${py(0) + 4}L${px(q) + 4} ${py(0) - 4}`}
                stroke="currentColor"
                strokeWidth="2"
              />
            ),
          )}
        </g>
        <g fill="currentColor" fontSize="11">
          <text x="382" y={py(0) - 4} textAnchor="end">
            q
          </text>
          <text x={px(0) + 5} y="14">
            p
          </text>
        </g>
      </svg>

      <div role="group" aria-label="מערכת" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
        {names.map(([k, name]) => (
          <button
            class="btn"
            aria-pressed={state.sys === k}
            style={{ fontWeight: state.sys === k ? 700 : 400 }}
            onClick={() => set({ ...state, sys: k })}
          >
            {name}
          </button>
        ))}
      </div>
      {slider('t', 'זמן הזרימה t', 0, 8, 0.1)}
      {slider('q0', 'מרכז החבילה q₀', -3.5, 3.5, 0.05)}
      {slider('p0', 'מרכז החבילה p₀', -2, 2, 0.05)}

      <output style={{ display: 'block', marginBlock: 6 }} aria-live="polite">
        יחס שטחים <bdi>A(t)/A(0) = {fmt(ratio)}</bdi> · יחס היקפים <bdi>{fmt(stretch)}</bdi> · אנרגיית המרכז{' '}
        <bdi>H = {fmt(centreH)}</bdi>
      </output>

      <button class="btn" onClick={() => set(initial)}>
        איפוס
      </button>
    </div>
  );
}
