import { useEffect, useMemo, useState } from 'preact/hooks';
import { subscribeSteps } from '~/ui/steps';
import {
  SEPARATRIX,
  action,
  angleOf,
  frequency,
  momentum,
  motion,
  periodNumeric,
  rotates,
  turningPoint,
  wrap2pi,
  wrapPi,
  type ActionSystem,
} from '../physics/actionarea';

interface State {
  sys: ActionSystem;
  E: number;
  t: number;
}

const initial: State = { sys: 'osc', E: 1, t: 0 };
const TMAX = 20;
const DT = 0.005;
const TWO_PI = 2 * Math.PI;
const names: [ActionSystem, string][] = [
  ['osc', 'מתנד q²/2'],
  ['box', 'קופסה |q|≤1'],
  ['quartic', 'פוטנציאל q⁴/4'],
  ['pendulum', 'מטוטלת 1−cos q'],
];
/** half-width of the q axis in the phase plane and in q(t), per system */
const qRange: Record<ActionSystem, number> = { osc: 3, box: 1.25, quartic: 2.2, pendulum: Math.PI };
const fmt = (n: number) => (Number.isFinite(n) ? Number(n.toFixed(3)).toString() : '∞');

/** Split a sampled curve wherever it jumps (angle wrap-around), so no line crosses the panel. */
function runs(points: [number, number][], jump: number): string[] {
  const out: string[][] = [[]];
  points.forEach(([x, y], i) => {
    if (i > 0 && Math.abs(y - points[i - 1][1]) > jump) out.push([]);
    out[out.length - 1].push(`${x.toFixed(1)},${y.toFixed(1)}`);
  });
  return out.filter(r => r.length > 1).map(r => r.join(' '));
}

