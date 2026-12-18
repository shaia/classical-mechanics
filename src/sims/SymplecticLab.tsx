import { useEffect, useState } from 'preact/hooks';
import { subscribeSteps } from '~/ui/steps';
import { applyLinear, det, linearMaps, symplecticDefect, twoPairMap, type LinearKind, type Matrix } from '../physics/canonical';
import type { PhasePoint } from '../physics/hamiltonian';

type Kind = LinearKind | 'pairs' | 'swap';

interface State {
  kind: Kind;
  x: number;
  k: number;
}

const single: { kind: LinearKind; label: string; range: [number, number, number]; x0: number }[] = [
  { kind: 'shear', label: 'גזירה Q=q+xp', range: [-2, 2, 0.05], x0: 1 },
  { kind: 'rotation', label: 'סיבוב בזווית x', range: [-3.14, 3.14, 0.02], x0: 0.8 },
  { kind: 'squeeze', label: 'כיווץ Q=xq, P=p/x', range: [0.3, 3, 0.05], x0: 2 },
  { kind: 'lesson', label: 'Q=2q+p, P=xq+3p', range: [0, 10, 0.5], x0: 4 },
  { kind: 'stretch', label: 'מתיחה Q=xq, P=xp', range: [0.3, 2, 0.05], x0: 1.5 },
];
const pairNames: Record<'pairs' | 'swap', string> = {
  pairs: 'שתי דרגות חופש: (k,1/k) ו־(1/k,k)',
  swap: 'שתי דרגות חופש: (k,k) ו־(1/k,1/k)',
};
const kinds: Kind[] = [...single.map(s => s.kind), 'pairs', 'swap'];
const isKind = (v: unknown): v is Kind => typeof v === 'string' && (kinds as string[]).includes(v);
const initial: State = { kind: 'shear', x: 1, k: 2 };
const fmt = (n: number) => Number(n.toFixed(4));
const num = (v: unknown, prev: number) => (typeof v === 'number' && Number.isFinite(v) ? v : prev);

const square: PhasePoint[] = [
  { q: 0, p: 0 },
  { q: 1, p: 0 },
  { q: 1, p: 1 },
  { q: 0, p: 1 },
];
const circle: PhasePoint[] = Array.from({ length: 97 }, (_, i) => ({
  q: Math.cos((2 * Math.PI * i) / 96),
  p: Math.sin((2 * Math.PI * i) / 96),
}));

