import { useEffect, useMemo, useState } from 'preact/hooks';
import { subscribeSteps } from '~/ui/steps';
import { contourLines } from './core/contour';
import {
  action,
  frontCentre,
  momentum,
  pathAt,
  probe,
  turningLine,
  type Kind,
  type Pt,
  type Sys,
  type Wave,
} from '../physics/wavefront';

interface State {
  sys: Sys;
  kind: Kind;
  /** plane wave: energy and direction (degrees) of the momentum at y = 0 */
  E: number;
  theta: number;
  t: number;
  /** the probe point */
  x: number;
  y: number;
}

const initial: State = { sys: 'free', kind: 'plane', E: 2, theta: 30, t: 1, x: 1, y: 1 };
const fmt = (n: number) => Number(n.toFixed(3));
const BOX = { xmin: -4, xmax: 4, ymin: -3, ymax: 3 };
const sx = (x: number) => 200 + 50 * x;
const sy = (y: number) => 150 - 50 * y;
const pts = (list: readonly (readonly [number, number])[]) => list.map(([x, y]) => `${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join(' ');
const sysNames: [Sys, string][] = [
  ['free', 'חלקיק חופשי'],
  ['field', 'שדה אחיד'],
];
const kindNames: [Kind, string][] = [
  ['plane', 'גל מישורי (פתרון שלם)'],
  ['point', 'מקור נקודתי'],
];

/** points every `gap` units of arc length along a polyline */
function resample(line: readonly (readonly [number, number])[], gap: number): Pt[] {
  const out: Pt[] = [];
  let carry = 0;
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1];
    const [bx, by] = line[i];
    const len = Math.hypot(bx - ax, by - ay);
    let s = gap - carry;
    while (s <= len) {
      out.push([ax + ((bx - ax) * s) / len, ay + ((by - ay) * s) / len]);
      s += gap;
    }
    carry = len - (s - gap);
  }
  return out;
}

export default function WavefrontLab({ id = 'fig-10-2-laba' }: { id?: string }) {
  const [state, set] = useState<State>(initial);

  useEffect(
    () =>
      subscribeSteps(id, s =>
        set(prev => {
          const next = { ...prev };
          if (s.sys === 'free' || s.sys === 'field') next.sys = s.sys;
          if (s.kind === 'plane' || s.kind === 'point') next.kind = s.kind;
          for (const key of ['E', 'theta', 't', 'x', 'y'] as const) if (typeof s[key] === 'number') next[key] = s[key] as number;
          return next;
        }),
      ),
    [id],
  );

  const w: Wave = { sys: state.sys, kind: state.kind, m: 1, g: 1, E: state.E, theta: (state.theta * Math.PI) / 180 };
  const { t } = state;
  const read = probe(w, state.x, state.y, t);
  const yStar = turningLine(w);

  const drawing = useMemo(() => {
    const ref = read ? read.S : 0;
    const lines = contourLines((x, y) => action(w, x, y, t) - ref, BOX, {
      nx: 120,
      ny: 90,
      step: 1,
      offset: 0,
      mask: (_x, y) => y > yStar,
      maxLevelsPerCell: 6,
    });
    // the paths since t = 0 of particles that now sit on the front through the probe
    const rays: string[] = [];
    for (const line of lines.filter(l => l.k === 0)) {
      for (const [x, y] of resample(line.points, 0.6).slice(0, 40)) {
        const path: Pt[] = [];
        for (let i = 0; i <= 24; i++) {
          const r = pathAt(w, x, y, t, (t * i) / 24);
          if (r) path.push(r);
        }
        if (path.length > 1) rays.push(pts(path));
      }
    }
    return { lines, rays };
  }, [state.sys, state.kind, state.E, state.theta, t, read?.S, yStar]);

  const p = momentum(w, state.x, state.y, t);
  const own: Pt[] = [];
  if (p) for (let i = 0; i <= 40; i++) own.push(pathAt(w, state.x, state.y, t, (t * i) / 40)!);
  // momentum arrow: 0.35 units of length per unit of momentum, at most 1.6 units
  let arrow: { x2: number; y2: number; head: string } | null = null;
  if (p) {
    const len = Math.hypot(p[0], p[1]);
    const k = len > 0 ? Math.min(0.35 * len, 1.6) / len : 0;
    const [ex, ey] = [state.x + k * p[0], state.y + k * p[1]];
    const ux = len > 0 ? p[0] / len : 0;
    const uy = len > 0 ? p[1] / len : 0;
    const back = (s: number) => `${sx(ex - 0.16 * ux + s * 0.09 * uy).toFixed(1)},${sy(ey - 0.16 * uy - s * 0.09 * ux).toFixed(1)}`;
    arrow = { x2: sx(ex), y2: sy(ey), head: `${sx(ex).toFixed(1)},${sy(ey).toFixed(1)} ${back(1)} ${back(-1)}` };
  }
  const centre = frontCentre(w, t);
  const showCentre = state.kind === 'point' && state.sys === 'field' && centre[1] < BOX.ymax;

  function slider(key: 'E' | 'theta' | 't' | 'x' | 'y', label: string, min: number, max: number, step: number) {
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

  function choice<T extends string>(label: string, options: [T, string][], value: T, pick: (v: T) => void) {
    return (
      <div role="group" aria-label={label} style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center', marginTop: 6 }}>
        {options.map(([v, name]) => (
          <button class="btn" aria-pressed={value === v} style={{ fontWeight: value === v ? 700 : 400 }} onClick={() => pick(v)}>
            {name}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div style={{ padding: '0.8rem', textAlign: 'center' }}>
      <strong>חזיתות הפעולה S=const ומסלולי החלקיקים שמגיעים אליהן</strong>
      <svg
        viewBox="0 0 400 300"
        style={{ width: '100%', maxHeight: 340, display: 'block' }}
        direction="ltr"
        role="img"
        aria-label="מישור המקום x ו־y ובו קווי שווה פעולה בזמן הנבחר, המסלולים של החלקיקים שנמצאים עכשיו על החזית שעוברת דרך נקודת המדידה, ונקודת המדידה עם חץ התנע שלה, הניצב לחזית"
      >
        <defs>
          <clipPath id={id + '-clip'}>
            <rect x="0" y="0" width="400" height="300" />
          </clipPath>
        </defs>
        <rect x="0.5" y="0.5" width="399" height="299" fill="none" stroke="currentColor" opacity=".2" />
        <g clipPath={`url(#${id}-clip)`}>
          {Number.isFinite(yStar) && yStar < BOX.ymax && (
            <g>
              <rect x="0" y="0" width="400" height={Math.max(0, sy(yStar))} fill="currentColor" opacity=".08" />
              <line x1="0" y1={sy(yStar)} x2="400" y2={sy(yStar)} stroke="#dc7234" strokeDasharray="6 4" opacity=".8" />
            </g>
          )}
          <line x1="0" y1={sy(0)} x2="400" y2={sy(0)} stroke="currentColor" opacity=".2" />
          <line x1={sx(0)} y1="0" x2={sx(0)} y2="300" stroke="currentColor" opacity=".2" />
          {drawing.rays.map(r => (
            <polyline points={r} fill="none" stroke="currentColor" strokeWidth="1" opacity=".38" />
          ))}
          {drawing.lines.map(l => (
            <polyline
              points={pts(l.points)}
              fill="none"
              stroke="#0c9687"
              strokeWidth={l.k === 0 ? 2.6 : 1.2}
              opacity={l.k === 0 ? 1 : 0.6}
            />
          ))}
          {own.length > 1 && <polyline points={pts(own)} fill="none" stroke="#dc7234" strokeWidth="1.8" strokeDasharray="5 3" />}
          {state.kind === 'point' && <circle cx={sx(0)} cy={sy(0)} r="4" fill="currentColor" />}
          {showCentre && (
            <path
              d={`M${sx(centre[0]) - 5} ${sy(centre[1]) - 5}l10 10m0 -10l-10 10`}
              stroke="#0c9687"
              strokeWidth="2"
            />
          )}
          {arrow && (
            <g stroke="#dc7234" fill="#dc7234">
              <line x1={sx(state.x)} y1={sy(state.y)} x2={arrow.x2} y2={arrow.y2} strokeWidth="2.4" />
              <polygon points={arrow.head} stroke="none" />
            </g>
          )}
          <circle cx={sx(state.x)} cy={sy(state.y)} r="5" fill={read ? '#dc7234' : 'none'} stroke="#dc7234" strokeWidth="2" />
        </g>
        <g fill="currentColor" fontSize="12">
          <text x="394" y={sy(0) - 5} textAnchor="end">
            x
          </text>
          <text x={sx(0) + 5} y="14">
            y
          </text>
          {state.sys === 'field' && (
            <g>
              <line x1="22" y1="12" x2="22" y2="40" stroke="currentColor" strokeWidth="1.5" />
              <path d="M17 34l5 8l5-8z" />
              <text x="30" y="30">
                g
              </text>
            </g>
          )}
        </g>
      </svg>

      {choice('מערכת', sysNames, state.sys, sys => set({ ...state, sys }))}
      {choice('סוג הפתרון', kindNames, state.kind, kind => set({ ...state, kind }))}
      {slider('t', 'זמן t', 0.2, 4, 0.05)}
      {state.kind === 'plane' && slider('E', 'אנרגיה E', 0.5, 4, 0.1)}
      {state.kind === 'plane' && slider('theta', 'כיוון התנע θ במעלות', -180, 180, 5)}
      {slider('x', 'נקודת מדידה x', -4, 4, 0.1)}
      {slider('y', 'נקודת מדידה y', -3, 3, 0.1)}

      <output style={{ display: 'block', marginBlock: 6 }} aria-live="polite">
        {read ? (
          <span>
            <bdi>S = {fmt(read.S)}</bdi> · <bdi>∇S = ({fmt(read.grad[0])}, {fmt(read.grad[1])})</bdi> · <bdi>|∇S| = {fmt(read.p)}</bdi> ·{' '}
            <bdi>E = −∂S/∂t = {fmt(read.E)}</bdi> · <bdi>V = {fmt(read.V)}</bdi> · <bdi>√(2m(E−V)) = {fmt(read.local)}</bdi> ·{' '}
            <bdi>S_t + H = {fmt(read.residual)}</bdi> ·{' '}
            <bdi>
              {state.kind === 'plane' ? 'β = ∂S/∂α' : 'p₀ = −∂S/∂r₀'} = ({fmt(read.beta[0])}, {fmt(read.beta[1])})
            </bdi>
            {Number.isFinite(yStar) && (
              <span>
                {' '}
                · <bdi>y* = {fmt(yStar)}</bdi>
              </span>
            )}
          </span>
        ) : (
          <span>
            נקודת המדידה נמצאת על קו המפנה <bdi>y* = {fmt(yStar)}</bdi> או מעליו. מעל הקו התנע מדומה, ולפתרון אין ערך ממשי
          </span>
        )}
      </output>

      <button class="btn" onClick={() => set(initial)}>
        איפוס
      </button>
    </div>
  );
}
