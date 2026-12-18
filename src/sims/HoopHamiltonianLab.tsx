import { useEffect, useMemo, useState } from 'preact/hooks';
import { subscribeSteps } from '~/ui/steps';
import { hoopE, hoopEquilibrium, hoopField, hoopH, rk4Path } from '../physics/hamiltonian';

interface State {
  Omega: number;
  q0: number;
  t: number;
}

const initial: State = { Omega: 2, q0: 0.3, t: 2 };
const G = 1;
const DT = 0.01;
const T_MAX = 12;
const fmt = (n: number) => Number(n.toFixed(3));

export default function HoopHamiltonianLab({ id = 'fig-8-2-laba' }: { id?: string }) {
  const [state, set] = useState<State>(initial);

  useEffect(
    () =>
      subscribeSteps(id, s =>
        set(prev => ({
          Omega: typeof s.Omega === 'number' ? s.Omega : prev.Omega,
          q0: typeof s.q0 === 'number' ? s.q0 : prev.q0,
          t: typeof s.t === 'number' ? s.t : prev.t,
        })),
      ),
    [id],
  );

  const params = { Omega: state.Omega, g: G };
  const path = useMemo(
    () => rk4Path(hoopField(params), { q: state.q0, p: 0 }, DT, Math.round(T_MAX / DT)),
    [state.Omega, state.q0],
  );
  const series = useMemo(
    () => path.map(({ t, s }) => ({ t, s, H: hoopH(params, s), E: hoopE(params, s) })),
    [path],
  );
  const index = Math.min(series.length - 1, Math.max(0, Math.round(state.t / DT)));
  const now = series[index];
  const qStar = hoopEquilibrium(params);

  // hoop drawing: q from the bottom, front view
  const cx = 70;
  const cy = 76;
  const R = 50;
  const bx = cx + R * Math.sin(now.s.q);
  const by = cy + R * Math.cos(now.s.q);

  // phase portrait panel
  const qMax = Math.max(0.5, ...series.map(x => Math.abs(x.s.q)));
  const pMax = Math.max(0.5, ...series.map(x => Math.abs(x.s.p)));
  const PX = (q: number) => 252 + (100 * q) / (qMax * 1.1);
  const PY = (p: number) => 76 - (52 * p) / (pMax * 1.1);

  // energy panel
  const vals = series.flatMap(x => [x.H, x.E]);
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  const pad = Math.max(0.05, 0.1 * (hi - lo));
  const TX = (t: number) => 36 + (330 * t) / T_MAX;
  const EY = (e: number) => 158 + (82 * (hi + pad - e)) / (hi - lo + 2 * pad);
  const stride = 4;
  const line = (key: 'H' | 'E') =>
    series
      .filter((_, i) => i % stride === 0)
      .map(x => `${TX(x.t).toFixed(1)},${EY(x[key]).toFixed(1)}`)
      .join(' ');

  const Es = series.map(x => x.E);
  const Hs = series.map(x => x.H);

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
      <strong>חרוז על חישוק מסתובב: ההמילטוניאן נשמר, האנרגיה לא</strong>
      <svg
        viewBox="0 0 390 268"
        style={{ width: '100%', maxHeight: 290, display: 'block' }}
        direction="ltr"
        role="img"
        aria-label="משמאל החישוק והחרוז, מימין מסלול החרוז במישור הפאזה, ולמטה ההמילטוניאן והאנרגיה כפונקציה של הזמן"
      >
        <line x1={cx} y1={cy - R - 14} x2={cx} y2={cy + R + 10} stroke="currentColor" strokeDasharray="4 3" opacity=".5" />
        <circle cx={cx} cy={cy} r={R} fill="none" stroke="#0c9687" strokeWidth="2.5" />
        {qStar !== null &&
          [qStar, -qStar].map(a => (
            <circle cx={cx + R * Math.sin(a)} cy={cy + R * Math.cos(a)} r="4" fill="none" stroke="#2d6a9f" strokeWidth="1.6" />
          ))}
        <line x1={cx} y1={cy} x2={bx} y2={by} stroke="currentColor" opacity=".35" />
        <circle cx={bx} cy={by} r="7" fill="#dc7234" />
        <path
          d={`M${cx - 22} ${cy - R - 8} a22 6 0 1 0 44 0`}
          fill="none"
          stroke="#dc7234"
          strokeWidth="1.6"
          opacity={state.Omega > 0 ? 1 : 0.2}
        />

        <rect x="152" y="20" width="200" height="112" fill="currentColor" opacity=".05" />
        <line x1="152" y1={PY(0)} x2="352" y2={PY(0)} stroke="currentColor" opacity=".3" />
        <line x1={PX(0)} y1="20" x2={PX(0)} y2="132" stroke="currentColor" opacity=".3" />
        <polyline
          fill="none"
          stroke="#0c9687"
          strokeWidth="1.8"
          points={series
            .filter((_, i) => i % 2 === 0)
            .map(x => `${PX(x.s.q).toFixed(1)},${PY(x.s.p).toFixed(1)}`)
            .join(' ')}
        />
        <circle cx={PX(now.s.q)} cy={PY(now.s.p)} r="5" fill="#dc7234" />
        <g fill="currentColor" fontSize="11">
          <text x="348" y={PY(0) - 4} textAnchor="end">q</text>
          <text x={PX(0) + 4} y="31">p</text>
        </g>

        <rect x="36" y="158" width="330" height="82" fill="currentColor" opacity=".05" />
        <polyline fill="none" stroke="#dc7234" strokeWidth="2" points={line('E')} />
        <polyline fill="none" stroke="#0c9687" strokeWidth="2.6" strokeDasharray="6 4" points={line('H')} />
        <line x1={TX(now.t)} y1="158" x2={TX(now.t)} y2="240" stroke="currentColor" opacity=".55" />
        <g fill="currentColor" fontSize="11">
          <text x="40" y="170" fill="#0c9687">H</text>
          <text x="54" y="170" fill="#dc7234">E</text>
          <text x="36" y="256">0</text>
          <text x="366" y="256" textAnchor="end">t = {T_MAX}</text>
        </g>
      </svg>

      {slider('Omega', 'מהירות זוויתית של החישוק Ω', 0, 3, 0.05)}
      {slider('q0', 'זווית התחלתית מהתחתית q₀ (רדיאנים)', 0, 3, 0.01)}
      {slider('t', 'רגע בזמן t', 0, T_MAX, 0.05)}

      <output style={{ display: 'block', marginBlock: 6 }} aria-live="polite">
        <bdi dir="ltr">H = {fmt(now.H)}</bdi> · <bdi dir="ltr">E = {fmt(now.E)}</bdi> ·{' '}
        <bdi dir="ltr">E − H = Ω² sin²q = {fmt(now.E - now.H)}</bdi>
        <br />
        טווח E לאורך התנועה: <bdi dir="ltr">{fmt(Math.max(...Es) - Math.min(...Es))}</bdi> · טווח H:{' '}
        <bdi dir="ltr">{fmt(Math.max(...Hs) - Math.min(...Hs))}</bdi>
        <br />
        שיווי משקל מחוץ לתחתית:{' '}
        {qStar === null ? (
          <strong>אין (Ω² ≤ g/R)</strong>
        ) : (
          <bdi dir="ltr">
            q* = {fmt(qStar)} rad = {fmt((qStar * 180) / Math.PI)}°
          </bdi>
        )}
      </output>

      <button class="btn" onClick={() => set(initial)}>
        איפוס
      </button>
    </div>
  );
}
