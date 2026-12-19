import { useEffect, useMemo, useState } from 'preact/hooks';
import { subscribeSteps } from '~/ui/steps';
import {
  branches,
  forwardBranch,
  hamiltonPath,
  maxDeviation,
  numericHalfPeriod,
  potentials,
  quadratureTime,
  reducedAction,
  turningTimes,
  type PotentialKind,
} from '../physics/separation';

interface State {
  pot: PotentialKind;
  /** energy E, the separation constant */
  E: number;
  /** probe position q where W′, W and ∂W/∂E are read */
  q: number;
  /** time step of the numerical (Runge–Kutta) integration of Hamilton's equations */
  dt: number;
}

const initial: State = { pot: 'oscillator', E: 1, q: 1, dt: 0.1 };
const kinds: [PotentialKind, string][] = [
  ['oscillator', 'מתנד q²/2'],
  ['quartic', 'רביעי q⁴/4'],
  ['wedge', 'טריז |q|'],
  ['morse', 'באר מורס'],
];
const fmt = (n: number) => Number(n.toFixed(3));
const small = (n: number) => (n === 0 ? '0' : Math.abs(n) < 1e-3 ? n.toExponential(1) : Number(n.toPrecision(3)).toString());
const ACCENT = '#dc7234';
const MAIN = '#0c9687';

