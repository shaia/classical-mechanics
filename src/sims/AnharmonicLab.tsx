import { useEffect, useMemo, useState } from 'preact/hooks';
import { subscribeSteps } from '~/ui/steps';
import {
  analyzeAnharmonic,
  poincareLindstedtQ,
  potentialV,
  simulateAnharmonic,
} from '../physics/anharmonic';

interface State {
  A: number;
  beta: number;
  alpha: number;
}

const initial: State = { A: 0.7, beta: 0.0, alpha: 0.5 };
const fmt = (n: number) => (Number.isFinite(n) ? Number(n.toFixed(4)) : 'בריחה');

export default function AnharmonicLab({ id = 'fig-6-7-laba' }: { id?: string }) {
  const [state, set] = useState<State>(initial);

  useEffect(
    () =>
      subscribeSteps(id, s =>
        set(prev => ({
          A: typeof s.A === 'number' ? s.A : prev.A,
          beta: typeof s.beta === 'number' ? s.beta : prev.beta,
          alpha: typeof s.alpha === 'number' ? s.alpha : prev.alpha,
        })),
      ),
    [id],
  );

  const params = { omega0: 1, beta: state.beta, alpha: state.alpha };
  const summary = useMemo(() => analyzeAnharmonic(params, state.A, 0.005), [state.A, state.beta, state.alpha]);
  const traj = useMemo(() => simulateAnharmonic(params, state.A, 18, 0.025), [state.A, state.beta, state.alpha]);

  // Top panel: potential V(q) vs quadratic 0.5*q^2
  const qSpan = 1.6;
  const vMax = Math.max(1.2, summary.energy0 * 1.4);
  const vx = (q: number) => 195 + (145 * q) / qSpan;
  const vy = (v: number) => 104 - (86 * Math.max(-0.2, Math.min(vMax, v))) / vMax;

  const vPts = Array.from({ length: 121 }, (_, i) => {
    const q = -qSpan + (2 * qSpan * i) / 120;
    return `${vx(q).toFixed(1)},${vy(potentialV(params, q)).toFixed(1)}`;
  }).join(' ');
  const qPts = Array.from({ length: 121 }, (_, i) => {
    const q = -qSpan + (2 * qSpan * i) / 120;
    return `${vx(q).toFixed(1)},${vy(0.5 * q * q).toFixed(1)}`;
  }).join(' ');

  // Bottom panel: exact q(t) vs harmonic A cos(t) vs Poincare-Lindstedt
  const tMax = 18;
  const yScale = Math.max(1.0, state.A * 1.35);
  const tx = (t: number) => 30 + (336 * t) / tMax;
  const ty = (q: number) => 186 - 46 * Math.max(-1.1, Math.min(1.1, q / yScale));

  const exactLine = traj
    .filter((_, i) => i % 2 === 0)
    .map(s => `${tx(s.t).toFixed(1)},${ty(s.q).toFixed(1)}`)
    .join(' ');
  const harmLine = traj
    .filter((_, i) => i % 2 === 0)
    .map(s => `${tx(s.t).toFixed(1)},${ty(state.A * Math.cos(s.t)).toFixed(1)}`)
    .join(' ');
  const plLine = traj
    .filter((_, i) => i % 2 === 0)
    .map(s => `${tx(s.t).toFixed(1)},${ty(poincareLindstedtQ(params, state.A, s.t)).toFixed(1)}`)
    .join(' ');

  function slider(key: keyof State, label: string, min: number, max: number, step: number) {
    return (
      <label style={{ display: 'block', marginBlock: 6 }}>
        {label} <bdi>{Number(state[key].toFixed(2))}</bdi>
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
      <strong>פוטנציאל אנהרמוני, הסטת תדירות והסטת ממוצע</strong>
      <svg
        viewBox="0 0 390 245"
        style={{ width: '100%', maxHeight: 250, display: 'block' }}
        direction="ltr"
        role="img"
        aria-label="למעלה הפוטנציאל האנהרמוני מול הפרבולה הריבועית וקו האנרגיה; למטה השוואת התנודה המדויקת, ההרמונית וקירוב פואנקרה לינדשטדט"
      >
        <line x1="30" y1="104" x2="366" y2="104" stroke="currentColor" opacity=".3" />
        <line x1="195" y1="14" x2="195" y2="108" stroke="currentColor" opacity=".3" />
        <polyline fill="none" stroke="currentColor" strokeDasharray="4 4" opacity=".45" strokeWidth="1.6" points={qPts} />
        <polyline fill="none" stroke="#0c9687" strokeWidth="2.5" points={vPts} />
        {summary.turningPoints && (
          <g>
            <line
              x1={vx(summary.turningPoints[0])}
              y1={vy(summary.energy0)}
              x2={vx(summary.turningPoints[1])}
              y2={vy(summary.energy0)}
              stroke="#dc7234"
              strokeWidth="2"
            />
            <circle cx={vx(summary.meanExact)} cy={vy(summary.energy0)} r="4.5" fill="#dc7234" />
          </g>
        )}
        <text x="34" y="24" fill="#0c9687" fontSize="11">
          V(q)
        </text>
        <text x="364" y="24" fill="currentColor" opacity=".6" fontSize="11" textAnchor="end">
          ½ω₀²q²
        </text>

        <line x1="30" y1="186" x2="366" y2="186" stroke="currentColor" opacity=".3" />
        <polyline fill="none" stroke="currentColor" strokeDasharray="4 4" opacity=".45" strokeWidth="1.6" points={harmLine} />
        <polyline fill="none" stroke="#dc7234" strokeWidth="2" strokeDasharray="6 3" points={plLine} />
        <polyline fill="none" stroke="#0c9687" strokeWidth="2.3" points={exactLine} />
        <text x="32" y="138" fill="currentColor" fontSize="11">
          q(t)
        </text>
      </svg>
      <div style={{ fontSize: '0.85em', marginBottom: 4 }}>
        <span style={{ color: '#0c9687', fontWeight: 600 }}>— מדויק</span> ·{' '}
        <span style={{ color: '#dc7234', fontWeight: 600 }}>- - פואנקרה־לינדשטדט</span> ·{' '}
        <span style={{ opacity: 0.65 }}>··· הרמוני (ω₀)</span>
      </div>

      {slider('A', 'משרעת שחרור A', 0.1, 1.2, 0.05)}
      {slider('beta', 'אסימטריה מעוקבת β', -0.45, 0.45, 0.05)}
      {slider('alpha', 'איבר רביעוני α', -0.35, 1.2, 0.05)}

      <output style={{ display: 'block', marginBlock: 6 }} aria-live="polite">
        <bdi>ω_exact = {fmt(summary.omegaExact)}</bdi> · קירוב{' '}
        <bdi>ω_PL = {fmt(summary.omegaPL)}</bdi> (לעומת <bdi>ω₀ = 1</bdi>)
        <br />
        ממוצע מקום <bdi>⟨q⟩ = {fmt(summary.meanExact)}</bdi> · קירוב{' '}
        <bdi>⟨q⟩_PL = {fmt(summary.meanPL)}</bdi>
      </output>

      <button class="btn" onClick={() => set(initial)}>
        איפוס
      </button>
    </div>
  );
}
