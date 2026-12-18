import { useEffect, useMemo, useState } from 'preact/hooks';
import { subscribeSteps } from '~/ui/steps';
import { systems, trajectory, type Method, type PhasePoint } from '../physics/hamiltonian';

type Sys = 'oscillator' | 'pendulum';

interface State {
  method: Method;
  dt: number;
  sys: Sys;
  q0: number;
}

const initial: State = { method: 'euler', dt: 0.1, sys: 'oscillator', q0: 1 };
const DURATION = 30;
const methods: [Method, string][] = [
  ['euler', 'אוילר מפורש'],
  ['symplectic', 'אוילר סימפלקטי'],
  ['leapfrog', 'קפיצת צפרדע'],
  ['rk4', 'רונגה־קוטה 4'],
];
const sysNames: [Sys, string][] = [
  ['oscillator', 'מתנד הרמוני'],
  ['pendulum', 'מטוטלת'],
];
const fmt = (n: number) => (Math.abs(n) >= 1e4 ? n.toExponential(2) : Number(n.toPrecision(3)).toString());

/** Energy measured from the bottom of the well, so the relative error never divides by zero. */
const floor = (sys: Sys) => (sys === 'pendulum' ? -1 : 0);

function integratorRun(state: State) {
  const sys = systems[state.sys];
  const n = Math.round(DURATION / state.dt);
  const path = trajectory(sys, { q: state.q0, p: 0 }, state.dt, n, state.method);
  const E0 = sys.H(path[0]) - floor(state.sys);
  const errors = path.map(s => (sys.H(s) - floor(state.sys) - E0) / E0);
  return { path, errors, E0, n, final: errors[n], worst: Math.max(...errors.map(Math.abs)) };
}

