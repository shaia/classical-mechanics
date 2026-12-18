import { useEffect, useMemo, useState } from 'preact/hooks';
import { subscribeSteps } from '~/ui/steps';
import { generatorField, lieDet, lieMap } from '../physics/canonical';
import { polygonArea, type GeneratorKind, type PhasePoint } from '../physics/hamiltonian';

interface State {
  gen: GeneratorKind;
  eps: number;
  order: number;
}

const initial: State = { gen: 'rotate', eps: 0.5, order: 1 };
const kinds: GeneratorKind[] = ['shiftq', 'shiftp', 'drift', 'kick', 'squeeze', 'rotate'];
const names: Record<GeneratorKind, string> = {
  shiftq: 'הזזת מקום G = p',
  shiftp: 'הזזת תנע G = q',
  drift: 'סחיפה G = p²/2',
  kick: 'בעיטה G = q²/2',
  squeeze: 'מתיחה G = qp',
  rotate: 'סיבוב G = (q²+p²)/2',
};
const fields: Record<GeneratorKind, string> = {
  shiftq: 'δq = ε, δp = 0',
  shiftp: 'δq = 0, δp = −ε',
  drift: 'δq = εp, δp = 0',
  kick: 'δq = 0, δp = −εq',
  squeeze: 'δq = εq, δp = −εp',
  rotate: 'δq = εp, δp = −εq',
};
const orders = [1, 2, 3];
const isKind = (v: unknown): v is GeneratorKind => typeof v === 'string' && (kinds as string[]).includes(v);
const fmt = (n: number) => Number(n.toFixed(4));
const centre: PhasePoint = { q: 1, p: 0.5 };
const radius = 0.5;
const ring = Array.from({ length: 120 }, (_, i) => {
  const a = (2 * Math.PI * i) / 120;
  return { q: centre.q + radius * Math.cos(a), p: centre.p + radius * Math.sin(a) };
});