export default function ActionAreaLab({ id = 'fig-10-5-laba' }: { id?: string }) {
  const [state, set] = useState<State>(initial);

  useEffect(
    () =>
      subscribeSteps(id, s =>
        set(prev => ({
          sys: typeof s.sys === 'string' ? (s.sys as ActionSystem) : prev.sys,
          E: typeof s.E === 'number' ? s.E : prev.E,
          t: typeof s.t === 'number' ? s.t : prev.t,
        })),
      ),
    [id],
  );

  const { sys, E, t } = state;
  const run = useMemo(() => {
    const J = action(sys, E);
    const w = frequency(sys, E);
    const T = periodNumeric(sys, E);
    const path = motion(sys, E, TMAX, DT);
    const angles = path.filter((_, i) => i % 40 === 0).map(({ t, s }) => ({ t, w: angleOf(sys, E, s, w) }));
    return { J, w, T, path, angles };
  }, [sys, E]);

  const now = run.path[Math.min(run.path.length - 1, Math.round(t / DT))].s;
  const wNow = angleOf(sys, E, now, run.w);
  const spin = rotates(sys, E);
  const qShown = (q: number) => (sys === 'pendulum' ? wrapPi(q) : q);

  // left panel: phase plane, q in ±qRange, p in ±3.2
  const R = qRange[sys];
  const lx = (q: number) => 100 + (90 * q) / R;
  const ly = (p: number) => 113 - 32 * p;
  const top = turningPoint(sys, E);
  const upper: [number, number][] = [];
  if (top === null) {
    for (let i = 0; i <= 160; i++) {
      const q = -Math.PI + (TWO_PI * i) / 160;
      upper.push([q, momentum(sys, E, q)]);
    }
  } else {
    for (let i = 0; i <= 120; i++) {
      const q = top * Math.sin(-Math.PI / 2 + (Math.PI * i) / 120);
      upper.push([q, momentum(sys, E, q)]);
    }
  }
  const pts = (list: [number, number][]) => list.map(([q, p]) => `${lx(q).toFixed(1)},${ly(p).toFixed(1)}`).join(' ');
  const lower = upper.map(([q, p]) => [q, -p] as [number, number]).reverse();
  const area =
    top === null ? pts([[-Math.PI, 0], ...upper, [Math.PI, 0]]) : pts([...upper, ...lower]);
  const separatrix: [number, number][] = Array.from({ length: 121 }, (_, i) => {
    const q = -Math.PI + (TWO_PI * i) / 120;
    return [q, momentum('pendulum', SEPARATRIX, q)];
  });

  // right panel: w(t) above, q(t) below, t from 0 to TMAX
  const rx = (time: number) => 212 + (180 * time) / TMAX;
  const wy = (w: number) => 104 - (88 * w) / TWO_PI;
  const qy = (q: number) => 170 - (46 * q) / R;
  const line = runs(
    Array.from({ length: 401 }, (_, i) => {
      const time = (TMAX * i) / 400;
      return [rx(time), wy(wrap2pi(run.w * time))] as [number, number];
    }),
    40,
  );
  const qCurve = runs(
    run.path.filter((_, i) => i % 10 === 0).map(({ t: time, s }) => [rx(time), qy(qShown(s.q))] as [number, number]),
    40,
  );

  function slider(key: 'E' | 't', label: string, min: number, max: number, step: number) {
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
      <strong>השטח שמקיף המסלול נותן את הפעולה, והזווית גדלה בקצב קבוע</strong>
      <svg
        viewBox="0 0 400 230"
        style={{ width: '100%', maxHeight: 300, display: 'block' }}
        direction="ltr"
        role="img"
        aria-label="משמאל עקומת האנרגיה במישור המקום והתנע והשטח שהיא מקיפה, שחלקי שתי פאי הוא הפעולה; מימין המשתנה הזוויתי כתלות בזמן, קו ישר שחוזר לאפס בכל מחזור, ומתחתיו המקום כתלות בזמן"
      >
        <rect x="4" y="4" width="192" height="218" fill="none" stroke="currentColor" opacity=".2" />
        <line x1="4" y1={ly(0)} x2="196" y2={ly(0)} stroke="currentColor" opacity=".25" />
        <line x1={lx(0)} y1="8" x2={lx(0)} y2="218" stroke="currentColor" opacity=".25" />
        {sys === 'pendulum' && (
          <g fill="none" stroke="currentColor" strokeDasharray="3 3" opacity=".45">
            <polyline points={pts(separatrix)} />
            <polyline points={pts(separatrix.map(([q, p]) => [q, -p]))} />
          </g>
        )}
        {sys === 'box' &&
          [-1, 1].map(q => <line x1={lx(q)} y1="8" x2={lx(q)} y2="218" stroke="currentColor" strokeWidth="2" opacity=".4" />)}
        <polygon points={area} fill="#0c9687" fillOpacity=".2" stroke="none" />
        <polyline points={pts(upper)} fill="none" stroke="#0c9687" strokeWidth="1.8" />
        <polyline
          points={pts(lower)}
          fill="none"
          stroke="#0c9687"
          strokeWidth="1.8"
          strokeDasharray={spin ? '4 3' : undefined}
          opacity={spin ? 0.5 : 1}
        />
        <circle cx={lx(qShown(now.q))} cy={ly(now.p)} r="5" fill="#dc7234" />
        <g fill="currentColor" fontSize="11">
          <text x="192" y={ly(0) - 4} textAnchor="end">
            q
          </text>
          <text x={lx(0) + 4} y="18">
            p
          </text>
          <text x="10" y="216" fill="#0c9687">
            2πJ = {fmt(TWO_PI * run.J)}
          </text>
        </g>

        <rect x="204" y="4" width="192" height="218" fill="none" stroke="currentColor" opacity=".2" />
        <line x1={rx(0)} y1={wy(0)} x2={rx(TMAX)} y2={wy(0)} stroke="currentColor" opacity=".3" />
        <line x1={rx(0)} y1={wy(TWO_PI)} x2={rx(TMAX)} y2={wy(TWO_PI)} stroke="currentColor" strokeDasharray="2 3" opacity=".3" />
        <line x1={rx(0)} y1={qy(0)} x2={rx(TMAX)} y2={qy(0)} stroke="currentColor" opacity=".3" />
        {line.map(points => (
          <polyline points={points} fill="none" stroke="#0c9687" strokeWidth="1.3" opacity=".8" />
        ))}
        {run.angles.map(a => (
          <circle cx={rx(a.t)} cy={wy(a.w)} r="1.8" fill="#dc7234" />
        ))}
        {qCurve.map(points => (
          <polyline points={points} fill="none" stroke="#0c9687" strokeWidth="1.6" />
        ))}
        <line x1={rx(t)} y1="8" x2={rx(t)} y2="218" stroke="#dc7234" opacity=".6" />
        <circle cx={rx(t)} cy={wy(wNow)} r="4" fill="#dc7234" />
        <circle cx={rx(t)} cy={qy(qShown(now.q))} r="4" fill="#dc7234" />
        <g fill="currentColor" fontSize="11">
          <text x={rx(0) - 3} y={wy(TWO_PI) + 4} textAnchor="end">
            2π
          </text>
          <text x={rx(0) + 3} y="16">
            w
          </text>
          <text x={rx(0) + 3} y="128">
            q
          </text>
          <text x="392" y={qy(0) - 4} textAnchor="end">
            t
          </text>
        </g>
      </svg>

      <div role="group" aria-label="מערכת" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
        {names.map(([k, name]) => (
          <button
            class="btn"
            aria-pressed={sys === k}
            style={{ fontWeight: sys === k ? 700 : 400 }}
            onClick={() => set({ ...state, sys: k })}
          >
            {name}
          </button>
        ))}
      </div>
      {slider('E', 'אנרגיה E', 0.05, 4, 0.01)}
      {slider('t', 'זמן t', 0, TMAX, 0.05)}

      <output style={{ display: 'block', marginBlock: 6 }} aria-live="polite">
        <bdi>J = {fmt(run.J)}</bdi> · <bdi>ω = dE/dJ = {fmt(run.w)}</bdi> · <bdi>T (משוואות המילטון) = {fmt(run.T)}</bdi> ·{' '}
        <bdi>2π/ω = {fmt(run.w > 0 ? TWO_PI / run.w : Infinity)}</bdi> · <bdi>q = {fmt(qShown(now.q))}</bdi> ·{' '}
        <bdi>p = {fmt(now.p)}</bdi> · <bdi>w = {fmt(wNow)}</bdi> · <bdi>ωt mod 2π = {fmt(wrap2pi(run.w * t))}</bdi>
      </output>

      <button class="btn" onClick={() => set(initial)}>
        איפוס
      </button>
    </div>
  );
}
