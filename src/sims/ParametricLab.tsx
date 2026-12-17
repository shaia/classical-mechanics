import { useEffect, useMemo, useState } from 'preact/hooks';
import { subscribeSteps } from '~/ui/steps';
import {
  floquetAnalysis,
  primaryThreshold,
  simulateMathieu,
  stabilityGrid,
} from '../physics/parametric';

interface State {
  Omega: number;
  h: number;
  gamma: number;
}

const initial: State = { Omega: 2.0, h: 0.35, gamma: 0.02 };
const fmt = (n: number) => Number(n.toFixed(3));

export default function ParametricLab({ id = 'fig-6-6-laba' }: { id?: string }) {
  const [state, set] = useState<State>(initial);

  useEffect(
    () =>
      subscribeSteps(id, s =>
        set(prev => ({
          Omega: typeof s.Omega === 'number' ? s.Omega : prev.Omega,
          h: typeof s.h === 'number' ? s.h : prev.h,
          gamma: typeof s.gamma === 'number' ? s.gamma : prev.gamma,
        })),
      ),
    [id],
  );

  const omegaMin = 0.6;
  const omegaMax = 2.8;
  const hMax = 1.2;

  const grid = useMemo(
    () => stabilityGrid(state.gamma, omegaMin, omegaMax, hMax, 44, 22),
    [state.gamma],
  );

  const params = { omega0: 1, Omega: state.Omega, h: state.h, gamma: state.gamma };
  const floq = useMemo(() => floquetAnalysis(params, 96), [state.Omega, state.h, state.gamma]);
  const trace = useMemo(() => simulateMathieu(params, 0.2, 0, 32, 0.05, 80), [state.Omega, state.h, state.gamma]);
  const hMin = primaryThreshold(state.Omega, state.gamma);

  // Top chart: Ince-Strutt stability tongues
  const gx0 = 36;
  const gw = 330;
  const gy0 = 14;
  const gh = 110;
  const cellW = gw / grid.cols;
  const cellH = gh / grid.rows;
  const toGx = (om: number) => gx0 + ((om - omegaMin) / (omegaMax - omegaMin)) * gw;
  const toGy = (hh: number) => gy0 + gh - (hh / hMax) * gh;

  // Bottom chart: q(t) trajectory
  const maxQ = Math.max(0.5, ...trace.map(s => Math.abs(s.q)));
  const capQ = Math.min(maxQ, 25);
  const tx = (t: number) => 36 + (330 * t) / 32;
  const ty = (q: number) => 192 - 46 * Math.max(-1, Math.min(1, q / capQ));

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
      <strong>מפת לשונות אי־היציבות (מתייה) והתפתחות בזמן</strong>
      <svg
        viewBox="0 0 390 250"
        style={{ width: '100%', maxHeight: 255, display: 'block' }}
        direction="ltr"
        role="img"
        aria-label="לשונות אי היציבות במישור תדירות האפנון מול עומק האפנון, ומתחת להן התפתחות התנודה בזמן"
      >
        <rect x={gx0} y={gy0} width={gw} height={gh} fill="currentColor" opacity=".06" />
        {grid.unstable.map((bad, idx) => {
          if (!bad) return null;
          const r = Math.floor(idx / grid.cols);
          const c = idx % grid.cols;
          return (
            <rect
              key={idx}
              x={gx0 + c * cellW}
              y={gy0 + gh - (r + 1) * cellH}
              width={cellW + 0.4}
              height={cellH + 0.4}
              fill="#dc7234"
              opacity=".55"
            />
          );
        })}
        <line x1={toGx(1)} y1={gy0} x2={toGx(1)} y2={gy0 + gh} stroke="currentColor" strokeDasharray="3 3" opacity=".35" />
        <line x1={toGx(2)} y1={gy0} x2={toGx(2)} y2={gy0 + gh} stroke="currentColor" strokeDasharray="3 3" opacity=".35" />
        <circle
          cx={toGx(state.Omega)}
          cy={toGy(state.h)}
          r="5.5"
          fill={floq.unstable ? '#c0392b' : '#0c9687'}
          stroke="white"
          strokeWidth="2"
        />
        <g fill="currentColor" fontSize="11">
          <text x={toGx(1)} y={gy0 + gh + 13} textAnchor="middle">
            Ω=ω₀
          </text>
          <text x={toGx(2)} y={gy0 + gh + 13} textAnchor="middle">
            Ω=2ω₀
          </text>
          <text x="16" y={gy0 + 12}>
            h
          </text>
        </g>

        <line x1="36" y1="192" x2="366" y2="192" stroke="currentColor" opacity=".3" />
        <polyline
          fill="none"
          stroke={floq.unstable ? '#dc7234' : '#0c9687'}
          strokeWidth="2.2"
          points={trace.map(s => `${tx(s.t).toFixed(1)},${ty(s.q).toFixed(1)}`).join(' ')}
        />
        <text x="38" y="152" fill="currentColor" fontSize="11">
          q(t)
        </text>
        <text x="364" y="246" fill="currentColor" fontSize="11" textAnchor="end">
          t
        </text>
      </svg>

      {slider('Omega', 'יחס תדירות אפנון Ω/ω₀', 0.65, 2.75, 0.05)}
      {slider('h', 'עומק אפנון h', 0, 1.15, 0.05)}
      {slider('gamma', 'ריסון γ/ω₀', 0, 0.15, 0.01)}

      <output style={{ display: 'block', marginBlock: 6 }} aria-live="polite">
        מצב: <strong>{floq.unstable ? 'לא יציב (בתוך הלשון)' : 'יציב'}</strong> · כופל פלוקה{' '}
        <bdi>|ρ|_max = {fmt(floq.maxMultiplier)}</bdi>
        <br />
        קצב צמיחה <bdi>μ = {fmt(floq.growthRate)}</bdi> · סף קירוב ללשון ראשית{' '}
        <bdi>h_min ≈ {fmt(hMin)}</bdi>
      </output>

      <button class="btn" onClick={() => set(initial)}>
        איפוס
      </button>
    </div>
  );
}
