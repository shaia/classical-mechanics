import { useEffect, useMemo, useState } from 'preact/hooks';
import { subscribeSteps } from '~/ui/steps';
import {
  TAU,
  angles,
  closure,
  crossings,
  gapKinds,
  lissajous,
  minGap,
  nearestRational,
  sectionPoints,
  torusSegments,
} from '../physics/torus';

type Mode = 'slider' | 'rational';

interface State {
  /** frequency ratio ω₂/ω₁ from the slider */
  rho: number;
  /** time, in units of 1/ω₁ (so θ₁ = t) */
  t: number;
  /** initial phase of the second angle, θ₂(0) */
  phi: number;
  /** 'rational' snaps ρ to the nearest fraction with denominator ≤ MAX_DEN */
  mode: Mode;
}

const initial: State = { rho: 0.618, t: 60, phi: 0, mode: 'slider' };
const MAX_DEN = 10;
const fmt = (n: number) => Number(n.toFixed(3));
const modes: [Mode, string][] = [
  ['slider', 'ρ מן המחוון'],
  ['rational', 'קירוב רציונלי, מכנה עד 10'],
];

export default function TorusLab({ id = 'fig-10-6-laba' }: { id?: string }) {
  const [state, set] = useState<State>(initial);

  useEffect(
    () =>
      subscribeSteps(id, s =>
        set(prev => {
          const next = { ...prev };
          for (const key of ['rho', 't', 'phi'] as const) if (typeof s[key] === 'number') next[key] = s[key] as number;
          if (s.mode === 'slider' || s.mode === 'rational') next.mode = s.mode;
          return next;
        }),
      ),
    [id],
  );

  const frac = state.mode === 'rational' ? nearestRational(state.rho, MAX_DEN) : null;
  const rho = frac ? frac.p / frac.q : state.rho;
  const { t, phi } = state;

  const view = useMemo(() => {
    const segs = torusSegments(rho, t, phi);
    const n = Math.min(6000, Math.max(2, Math.ceil(t / 0.05)));
    const curve = Array.from({ length: n + 1 }, (_, i) => lissajous(rho, (t * i) / n, phi));
    const section = sectionPoints(rho, t, phi);
    return { segs, curve, section, gap: minGap(section), kinds: gapKinds(section), close: closure(rho, t) };
  }, [rho, t, phi]);

  const now = angles(rho, t, phi);
  const q = lissajous(rho, t, phi);
  const n = crossings(t);
  const { fraction, closed, period } = view.close;

  // left: the unrolled torus [0, 2π)², θ₁ to the right and θ₂ up
  const tx = (a: number) => 22 + (168 * a) / TAU;
  const ty = (a: number) => 176 - (168 * a) / TAU;
  // right: the configuration plane, q₁ and q₂ in [−1, 1]
  const cx = (v: number) => 298 + 80 * v;
  const cy = (v: number) => 92 - 80 * v;
  // bottom: the section strip, θ₂ in [0, 2π)
  const sx = (a: number) => 22 + (360 * a) / TAU;

  const curvePts = view.curve.map(c => `${cx(c.q1).toFixed(1)},${cy(c.q2).toFixed(1)}`).join(' ');

  let status: string;
  if (!fraction) status = 'המסלול אינו נסגר';
  else if (closed)
    status = `המסלול נסגר אחרי ${fraction.q} הקפות של θ₁ ו־${fraction.p} של θ₂, ב־t = ${fmt(period)}`;
  else status = `המסלול טרם נסגר: ייסגר אחרי ${fraction.q} הקפות של θ₁, ב־t = ${fmt(period)}`;

  function slider(key: 'rho' | 't' | 'phi', label: string, min: number, max: number, step: number) {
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
      <strong>מסלול על טורוס: הזוויות, דמות ליסז׳ו וחתך פואנקרה</strong>
      <svg
        viewBox="0 0 400 262"
        style={{ width: '100%', maxHeight: 340, display: 'block' }}
        direction="ltr"
        role="img"
        aria-label="משמאל ריבוע הזוויות של הטורוס הפרוש ובו המסלול הישר שנשבר בקצוות; מימין דמות ליסז׳ו במישור המקום של שני המתנדים; למטה רצועת חתך פואנקרה ובה הזווית השנייה בכל מעבר של הזווית הראשונה דרך אפס"
      >
        <rect x="22" y="8" width="168" height="168" fill="none" stroke="currentColor" opacity=".3" />
        <line x1="22" y1="8" x2="22" y2="176" stroke="#dc7234" strokeDasharray="3 3" opacity=".8" />
        <g stroke="#0c9687" strokeWidth="1.2" opacity=".8">
          {view.segs.map(([a1, a2, b1, b2]) => (
            <line x1={tx(a1)} y1={ty(a2)} x2={tx(b1)} y2={ty(b2)} />
          ))}
        </g>
        {view.section.map(a => (
          <circle cx="22" cy={ty(a)} r="2.2" fill="#dc7234" />
        ))}
        <circle cx={tx(now.th1)} cy={ty(now.th2)} r="4.5" fill="#dc7234" />
        <g fill="currentColor" fontSize="10">
          <text x="186" y="188" textAnchor="end">
            θ₁ → 2π
          </text>
          <text x="22" y="188" textAnchor="middle">
            0
          </text>
          <text x="18" y="12" textAnchor="end">
            2π
          </text>
          <text x="18" y="96" textAnchor="end">
            θ₂
          </text>
        </g>

        <rect x="218" y="12" width="160" height="160" fill="none" stroke="currentColor" opacity=".3" />
        <line x1="218" y1="92" x2="378" y2="92" stroke="currentColor" opacity=".2" />
        <line x1="298" y1="12" x2="298" y2="172" stroke="currentColor" opacity=".2" />
        <polyline points={curvePts} fill="none" stroke="#0c9687" strokeWidth="1.1" opacity=".8" />
        <circle cx={cx(q.q1)} cy={cy(q.q2)} r="4.5" fill="#dc7234" />
        <g fill="currentColor" fontSize="10">
          <text x="378" y="186" textAnchor="end">
            q₁ = cos θ₁
          </text>
          <text x="222" y="24">
            q₂ = cos θ₂
          </text>
        </g>

        <line x1={sx(0)} y1="222" x2={sx(TAU)} y2="222" stroke="currentColor" opacity=".4" />
        {[0, TAU].map(a => (
          <line x1={sx(a)} y1="215" x2={sx(a)} y2="229" stroke="currentColor" opacity=".4" />
        ))}
        {view.section.map((a, k) => (
          <circle
            cx={sx(a)}
            cy="222"
            r={k === view.section.length - 1 ? 4 : 2.4}
            fill={k === view.section.length - 1 ? '#dc7234' : '#0c9687'}
            opacity={k === view.section.length - 1 ? 1 : 0.75}
          />
        ))}
        <g fill="currentColor" fontSize="10">
          <text x={sx(0)} y="242" textAnchor="middle">
            0
          </text>
          <text x={sx(TAU)} y="242" textAnchor="middle">
            2π
          </text>
          <text x="200" y="208" textAnchor="middle">
            θ₂ (θ₁ = 0)
          </text>
        </g>
      </svg>

      <div role="group" aria-label="בחירת יחס התדירויות" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
        {modes.map(([m, name]) => (
          <button
            class="btn"
            aria-pressed={state.mode === m}
            style={{ fontWeight: state.mode === m ? 700 : 400 }}
            onClick={() => set({ ...state, mode: m })}
          >
            {name}
          </button>
        ))}
      </div>
      {slider('rho', 'יחס התדירויות ρ = ω₂/ω₁', 0.3, 2, 0.001)}
      {slider('t', 'זמן t', 0, 630, 0.1)}
      {slider('phi', 'שלב התחלתי φ = θ₂(0)', 0, 3.14, 0.01)}

      <output style={{ display: 'block', marginBlock: 6 }} aria-live="polite">
        <bdi>ρ = {frac ? `${frac.p}/${frac.q} = ${fmt(rho)}` : fmt(rho)}</bdi> · <bdi>θ₁ = {fmt(now.th1)}</bdi> ·{' '}
        <bdi>θ₂ = {fmt(now.th2)}</bdi> · <bdi>q₁ = {fmt(q.q1)}</bdi> · <bdi>q₂ = {fmt(q.q2)}</bdi> · חציות של θ₁ = 0:{' '}
        <bdi>{n}</bdi> · פער מזערי בחתך <bdi>{fmt(view.gap)}</bdi> · אורכי פערים שונים <bdi>{view.kinds}</bdi> · {status}
      </output>

      <button class="btn" onClick={() => set(initial)}>
        איפוס
      </button>
    </div>
  );
}
