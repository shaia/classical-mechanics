import { useEffect, useMemo, useState } from 'preact/hooks';
import { subscribeSteps } from '~/ui/steps';
import { bracketQP, generating, generatingResidual, type GeneratingKind } from '../physics/canonical';
import { polygonArea, type PhasePoint } from '../physics/hamiltonian';

interface State {
  kind: GeneratingKind;
  x: number;
  q0: number;
  p0: number;
}

const initial: State = { kind: 'shear', x: 1, q0: 1, p0: 0.5 };
const kinds: GeneratingKind[] = ['identity', 'scale', 'swap', 'shear', 'point', 'actionangle'];
const names: Record<GeneratingKind, string> = {
  identity: 'זהות F₂ = qP',
  scale: 'קנה מידה F₂ = xqP',
  swap: 'החלפה F₁ = qQ',
  shear: 'גזירה F₂ = qP + xP²/2',
  point: 'שינוי נקודתי F₂ = (q + xq³)P',
  actionangle: 'פעולה־זווית F₁ = ½q² cot Q',
};
const formulas: Record<GeneratingKind, string> = {
  identity: 'Q = q,  P = p',
  scale: 'Q = xq,  P = p/x',
  swap: 'Q = p,  P = −q',
  shear: 'Q = q + xp,  P = p',
  point: 'Q = q + xq³,  P = p/(1 + 3xq²)',
  actionangle: 'Q = atan2(q, p),  P = (q² + p²)/2',
};
/** parameter window of each family; null when the family has no parameter */
const ranges: Record<GeneratingKind, [number, number] | null> = {
  identity: null,
  scale: [0.3, 3],
  swap: null,
  shear: [-2, 2],
  point: [0, 1],
  actionangle: null,
};
const isKind = (v: unknown): v is GeneratingKind => typeof v === 'string' && (kinds as string[]).includes(v);
const fmt = (n: number) => Number(n.toFixed(4));
const clamp = (v: number, [a, b]: [number, number]) => Math.min(b, Math.max(a, v));
const levels = [-1.5, -1, -0.5, 0, 0.5, 1, 1.5];
const h = 0.5;