export default function SeparationLab({ id = 'fig-10-3-laba' }: { id?: string }) {
  const [state, set] = useState<State>(initial);

  useEffect(
    () =>
      subscribeSteps(id, s =>
        set(prev => {
          const pot = typeof s.pot === 'string' && s.pot in potentials ? (s.pot as PotentialKind) : prev.pot;
          const next = { ...prev, pot };
          for (const key of ['E', 'q', 'dt'] as const) if (typeof s[key] === 'number') next[key] = s[key] as number;
          next.E = Math.min(next.E, potentials[pot].maxE);
          return next;
        }),
      ),
    [id],
  );

  const pot = potentials[state.pot];
  const E = Math.min(state.E, pot.maxE);
  const [lo, hi] = pot.turning(E);

  const run = useMemo(() => {
    const [tLo, tHi] = turningTimes(state.pot, E);
    const half = tHi - tLo;
    const period = 2 * half;
    const branch = forwardBranch(state.pot, E);
    const path = hamiltonPath(state.pot, E, period, state.dt);
    return {
      tLo,
      tHi,
      half,
      period,
      branch,
      path,
      numeric: numericHalfPeriod(state.pot, E, state.dt),
      deviation: maxDeviation(state.pot, E, 48, state.dt),
    };
  }, [state.pot, E, state.dt]);

  // probe readings
  const w = branches(state.pot, E, state.q);
  const inside = w !== null;
  const tq = inside ? quadratureTime(state.pot, E, state.q) : NaN;
  const Wq = inside ? reducedAction(state.pot, E, state.q) : NaN;

  // shared horizontal axis: q in [−3, 3]
  const x = (q: number) => 200 + 60 * q;
  // top panel: V(q) from 0 to 1.15·maxE
  const vTop = 1.15 * pot.maxE;
  const yV = (v: number) => 100 - (88 * v) / vTop;
  const curveV = Array.from({ length: 241 }, (_, i) => {
    const q = -3 + (6 * i) / 240;
    return `${x(q).toFixed(1)},${Math.max(-20, yV(pot.V(q))).toFixed(1)}`;
  }).join(' ');
  // middle panel: W′ = ±p from −pMax to pMax
  const pMax = 1.1 * Math.sqrt(2 * pot.maxE);
  const yP = (p: number) => 156 - (42 * p) / pMax;
  const upper = run.branch.map(b => `${x(b.q).toFixed(1)},${yP(Math.sqrt(2 * Math.max(0, E - pot.V(b.q)))).toFixed(1)}`).join(' ');
  const lower = run.branch.map(b => `${x(b.q).toFixed(1)},${yP(-Math.sqrt(2 * Math.max(0, E - pot.V(b.q)))).toFixed(1)}`).join(' ');
  // bottom panel: time upward, from 0 to one period
  const yT = (t: number) => 318 - (100 * t) / run.period;
  const toPts = (pts: { q: number; t: number }[]) => pts.map(b => `${x(b.q).toFixed(1)},${yT(b.t).toFixed(1)}`).join(' ');
  const rising = toPts([{ q: 0, t: 0 }, ...run.branch.filter(b => b.q > 0)]);
  const falling = toPts(run.branch.map(b => ({ q: b.q, t: 2 * run.tHi - b.t })));
  const closing = toPts([...run.branch.filter(b => b.q < 0).map(b => ({ q: b.q, t: b.t + run.period })), { q: 0, t: run.period }]);
  const stride = Math.max(1, Math.ceil(run.path.length / 160));
  const dots = run.path.filter((_, i) => i % stride === 0);
  const probeTimes = inside ? [tq < 0 ? tq + run.period : tq, 2 * run.tHi - tq] : [];

  const slider = (key: 'E' | 'q' | 'dt', label: string, min: number, max: number, step: number) => (
    <label style={{ display: 'block', marginBlock: 6 }}>
      {label} <bdi>{key === 'E' ? E : state[key]}</bdi>
      <input
        dir="ltr"
        style={{ width: '100%', accentColor: MAIN }}
        type="range"
        min={min}
        max={max}
        step={step}
        value={key === 'E' ? E : state[key]}
        onInput={e => set({ ...state, E, [key]: Number(e.currentTarget.value) })}
      />
    </label>
  );

  return (
    <div style={{ padding: '0.8rem', textAlign: 'center' }}>
      <strong>הפרדת משתנים: מן הפוטנציאל לשני ענפי W′ ולתנועה בקוודרטורה</strong>
      <svg
        viewBox="0 0 400 330"
        style={{ width: '100%', maxHeight: 420, display: 'block' }}
        direction="ltr"
        role="img"
        aria-label="למעלה הפוטנציאל, קו האנרגיה ונקודות המפנה; באמצע שני הענפים של נגזרת הפעולה המקוצרת; למטה הזמן כפונקציה של המקום מן הקוודרטורה, לאורך מחזור שלם, ועליו נקודות מאינטגרציה נומרית של משוואות המילטון"
      >
        <defs>
          <clipPath id={id + '-top'}>
            <rect x="14" y="8" width="372" height="94" />
          </clipPath>
        </defs>
        {/* top: V(q), the energy line and the allowed region */}
        <rect x={x(lo)} y={yV(E)} width={x(hi) - x(lo)} height={100 - yV(E)} fill={MAIN} opacity=".1" />
        <line x1="14" y1="100" x2="386" y2="100" stroke="currentColor" opacity=".3" />
        <polyline points={curveV} fill="none" stroke="currentColor" strokeWidth="1.6" clipPath={`url(#${id}-top)`} />
        <line x1="14" y1={yV(E)} x2="386" y2={yV(E)} stroke={MAIN} strokeWidth="1.6" strokeDasharray="5 3" />
        <circle cx={x(lo)} cy={yV(E)} r="4" fill={ACCENT} />
        <circle cx={x(hi)} cy={yV(E)} r="4" fill={ACCENT} />

        {/* middle: the two branches W′ = ±√(2(E − V)) */}
        <line x1="14" y1={yP(0)} x2="386" y2={yP(0)} stroke="currentColor" opacity=".3" />
        <polyline points={upper} fill="none" stroke={MAIN} strokeWidth="2.2" />
        <polyline points={lower} fill="none" stroke={ACCENT} strokeWidth="2.2" />

        {/* bottom: t(q) over one period, and the Runge–Kutta samples */}
        <line x1="14" y1={yT(0)} x2="386" y2={yT(0)} stroke="currentColor" opacity=".3" />
        <line x1="14" y1={yT(run.period)} x2="386" y2={yT(run.period)} stroke="currentColor" opacity=".15" />
        <line x1="14" y1={yT(run.tHi)} x2="386" y2={yT(run.tHi)} stroke="currentColor" strokeDasharray="2 3" opacity=".3" />
        <line x1="14" y1={yT(run.tHi + run.half)} x2="386" y2={yT(run.tHi + run.half)} stroke="currentColor" strokeDasharray="2 3" opacity=".3" />
        <polyline points={rising} fill="none" stroke={MAIN} strokeWidth="2.6" opacity=".75" />
        <polyline points={falling} fill="none" stroke={ACCENT} strokeWidth="2.6" opacity=".75" />
        <polyline points={closing} fill="none" stroke={MAIN} strokeWidth="2.6" opacity=".75" />
        {dots.map(s => (
          <circle cx={x(s.q)} cy={yT(s.t)} r="1.8" fill="currentColor" />
        ))}

        {/* the probe, through all three panels */}
        <line x1={x(state.q)} y1="8" x2={x(state.q)} y2="320" stroke="currentColor" strokeDasharray="3 3" opacity=".45" />
        {inside && w && (
          <g>
            <circle cx={x(state.q)} cy={yV(pot.V(state.q))} r="4" fill="currentColor" />
            <circle cx={x(state.q)} cy={yP(w[0])} r="4.5" fill={MAIN} />
            <circle cx={x(state.q)} cy={yP(w[1])} r="4.5" fill={ACCENT} />
            {probeTimes.map((t, i) => (
              <circle cx={x(state.q)} cy={yT(t)} r="4.5" fill={i ? ACCENT : MAIN} />
            ))}
          </g>
        )}

        <g fill="currentColor" fontSize="10">
          <text x="18" y="18">
            V(q)
          </text>
          <text x="382" y={yV(E) - 4} textAnchor="end" fill={MAIN}>
            E
          </text>
          <text x={x(lo)} y="112" textAnchor="middle" fill={ACCENT}>
            q₋
          </text>
          <text x={x(hi)} y="112" textAnchor="middle" fill={ACCENT}>
            q₊
          </text>
          <text x="18" y="124">
            W′(q)
          </text>
          <text x="382" y={yP(0) - 4} textAnchor="end">
            q
          </text>
          <text x="18" y={yT(run.period) - 3}>
            t = T
          </text>
          <text x="18" y={yT(0) - 3}>
            t = 0
          </text>
          <text x="382" y={yT(0) + 10} textAnchor="end">
            q
          </text>
        </g>
      </svg>

      <div role="group" aria-label="פוטנציאל" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
        {kinds.map(([k, name]) => (
          <button
            class="btn"
            aria-pressed={state.pot === k}
            style={{ fontWeight: state.pot === k ? 700 : 400 }}
            onClick={() => set({ ...state, pot: k, E: Math.min(state.E, potentials[k].maxE) })}
          >
            {name}
          </button>
        ))}
      </div>
      {slider('E', 'אנרגיה E', 0.05, pot.maxE, 0.05)}
      {slider('q', 'מקום הבדיקה q', -3, 3, 0.01)}
      {slider('dt', 'צעד האינטגרציה הנומרית Δt', 0.01, 0.5, 0.01)}

      <output style={{ display: 'block', marginBlock: 6 }} aria-live="polite">
        <bdi>q₋ = {fmt(lo)}</bdi> · <bdi>q₊ = {fmt(hi)}</bdi> ·{' '}
        {inside && w ? (
          <span>
            <bdi>V(q) = {fmt(pot.V(state.q))}</bdi> · <bdi>W′ = ±{fmt(w[0])}</bdi> · <bdi>W(q) = {fmt(Wq)}</bdi> ·{' '}
            <bdi>∂W/∂E = {fmt(tq)}</bdi>
          </span>
        ) : (
          <span>במקום הבדיקה E קטנה מ־V: אזור אסור, W′ מדומה</span>
        )}
        <br />
        חצי מחזור: קוודרטורה <bdi>{fmt(run.half)}</bdi> · נומרי <bdi>{fmt(run.numeric)}</bdi> · נוסחה סגורה{' '}
        <bdi>{fmt(pot.halfPeriod(E))}</bdi> · הפרש מרבי במקום <bdi>{small(run.deviation)}</bdi>
      </output>

      <button class="btn" onClick={() => set(initial)}>
        איפוס
      </button>
    </div>
  );
}
