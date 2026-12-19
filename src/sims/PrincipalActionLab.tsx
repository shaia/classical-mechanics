import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { subscribeSteps } from '~/ui/steps';
import { fan, focalEvents, launchVelocity, principalS, readout, unit, type SystemKind } from '../physics/principal';

interface State {
  sys: SystemKind;
  /** start position at t = 0 */
  x0: number;
  /** end event (T, x) */
  x: number;
  T: number;
  /** show the fan of neighbouring true paths from the same start */
  fan: boolean;
}

const initial: State = { sys: 'free', x0: 0, x: 2, T: 4, fan: true };
const sysNames: [SystemKind, string][] = [
  ['free', 'חלקיק חופשי'],
  ['gravity', 'שדה כובד אחיד'],
  ['oscillator', 'מתנד הרמוני'],
];
const X_MIN = -3;
const X_MAX = 3;
const T_MIN = 0.2;
const T_MAX = 6.5;
const fmt = (n: number) => (Number.isFinite(n) ? Number(n.toFixed(3)).toString() : '—');
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const round2 = (v: number) => Math.round(v * 100) / 100;

// left panel: the (t, x) plane
const tx = (t: number) => 26 + (204 * t) / T_MAX;
const xy = (x: number) => 100 - (88 * x) / X_MAX;

