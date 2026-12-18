import { useEffect, useMemo, useState } from 'preact/hooks';
import { subscribeSteps } from '~/ui/steps';
import { observables, oscillator, type ObservableKind } from '../physics/hamiltonian';

interface State {
  kind: ObservableKind;
  w: number;
  t: number;
}

const initial: State = { kind: 'galilean', w: 0, t: 3 };
const s0 = { q: 1, p: 0.5 };
const T = 10;
const kinds: ObservableKind[] = ['energy', 'position', 'virial', 'initial', 'galilean'];
const names: Record<ObservableKind, string> = {
  energy: 'אנרגיה H',
  position: 'מקום q',
  virial: 'מכפלה qp',
  initial: 'מקום התחלתי q cos ωt − (p/ω) sin ωt',
  galilean: 'מטען בוסט K = q − pt',
};
const isKind = (v: unknown): v is ObservableKind => typeof v === 'string' && (kinds as string[]).includes(v);
const fmt = (n: number) => Number(n.toFixed(4));
const colors = { f: '#0c9687', bracket: '#dc7234', partial: '#2d6a9f', sum: '#c0392b' };

export default function ObservableLab({ id = 'fig-8-6-laba' }: { id?: string }) {
  const [state, set] = useState<State>(initial);

  useEffect(
    () =>
      subscribeSteps(id, s =>
        set(prev => ({
          kind: isKind(s.kind) ? s.kind : prev.kind,
          w: typeof s.w === 'number' ? s.w : prev.w,
          t: typeof s.t === 'number' ? s.t : prev.t,
        })),
      ),
    [id],
  );

  const { f, bracket, partial } = observables[state.kind];
  const samples = useMemo(
    () =>
      Array.from({ length: 201 }, (_, i) => {
        const t = (T * i) / 200;
        const s = oscillator(s0, t, state.w);
        const b = bracket(s, t, state.w);
        const d = partial(s, t, state.w);
        return { t, f: f(s, t, state.w), bracket: b, partial: d, sum: b + d };
      }),
    [state.kind, state.w],
  );
  const now = oscillator(s0, state.t, state.w);
  const value = f(now, state.t, state.w);
  const br = bracket(now, state.t, state.w);
  const pa = partial(now, state.t, state.w);
  const conserved = samples.every(r => Math.abs(r.sum) < 1e-9);

  const all = samples.flatMap(r => [r.f, r.bracket, r.partial, r.sum]);
  const top = Math.min(12, Math.max(1, ...all.map(Math.abs)));
  const x = (t: number) => 36 + (330 * t) / T;
  const y = (v: number) => 112 - 92 * Math.max(-1.05, Math.min(1.05, v / top));
  const line = (key: 'f' | 'bracket' | 'partial' | 'sum') =>
    samples.map(r => `${x(r.t).toFixed(1)},${y(r[key]).toFixed(1)}`).join(' ');

  // phase-plane inset: the oscillator state moving on its energy ellipse
  const px = (q: number) => 330 + 18 * Math.max(-3, Math.min(3, q));
  const py = (p: number) => 196 - 18 * Math.max(-2.2, Math.min(2.2, p));
  const orbit = Array.from({ length: 121 }, (_, i) => oscillator(s0, (T * i) / 120, state.w));

  function slider(key: 'w' | 't', label: string, min: number, max: number, step: number) {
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
      <strong>שני מקורות השינוי של גודל לאורך תנועת המתנד</strong>
      <svg
        viewBox="0 0 390 250"
        style={{ width: '100%', maxHeight: 260, display: 'block' }}
        direction="ltr"
        role="img"
        aria-label="הגודל הנבחר כפונקציה של הזמן, תרומת סוגר פואסון עם ההמילטוניאן, התרומה המפורשת בזמן וסכומן, ובפינה מצב המתנד במישור הפאזה"
      >
        <line x1="36" y1={y(0)} x2="366" y2={y(0)} stroke="currentColor" opacity=".3" />
        <line x1={x(state.t)} y1="16" x2={x(state.t)} y2="210" stroke="currentColor" opacity=".45" />
        <polyline fill="none" stroke={colors.f} strokeWidth="3" points={line('f')} />
        <polyline fill="none" stroke={colors.bracket} strokeWidth="2" points={line('bracket')} />
        <polyline fill="none" stroke={colors.partial} strokeWidth="2" strokeDasharray="6 4" points={line('partial')} />
        <polyline fill="none" stroke={colors.sum} strokeWidth="2" strokeDasharray="2 3" points={line('sum')} />
        <circle cx={x(state.t)} cy={y(value)} r="5" fill={colors.f} />
        <g fontSize="11" fill="currentColor">
          <text x="34" y={y(top) + 4} textAnchor="end">
            {fmt(top)}
          </text>
          <text x="34" y={y(-top) + 4} textAnchor="end">
            {fmt(-top)}
          </text>
          <text x="366" y={y(0) - 5} textAnchor="end">
            t
          </text>
        </g>
        <rect x="270" y="160" width="118" height="80" fill="currentColor" opacity=".05" />
        <polyline
          fill="none"
          stroke="currentColor"
          opacity=".5"
          points={orbit.map(s => `${px(s.q).toFixed(1)},${py(s.p).toFixed(1)}`).join(' ')}
        />
        <circle cx={px(now.q)} cy={py(now.p)} r="4" fill={colors.f} />
        <g fontSize="11" fill="currentColor">
          <text x="8" y="232">
            <tspan fill={colors.f}>f</tspan> · <tspan fill={colors.bracket}>{'{f,H}'}</tspan> ·{' '}
            <tspan fill={colors.partial}>∂f/∂t</tspan> · <tspan fill={colors.sum}>df/dt</tspan>
          </text>
        </g>
      </svg>

      <label style={{ display: 'block', marginBlock: 6 }}>
        הגודל הנבדק{' '}
        <select
          value={state.kind}
          onChange={e => {
            const v = e.currentTarget.value;
            if (isKind(v)) set({ ...state, kind: v });
          }}
        >
          {kinds.map(k => (
            <option value={k}>{names[k]}</option>
          ))}
        </select>
      </label>
      {slider('w', 'תדירות ω (אפס: חלקיק חופשי)', 0, 2, 0.05)}
      {slider('t', 'זמן t', 0, T, 0.05)}

      <output style={{ display: 'block', marginBlock: 6 }} aria-live="polite">
        מצב <bdi>
          (q, p) = ({fmt(now.q)}, {fmt(now.p)})
        </bdi>{' '}
        · ערך הגודל <bdi>f = {fmt(value)}</bdi>
        <br />
        <bdi>{'{f,H}'} = {fmt(br)}</bdi> · <bdi>∂f/∂t = {fmt(pa)}</bdi> · <bdi>df/dt = {fmt(br + pa)}</bdi>
        <br />
        <strong>{conserved ? 'הגודל נשמר לאורך כל התנועה' : 'הגודל משתנה לאורך התנועה'}</strong>
      </output>

      <button class="btn" onClick={() => set(initial)}>
        איפוס
      </button>
    </div>
  );
}