export default function IntegratorLab({ id = 'fig-8-3-laba' }: { id?: string }) {
  const [state, set] = useState<State>(initial);

  useEffect(
    () =>
      subscribeSteps(id, s =>
        set(prev => ({
          method: typeof s.method === 'string' ? (s.method as Method) : prev.method,
          dt: typeof s.dt === 'number' ? s.dt : prev.dt,
          sys: typeof s.sys === 'string' ? (s.sys as Sys) : prev.sys,
          q0: typeof s.q0 === 'number' ? s.q0 : prev.q0,
        })),
      ),
    [id],
  );

  const run = useMemo(() => integratorRun(state), [state.method, state.dt, state.sys, state.q0]);
  const H0 = run.E0 + floor(state.sys);

  // Phase plane: q in [-3.6, 3.6], p in [-2.6, 2.6]
  const px = (q: number) => 195 + 48 * Math.max(-3.9, Math.min(3.9, q));
  const py = (p: number) => 72 - 24 * Math.max(-2.9, Math.min(2.9, p));
  const V = (q: number) => (state.sys === 'pendulum' ? -Math.cos(q) : (q * q) / 2);
  const branch = (sign: number) => {
    const runs: string[][] = [[]];
    for (let i = 0; i <= 240; i++) {
      const q = -3.6 + (7.2 * i) / 240;
      const k = 2 * (H0 - V(q));
      if (k >= 0) runs[runs.length - 1].push(`${px(q).toFixed(1)},${py(sign * Math.sqrt(k)).toFixed(1)}`);
      else if (runs[runs.length - 1].length) runs.push([]);
    }
    return runs.filter(r => r.length > 1).map(r => r.join(' '));
  };
  const stride = Math.max(1, Math.floor(run.path.length / 1500));
  const shown = run.path.filter((_, i) => i % stride === 0);
  const pathPts = shown.map((s: PhasePoint) => `${px(s.q).toFixed(1)},${py(s.p).toFixed(1)}`).join(' ');

  // Energy error panel below
  const scale = Math.max(1e-6, run.worst);
  const ex = (i: number) => 30 + (340 * i) / run.n;
  const ey = (e: number) => 205 - 38 * (e / scale);
  const errPts = run.errors
    .filter((_, i) => i % stride === 0)
    .map((e, j) => `${ex(j * stride).toFixed(1)},${ey(e).toFixed(1)}`)
    .join(' ');

  const bad = run.worst > 0.1;

  return (
    <div style={{ padding: '0.8rem', textAlign: 'center' }}>
      <strong>מסלול נומרי במישור הפאזה ושגיאת האנרגיה לאורך 30 יחידות זמן</strong>
      <svg
        viewBox="0 0 390 255"
        style={{ width: '100%', maxHeight: 260, display: 'block' }}
        direction="ltr"
        role="img"
        aria-label="למעלה עקומת האנרגיה המדויקת והמסלול הנומרי במישור המקום והתנע, ולמטה השגיאה היחסית באנרגיה כתלות בזמן"
      >
        <defs>
          <clipPath id={id + '-clip'}>
            <rect x="8" y="2" width="374" height="140" />
          </clipPath>
        </defs>
        <line x1="8" y1={py(0)} x2="382" y2={py(0)} stroke="currentColor" opacity=".25" />
        <line x1={px(0)} y1="2" x2={px(0)} y2="142" stroke="currentColor" opacity=".25" />
        <g clipPath={`url(#${id}-clip)`}>
          {[1, -1].flatMap(sign =>
            branch(sign).map(points => (
              <polyline points={points} fill="none" stroke="#0c9687" strokeWidth="3" opacity=".55" />
            )),
          )}
          <polyline points={pathPts} fill="none" stroke={bad ? '#dc7234' : '#2d6a9f'} strokeWidth="1.3" />
          <circle cx={px(state.q0)} cy={py(0)} r="4" fill="#0c9687" />
        </g>
        <g fill="currentColor" fontSize="11">
          <text x="376" y={py(0) - 4} textAnchor="end">
            q
          </text>
          <text x={px(0) + 5} y="12">
            p
          </text>
        </g>

        <line x1="30" y1="205" x2="370" y2="205" stroke="currentColor" opacity=".3" />
        <line x1="30" y1="160" x2="30" y2="250" stroke="currentColor" opacity=".3" />
        <polyline points={errPts} fill="none" stroke={bad ? '#dc7234' : '#2d6a9f'} strokeWidth="1.8" />
        <g fill="currentColor" fontSize="10">
          <text x="34" y="164">
            ΔE/E₀ (±{fmt(scale)})
          </text>
          <text x="368" y="219" textAnchor="end">
            t
          </text>
        </g>
      </svg>

      <div role="group" aria-label="שיטת אינטגרציה" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
        {methods.map(([m, name]) => (
          <button
            class="btn"
            aria-pressed={state.method === m}
            style={{ fontWeight: state.method === m ? 700 : 400 }}
            onClick={() => set({ ...state, method: m })}
          >
            {name}
          </button>
        ))}
      </div>
      <div role="group" aria-label="מערכת" style={{ display: 'flex', gap: 6, justifyContent: 'center', marginTop: 6 }}>
        {sysNames.map(([k, name]) => (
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
      <label style={{ display: 'block', marginBlock: 6 }}>
        צעד זמן Δt <bdi>{state.dt}</bdi>
        <input
          dir="ltr"
          style={{ width: '100%', accentColor: '#0c9687' }}
          type="range"
          min={0.02}
          max={0.5}
          step={0.01}
          value={state.dt}
          onInput={e => set({ ...state, dt: Number(e.currentTarget.value) })}
        />
      </label>
      <label style={{ display: 'block', marginBlock: 6 }}>
        מקום התחלתי q₀ (ממנוחה) <bdi>{state.q0}</bdi>
        <input
          dir="ltr"
          style={{ width: '100%', accentColor: '#0c9687' }}
          type="range"
          min={0.2}
          max={3}
          step={0.05}
          value={state.q0}
          onInput={e => set({ ...state, q0: Number(e.currentTarget.value) })}
        />
      </label>

      <output style={{ display: 'block', marginBlock: 6 }} aria-live="polite">
        מספר צעדים <bdi>{run.n}</bdi> · שגיאה יחסית בסוף <bdi>{fmt(run.final)}</bdi> · שגיאה מרבית{' '}
        <bdi>{fmt(run.worst)}</bdi>
      </output>

      <button class="btn" onClick={() => set(initial)}>
        איפוס
      </button>
    </div>
  );
}