export default function PrincipalActionLab({ id = 'fig-10-1-laba' }: { id?: string }) {
  const [state, set] = useState<State>(initial);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);

  useEffect(
    () =>
      subscribeSteps(id, s =>
        set(prev => ({
          sys: typeof s.sys === 'string' ? (s.sys as SystemKind) : prev.sys,
          x0: typeof s.x0 === 'number' ? s.x0 : prev.x0,
          x: typeof s.x === 'number' ? s.x : prev.x,
          T: typeof s.T === 'number' ? s.T : prev.T,
          fan: typeof s.fan === 'boolean' ? s.fan : prev.fan,
        })),
      ),
    [id],
  );

  const b = { x0: state.x0, x: state.x, T: state.T };
  const r = useMemo(() => readout(state.sys, unit, b), [state.sys, state.x0, state.x, state.T]);
  const v0 = launchVelocity(state.sys, unit, b);
  const focal = focalEvents(state.sys, unit, state.x0, T_MAX);
  const nearFocal = state.sys === 'oscillator' && Math.abs(Math.sin(unit.w * state.T)) < 0.05;

  const toPoints = (pts: { x: number }[], tEnd: number) =>
    pts.map((s, i) => `${tx((tEnd * i) / (pts.length - 1)).toFixed(1)},${xy(clamp(s.x, -4.5, 4.5)).toFixed(1)}`).join(' ');
  const neighbours = state.fan ? fan(state.sys, unit, state.x0, v0, 0.5, 3, T_MAX, 160).filter(f => f.k !== 0) : [];
  const [main] = fan(state.sys, unit, state.x0, v0, 0, 0, state.T, 120);
  const [beyond] = fan(state.sys, unit, state.x0, v0, 0, 0, T_MAX, 160);

  // right panel: S(x′) at the chosen T, with the tangent of slope p at x′ = x
  const sx = (x: number) => 250 + (140 * (x - X_MIN)) / (X_MAX - X_MIN);
  const curve = Array.from({ length: 121 }, (_, i) => {
    const xp = X_MIN + ((X_MAX - X_MIN) * i) / 120;
    return { xp, S: principalS(state.sys, unit, { ...b, x: xp }) };
  });
  const finite = curve.map(c => c.S).filter(Number.isFinite);
  const lo = Math.min(0, ...finite);
  const hi = Math.max(0, ...finite);
  const span = Math.max(1, hi - lo);
  const sy = (S: number) => 186 - (164 * (S - lo)) / span;
  const sPts = curve.map(c => `${sx(c.xp).toFixed(1)},${clamp(sy(c.S), 4, 196).toFixed(1)}`).join(' ');
  const half = 0.9;
  const tangent = [state.x - half, state.x + half].map(xp => [sx(xp), clamp(sy(r.S + r.p * (xp - state.x)), 4, 196)]);

  function pointer(e: PointerEvent) {
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    if (pt.x > 236) return;
    const T = round2(clamp(((pt.x - 26) * T_MAX) / 204, T_MIN, T_MAX));
    const x = round2(clamp(((100 - pt.y) * X_MAX) / 88, X_MIN, X_MAX));
    set(prev => ({ ...prev, T, x }));
  }

  function slider(key: 'x' | 'T' | 'x0', label: string, min: number, max: number, step: number) {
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
      <strong>הפעולה לאורך המסלול האמיתי כפונקציה של אירוע הקצה</strong>
      <svg
        ref={svgRef}
        viewBox="0 0 400 200"
        style={{ width: '100%', maxHeight: 280, display: 'block', touchAction: 'none' }}
        direction="ltr"
        role="img"
        aria-label="משמאל מישור הזמן והמקום ובו המסלול האמיתי מנקודת ההתחלה אל אירוע הקצה שאפשר לגרור, מניפה של מסלולים אמיתיים שכנים ונקודות מוקדיות של המתנד; מימין הפעולה הראשית כפונקציה של מקום הקצה בזמן קבוע והמשיק ששיפועו התנע הסופי"
        onPointerDown={e => {
          dragging.current = true;
          (e.currentTarget as SVGSVGElement).setPointerCapture?.(e.pointerId);
          pointer(e);
        }}
        onPointerMove={e => dragging.current && pointer(e)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      >
        <defs>
          <clipPath id={id + '-clip-left'}>
            <rect x="4" y="4" width="232" height="192" />
          </clipPath>
          <clipPath id={id + '-clip-right'}>
            <rect x="242" y="4" width="154" height="192" />
          </clipPath>
        </defs>

        <rect x="4" y="4" width="232" height="192" fill="none" stroke="currentColor" opacity=".2" />
        <line x1={tx(0)} y1={xy(0)} x2="234" y2={xy(0)} stroke="currentColor" opacity=".25" />
        <line x1={tx(0)} y1="6" x2={tx(0)} y2="194" stroke="currentColor" opacity=".25" />
        {[1, 2, 3, 4, 5, 6].map(t => (
          <line x1={tx(t)} y1={xy(0) - 3} x2={tx(t)} y2={xy(0) + 3} stroke="currentColor" opacity=".4" />
        ))}
        <g clipPath={`url(#${id}-clip-left)`}>
          {neighbours.map(f => (
            <polyline points={toPoints(f.points, T_MAX)} fill="none" stroke="#0c9687" strokeWidth="1.1" opacity=".45" />
          ))}
          {Number.isFinite(v0) && (
            <>
              <polyline points={toPoints(beyond.points, T_MAX)} fill="none" stroke="#dc7234" strokeWidth="1.2" strokeDasharray="3 3" opacity=".6" />
              <polyline points={toPoints(main.points, state.T)} fill="none" stroke="#dc7234" strokeWidth="2.6" />
            </>
          )}
          {focal.map(f => (
            <circle cx={tx(f.t)} cy={xy(f.x)} r="6" fill="none" stroke="#0c9687" strokeWidth="2" />
          ))}
          <circle cx={tx(0)} cy={xy(state.x0)} r="4" fill="#0c9687" />
          <circle cx={tx(state.T)} cy={xy(state.x)} r="6" fill="#dc7234" />
        </g>
        <g fill="currentColor" fontSize="11">
          <text x="232" y={xy(0) - 5} textAnchor="end">
            t
          </text>
          <text x={tx(0) + 4} y="14">
            x
          </text>
          <text x={tx(Math.PI)} y={xy(0) + 14} textAnchor="middle" opacity=".7">
            π
          </text>
          <text x={tx(2 * Math.PI)} y={xy(0) + 14} textAnchor="middle" opacity=".7">
            2π
          </text>
        </g>

        <rect x="242" y="4" width="154" height="192" fill="none" stroke="currentColor" opacity=".2" />
        <line x1="244" y1={clamp(sy(0), 4, 196)} x2="394" y2={clamp(sy(0), 4, 196)} stroke="currentColor" opacity=".25" />
        <line x1={sx(0)} y1="6" x2={sx(0)} y2="194" stroke="currentColor" opacity=".25" />
        <g clipPath={`url(#${id}-clip-right)`}>
          <polyline points={sPts} fill="none" stroke="#0c9687" strokeWidth="1.8" />
          {Number.isFinite(r.S) && (
            <>
              <line x1={tangent[0][0]} y1={tangent[0][1]} x2={tangent[1][0]} y2={tangent[1][1]} stroke="#dc7234" strokeWidth="1.6" strokeDasharray="4 3" />
              <circle cx={sx(state.x)} cy={clamp(sy(r.S), 4, 196)} r="5" fill="#dc7234" />
            </>
          )}
        </g>
        <g fill="currentColor" fontSize="11">
          <text x="392" y={clamp(sy(0), 4, 196) - 4} textAnchor="end">
            x
          </text>
          <text x={sx(0) + 4} y="16">
            S
          </text>
        </g>
      </svg>

      <div role="group" aria-label="מערכת" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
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

      {slider('x', 'מקום הקצה x', X_MIN, X_MAX, 0.01)}
      {slider('T', 'זמן הקצה T', T_MIN, T_MAX, 0.01)}
      {slider('x0', 'מקום ההתחלה x₀', -2, 2, 0.05)}
      <label style={{ display: 'block', marginBlock: 6 }}>
        <input type="checkbox" checked={state.fan} onChange={e => set({ ...state, fan: e.currentTarget.checked })} /> מניפת מסלולים
        שכנים מאותה נקודת התחלה
      </label>

      <output style={{ display: 'block', marginBlock: 6 }} aria-live="polite">
        <bdi>S = {fmt(r.S)}</bdi> · <bdi>∂S/∂x = {fmt(r.Sx)}</bdi> · <bdi>p = {fmt(r.p)}</bdi> · <bdi>−∂S/∂T = {fmt(-r.ST)}</bdi> ·{' '}
        <bdi>E = {fmt(r.E)}</bdi> · <bdi>−∂S/∂x₀ = {fmt(-r.Sx0)}</bdi> · <bdi>p₀ = {fmt(r.p0)}</bdi>
        {nearFocal && (
          <span style={{ display: 'block', color: '#dc7234' }}>
            קרוב לנקודה מוקדית: כל המסלולים מן ההתחלה נפגשים שם, והפעולה מתבדרת
          </span>
        )}
      </output>

      <button class="btn" onClick={() => set(initial)}>
        איפוס
      </button>
    </div>
  );
}