export default function SymplecticLab({ id = 'fig-9-2-laba' }: { id?: string }) {
  const [state, set] = useState<State>(initial);

  useEffect(
    () =>
      subscribeSteps(id, s =>
        set(prev => ({
          kind: isKind(s.kind) ? s.kind : prev.kind,
          x: num(s.x, prev.x),
          k: num(s.k, prev.k),
        })),
      ),
    [id],
  );

  const two = state.kind === 'pairs' || state.kind === 'swap';
  const M: Matrix = two ? twoPairMap(state.kind as 'pairs' | 'swap', state.k) : linearMaps[state.kind as LinearKind].M(state.x);
  const D = det(M);
  const defect = symplecticDefect(M);
  // the (q_i, p_i) block of a diagonal two-pair map, coordinates ordered (q1, q2, p1, p2)
  const blocks: Matrix[] = two
    ? [
        [
          [M[0][0], M[0][2]],
          [M[2][0], M[2][2]],
        ],
        [
          [M[1][1], M[1][3]],
          [M[3][1], M[3][3]],
        ],
      ]
    : [M];
  const areas = blocks.map(det);
  const symplectic = defect < 1e-9;

  const H = 120;
  const cy = 118;
  const centres = two ? [100, 300] : [200];
  // a common scale: everything the panels show fits inside ±half
  const reach = Math.max(
    1.4,
    ...blocks.flatMap(B => [...square, ...circle].map(s => applyLinear(B, s)).flatMap(s => [Math.abs(s.q), Math.abs(s.p)])),
  );
  const half = Math.min(6, 1.12 * reach);
  const R = two ? 86 : 100;
  const k = R / half;
  const clip = (v: number) => Math.max(-half, Math.min(half, v));
  const pts = (cx: number, list: PhasePoint[]) => list.map(s => `${(cx + k * clip(s.q)).toFixed(1)},${(cy - k * clip(s.p)).toFixed(1)}`).join(' ');

  const meta = single.find(s => s.kind === state.kind);

  return (
    <div style={{ padding: '0.8rem', textAlign: 'center' }}>
      <strong>העתקה ליניארית של מישור הפאזה ותנאי הסימפלקטיות</strong>
      <svg
        viewBox={`0 0 400 ${2 * H}`}
        style={{ width: '100%', maxHeight: 260, display: 'block' }}
        direction="ltr"
        role="img"
        aria-label="ריבוע היחידה ומעגל היחידה במישור הפאזה ותמונותיהם תחת ההעתקה הליניארית הנבחרת, ובמצב של שתי דרגות חופש מישור נפרד לכל זוג"
      >
        {centres.map((cx, i) => (
          <g>
            <rect x={cx - R} y={cy - R} width={2 * R} height={2 * R} fill="currentColor" opacity=".04" />
            <line x1={cx - R} y1={cy} x2={cx + R} y2={cy} stroke="currentColor" opacity=".3" />
            <line x1={cx} y1={cy - R} x2={cx} y2={cy + R} stroke="currentColor" opacity=".3" />
            <text x={cx + R - 4} y={cy - 5} fill="currentColor" fontSize="12" textAnchor="end">
              {two ? `q${i + 1}` : 'q'}
            </text>
            <text x={cx + 5} y={cy - R + 12} fill="currentColor" fontSize="12">
              {two ? `p${i + 1}` : 'p'}
            </text>
            <polygon points={pts(cx, square)} fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 3" opacity=".6" />
            <polyline points={pts(cx, circle)} fill="none" stroke="currentColor" strokeWidth="1.2" strokeDasharray="4 3" opacity=".5" />
            <polygon points={pts(cx, square.map(s => applyLinear(blocks[i], s)))} fill="#0c9687" fillOpacity=".18" stroke="#0c9687" strokeWidth="2" />
            <polyline points={pts(cx, circle.map(s => applyLinear(blocks[i], s)))} fill="none" stroke="#dc7234" strokeWidth="2" />
            <circle cx={cx + k * clip(applyLinear(blocks[i], { q: 1, p: 0 }).q)} cy={cy - k * clip(applyLinear(blocks[i], { q: 1, p: 0 }).p)} r="4.5" fill="#c0392b" />
            {two && (
              <text x={cx} y={cy + R + 14} fill="currentColor" fontSize="12" textAnchor="middle">
                שטח הזוג {i + 1}: {fmt(areas[i])}
              </text>
            )}
          </g>
        ))}
      </svg>

      <label style={{ display: 'inline-block', marginBlock: 6 }}>
        העתקה{' '}
        <select
          value={state.kind}
          onChange={e => {
            const v = e.currentTarget.value;
            if (!isKind(v)) return;
            const s = single.find(o => o.kind === v);
            set({ ...state, kind: v, x: s ? s.x0 : state.x });
          }}
        >
          {single.map(s => (
            <option value={s.kind}>{s.label}</option>
          ))}
          <option value="pairs">{pairNames.pairs}</option>
          <option value="swap">{pairNames.swap}</option>
        </select>
      </label>
      {meta && (
        <label style={{ display: 'block', marginBlock: 6 }}>
          פרמטר x <bdi>{fmt(state.x)}</bdi>
          <input
            dir="ltr"
            style={{ width: '100%', accentColor: '#0c9687' }}
            type="range"
            min={meta.range[0]}
            max={meta.range[1]}
            step={meta.range[2]}
            value={state.x}
            onInput={e => set({ ...state, x: Number(e.currentTarget.value) })}
          />
        </label>
      )}
      {two && (
        <label style={{ display: 'block', marginBlock: 6 }}>
          מקדם k <bdi>{fmt(state.k)}</bdi>
          <input
            dir="ltr"
            style={{ width: '100%', accentColor: '#0c9687' }}
            type="range"
            min={0.4}
            max={2.5}
            step={0.05}
            value={state.k}
            onInput={e => set({ ...state, k: Number(e.currentTarget.value) })}
          />
        </label>
      )}

      <output style={{ display: 'block', marginBlock: 6 }} aria-live="polite">
        {two ? (
          <>
            נפח ארבע־ממדי <bdi>det M = {fmt(D)}</bdi> · שטחי הזוגות <bdi>{fmt(areas[0])}</bdi> ו־<bdi>{fmt(areas[1])}</bdi> · סכומם{' '}
            <bdi>{fmt(areas[0] + areas[1])}</bdi>
          </>
        ) : (
          <>
            <bdi>det M = {'{Q,P}'} = {fmt(D)}</bdi> · מטריצה{' '}
            <bdi>
              [[{fmt(M[0][0])}, {fmt(M[0][1])}], [{fmt(M[1][0])}, {fmt(M[1][1])}]]
            </bdi>
          </>
        )}
        <br />
        סטייה מן התנאי <bdi>max|MᵀJM−J| = {fmt(defect)}</bdi> ·{' '}
        <strong>{symplectic ? 'ההעתקה סימפלקטית (קנונית)' : 'ההעתקה אינה סימפלקטית'}</strong>
      </output>

      <button class="btn" onClick={() => set(initial)}>
        איפוס
      </button>
    </div>
  );
}