export default function GeneratingLab({ id = 'fig-9-3-laba' }: { id?: string }) {
  const [state, set] = useState<State>(initial);

  useEffect(
    () =>
      subscribeSteps(id, s =>
        set(prev => ({
          kind: isKind(s.kind) ? s.kind : prev.kind,
          x: typeof s.x === 'number' ? s.x : prev.x,
          q0: typeof s.q0 === 'number' ? s.q0 : prev.q0,
          p0: typeof s.p0 === 'number' ? s.p0 : prev.p0,
        })),
      ),
    [id],
  );

  const g = generating[state.kind];
  const range = ranges[state.kind];
  const x = range ? clamp(state.x, range) : 0;
  const map = (s: PhasePoint) => g.map(s, x);
  const start: PhasePoint = { q: state.q0, p: state.p0 };
  const image = map(start);

  // grid lines q = c (green) and p = c (orange), each sampled finely in the old plane
  const lines = useMemo(() => {
    const out: { color: string; old: PhasePoint[]; img: PhasePoint[] }[] = [];
    for (const c of levels) {
      const qLine = Array.from({ length: 61 }, (_, i) => ({ q: c, p: -1.5 + (3 * i) / 60 }));
      const pLine = Array.from({ length: 61 }, (_, i) => ({ q: -1.5 + (3 * i) / 60, p: c }));
      out.push({ color: '#0c9687', old: qLine, img: qLine.map(map) });
      out.push({ color: '#dc7234', old: pLine, img: pLine.map(map) });
    }
    return out;
  }, [state.kind, x]);

  // a small square cell at the marked point and its image
  const cell = useMemo(() => {
    const n = 20;
    const edge: PhasePoint[] = [];
    for (let i = 0; i < n; i++) edge.push({ q: state.q0 + (h * i) / n, p: state.p0 });
    for (let i = 0; i < n; i++) edge.push({ q: state.q0 + h, p: state.p0 + (h * i) / n });
    for (let i = 0; i < n; i++) edge.push({ q: state.q0 + h - (h * i) / n, p: state.p0 + h });
    for (let i = 0; i < n; i++) edge.push({ q: state.q0, p: state.p0 + h - (h * i) / n });
    return { old: edge, img: edge.map(map) };
  }, [state, x]);
  const imageArea = Math.abs(polygonArea(cell.img));

  // right panel: square window around the image of the grid, so areas keep their look
  const imgPts = lines.flatMap(l => l.img).concat(cell.img).filter(s => Number.isFinite(s.q) && Number.isFinite(s.p));
  const lo = { q: Math.min(...imgPts.map(s => s.q)), p: Math.min(...imgPts.map(s => s.p)) };
  const hi = { q: Math.max(...imgPts.map(s => s.q)), p: Math.max(...imgPts.map(s => s.p)) };
  const half = Math.min(8, Math.max(2, (hi.q - lo.q) / 2, (hi.p - lo.p) / 2) * 1.08);
  const mid = { q: Math.max(-8, Math.min(8, (lo.q + hi.q) / 2)), p: Math.max(-8, Math.min(8, (lo.p + hi.p) / 2)) };

  const W = 85;
  const left = (s: PhasePoint) => [95 + (W / 2.2) * s.q, 105 - (W / 2.2) * s.p];
  const right = (s: PhasePoint) => [295 + (W / half) * (s.q - mid.q), 105 - (W / half) * (s.p - mid.p)];
  const inside = ([u, v]: number[], cx: number) => Math.abs(u - cx) <= W + 1 && Math.abs(v - 105) <= W + 1;

  /** polyline pieces, broken where the image jumps (the angle wraps) or leaves the window */
  function pieces(pts: PhasePoint[], to: (s: PhasePoint) => number[], cx: number) {
    const out: number[][][] = [];
    let cur: number[][] = [];
    let prev: number[] | null = null;
    for (const s of pts) {
      const xy = to(s);
      const ok = Number.isFinite(xy[0]) && Number.isFinite(xy[1]) && inside(xy, cx);
      if (!ok || (prev && Math.hypot(xy[0] - prev[0], xy[1] - prev[1]) > 40)) {
        if (cur.length > 1) out.push(cur);
        cur = [];
      }
      if (ok) cur.push(xy);
      prev = ok ? xy : null;
    }
    if (cur.length > 1) out.push(cur);
    return out;
  }
  const poly = (pts: number[][], color: string, width = 1.4, fill = 'none', dash?: string) => (
    <polyline
      fill={fill}
      fillOpacity={fill === 'none' ? undefined : 0.35}
      stroke={color}
      strokeWidth={width}
      strokeDasharray={dash}
      points={pts.map(([u, v]) => `${u.toFixed(1)},${v.toFixed(1)}`).join(' ')}
    />
  );

  const [r1, r2] = generatingResidual(state.kind, start, x);
  const bracket = bracketQP(map, start);
  const [sq, sp] = left(start);
  const [iq, ip] = right(image);
  const imageInside = inside([iq, ip], 295);

  function slider(key: 'x' | 'q0' | 'p0', label: string, min: number, max: number, step: number, disabled = false) {
    return (
      <label style={{ display: 'block', marginBlock: 6, opacity: disabled ? 0.45 : 1 }}>
        {label} <bdi>{fmt(key === 'x' ? x : state[key])}</bdi>
        <input
          dir="ltr"
          style={{ width: '100%', accentColor: '#0c9687' }}
          type="range"
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          value={key === 'x' ? x : state[key]}
          onInput={e => set({ ...state, [key]: Number(e.currentTarget.value) })}
        />
      </label>
    );
  }

  return (
    <div style={{ padding: '0.8rem', textAlign: 'center' }}>
      <strong>רשת קווים במישור הישן ותמונתה במישור החדש</strong>
      <svg
        viewBox="0 0 390 215"
        style={{ width: '100%', maxHeight: 250, display: 'block' }}
        direction="ltr"
        role="img"
        aria-label="משמאל רשת של קווי מקום קבוע וקווי תנע קבוע במישור (q,p), ומימין תמונתה במישור (Q,P) אחרי השינוי שהפונקציה היוצרת מגדירה, עם תא מסומן ותמונתו"
      >
        {[95, 295].map(cx => (
          <g>
            <rect x={cx - W} y={105 - W} width={2 * W} height={2 * W} fill="currentColor" opacity=".04" />
            <line x1={cx - W} y1={105} x2={cx + W} y2={105} stroke="currentColor" opacity=".25" />
            <line x1={cx} y1={105 - W} x2={cx} y2={105 + W} stroke="currentColor" opacity=".25" />
          </g>
        ))}
        {lines.map(l => pieces(l.old, left, 95).map(p => poly(p, l.color)))}
        {lines.map(l => pieces(l.img, right, 295).map(p => poly(p, l.color)))}
        {poly(cell.old.map(left).concat([left(cell.old[0])]), '#2d6a9f', 2, '#2d6a9f')}
        {pieces(cell.img, right, 295).map(p => poly(p, '#2d6a9f', 2, '#2d6a9f'))}
        <circle cx={sq} cy={sp} r="4.5" fill="#c0392b" />
        {imageInside && <circle cx={iq} cy={ip} r="4.5" fill="#c0392b" />}
        <g fontSize="12" fill="currentColor">
          <text x={95 + W - 4} y={100} textAnchor="end">
            q
          </text>
          <text x={100} y={105 - W + 12}>
            p
          </text>
          <text x={295 + W - 4} y={100} textAnchor="end">
            Q
          </text>
          <text x={300} y={105 - W + 12}>
            P
          </text>
          <text x="95" y="208" textAnchor="middle">
            (q, p) ישן
          </text>
          <text x="295" y="208" textAnchor="middle">
            (Q, P) חדש · חצי רוחב {fmt(half)}
          </text>
        </g>
      </svg>

      <label style={{ display: 'inline-block', marginBlock: 6 }}>
        פונקציה יוצרת{' '}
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
      {slider('x', 'פרמטר x', range ? range[0] : 0, range ? range[1] : 1, 0.05, !range)}
      {slider('q0', 'מקום הנקודה q₀', -1.5, 1.5, 0.1)}
      {slider('p0', 'תנע הנקודה p₀', -1.5, 1.5, 0.1)}

      <output style={{ display: 'block', marginBlock: 6 }} aria-live="polite">
        <bdi dir="ltr">{formulas[state.kind]}</bdi> ·{' '}
        {g.type === 1 ? (
          <bdi dir="ltr">p = ∂F₁/∂q, P = −∂F₁/∂Q</bdi>
        ) : (
          <bdi dir="ltr">p = ∂F₂/∂q, Q = ∂F₂/∂P</bdi>
        )}
        <br />
        תמונת הנקודה <bdi dir="ltr">(Q, P) = ({fmt(image.q)}, {fmt(image.p)})</bdi> · שאריות היחסים{' '}
        <bdi dir="ltr">
          ({fmt(r1)}, {fmt(r2)})
        </bdi>
        <br />
        סוגר <bdi dir="ltr">{'{Q,P}'} = {fmt(bracket)}</bdi> · שטח התא <bdi>{fmt(h * h)}</bdi> ותמונתו{' '}
        <bdi>{fmt(imageArea)}</bdi>
      </output>

      <button class="btn" onClick={() => set(initial)}>
        איפוס
      </button>
    </div>
  );
}