export default function GeneratorLab({ id = 'fig-9-4-laba' }: { id?: string }) {
  const [state, set] = useState<State>(initial);

  useEffect(
    () =>
      subscribeSteps(id, s =>
        set(prev => ({
          gen: isKind(s.gen) ? s.gen : prev.gen,
          eps: typeof s.eps === 'number' ? s.eps : prev.eps,
          order: typeof s.order === 'number' && orders.includes(s.order) ? s.order : prev.order,
        })),
      ),
    [id],
  );

  const exact = useMemo(() => ring.map(s => lieMap(state.gen, s, state.eps, Infinity)), [state.gen, state.eps]);
  const cut = useMemo(() => ring.map(s => lieMap(state.gen, s, state.eps, state.order)), [state]);
  const gap = Math.max(...exact.map((s, i) => Math.hypot(s.q - cut[i].q, s.p - cut[i].p)));
  const detCut = lieDet(state.gen, centre, state.eps, state.order);
  const detExact = lieDet(state.gen, centre, state.eps, Infinity);
  const area0 = Math.PI * radius * radius;
  const areaCut = Math.abs(polygonArea(cut)) / area0;
  const areaExact = Math.abs(polygonArea(exact)) / area0;
  const X = generatorField(state.gen, centre);

  // phase-plane window [-3, 3] x [-2.2, 2.2]
  const cx = 195;
  const cy = 112;
  const k = 40;
  const X_ = (q: number) => cx + k * Math.max(-4.6, Math.min(4.6, q));
  const Y_ = (p: number) => cy - k * Math.max(-2.7, Math.min(2.7, p));
  const poly = (pts: PhasePoint[], color: string, dash?: string, fill = 'none') => (
    <polygon
      fill={fill}
      fillOpacity={fill === 'none' ? undefined : 0.12}
      stroke={color}
      strokeWidth="2.2"
      strokeDasharray={dash}
      points={pts.map(s => `${X_(s.q).toFixed(1)},${Y_(s.p).toFixed(1)}`).join(' ')}
    />
  );
  function arrow(from: PhasePoint, d: PhasePoint, color: string) {
    const x1 = X_(from.q);
    const y1 = Y_(from.p);
    const x2 = X_(from.q + d.q);
    const y2 = Y_(from.p + d.p);
    const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
    return (
      <g>
        <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth="1.8" />
        {Math.hypot(x2 - x1, y2 - y1) > 6 && <path d="M0 0L-7 -3.5V3.5Z" fill={color} transform={`translate(${x2} ${y2}) rotate(${ang})`} />}
      </g>
    );
  }
  const marks = ring.filter((_, i) => i % 15 === 0);

  return (
    <div style={{ padding: '0.8rem', textAlign: 'center' }}>
      <strong>טבעת מצבים: הזרימה המדויקת של G לעומת טור לי קטוע</strong>
      <svg
        viewBox="0 0 390 230"
        style={{ width: '100%', maxHeight: 260, display: 'block' }}
        direction="ltr"
        role="img"
        aria-label="מישור הפאזה ובו טבעת של מצבים התחלתיים, תמונתה בזרימה המדויקת של המחולל, תמונתה בטור לי הקטוע וחיצי השדה כפול הפרמטר"
      >
        <rect x={cx - 184} y={cy - 108} width={368} height={216} fill="currentColor" opacity=".04" />
        <line x1={cx - 184} y1={cy} x2={cx + 184} y2={cy} stroke="currentColor" opacity=".3" />
        <line x1={cx} y1={cy - 108} x2={cx} y2={cy + 108} stroke="currentColor" opacity=".3" />
        <text x={cx + 178} y={cy - 6} fill="currentColor" fontSize="12" textAnchor="end">
          q
        </text>
        <text x={cx + 6} y={cy - 94} fill="currentColor" fontSize="12">
          p
        </text>
        {poly(ring, '#888', undefined, '#888')}
        {poly(exact, '#0c9687', undefined, '#0c9687')}
        {poly(cut, '#dc7234', '6 4')}
        {marks.map(s => {
          const f = generatorField(state.gen, s);
          return arrow(s, { q: state.eps * f.q, p: state.eps * f.p }, '#2d6a9f');
        })}
        <g fontSize="11" fill="currentColor">
          <text x="8" y="224">
            אפור: טבעת התחלתית · ירוק: זרימה מדויקת · כתום מקווקו: טור קטוע · כחול: εX_G
          </text>
        </g>
      </svg>

      <label style={{ display: 'inline-block', marginInline: 8, marginBlock: 6 }}>
        מחולל{' '}
        <select
          value={state.gen}
          onChange={e => {
            const v = e.currentTarget.value;
            if (isKind(v)) set({ ...state, gen: v });
          }}
        >
          {kinds.map(g => (
            <option value={g}>{names[g]}</option>
          ))}
        </select>
      </label>
      <label style={{ display: 'inline-block', marginInline: 8, marginBlock: 6 }}>
        סדר הטור{' '}
        <select value={String(state.order)} onChange={e => set({ ...state, order: Number(e.currentTarget.value) })}>
          {orders.map(n => (
            <option value={String(n)}>{n}</option>
          ))}
        </select>
      </label>
      <label style={{ display: 'block', marginBlock: 6 }}>
        פרמטר ε <bdi>{fmt(state.eps)}</bdi>
        <input
          dir="ltr"
          style={{ width: '100%', accentColor: '#0c9687' }}
          type="range"
          min={-1.5}
          max={1.5}
          step={0.05}
          value={state.eps}
          onInput={e => set({ ...state, eps: Number(e.currentTarget.value) })}
        />
      </label>

      <output style={{ display: 'block', marginBlock: 6 }} aria-live="polite">
        צעד אינפיניטסימלי <bdi dir="ltr">{fields[state.gen]}</bdi> · בנקודה (1, 0.5){' '}
        <bdi dir="ltr">
          X_G = ({fmt(X.q)}, {fmt(X.p)})
        </bdi>
        <br />
        גורם השטח בטור הקטוע <bdi>{fmt(detCut)}</bdi> · בזרימה המדויקת <bdi>{fmt(detExact)}</bdi>
        <br />
        שטח הטבעת יחסית להתחלה: קטוע <bdi>{fmt(areaCut)}</bdi> · מדויק <bdi>{fmt(areaExact)}</bdi> · מרחק מרבי בין
        התמונות <bdi>{fmt(gap)}</bdi>
      </output>

      <button class="btn" onClick={() => set(initial)}>
        איפוס
      </button>
    </div>
  );
}
