import { useEffect, useMemo, useState } from 'preact/hooks';
import { subscribeSteps } from '~/ui/steps';
import {
  bracketField,
  flowLoop,
  generators,
  poisson,
  type GeneratorKind,
  type PhasePoint,
} from '../physics/hamiltonian';

interface State {
  a: GeneratorKind;
  b: GeneratorKind;
  eps: number;
  q0: number;
  p0: number;
}

const initial: State = { a: 'drift', b: 'kick', eps: 0.4, q0: 1, p0: 1 };
const kinds: GeneratorKind[] = ['drift', 'kick', 'shiftq', 'shiftp', 'squeeze', 'rotate'];
const names: Record<GeneratorKind, string> = {
  drift: 'סחיפה p²/2',
  kick: 'בעיטה q²/2',
  shiftq: 'הזזת מקום p',
  shiftp: 'הזזת תנע q',
  squeeze: 'מתיחה qp',
  rotate: 'סיבוב (q²+p²)/2',
};
const isKind = (v: unknown): v is GeneratorKind => typeof v === 'string' && (kinds as string[]).includes(v);
const fmt = (n: number) => Number(n.toFixed(4));

export default function PoissonFlowLab({ id = 'fig-8-5-laba' }: { id?: string }) {
  const [state, set] = useState<State>(initial);

  useEffect(
    () =>
      subscribeSteps(id, s =>
        set(prev => ({
          a: isKind(s.a) ? s.a : prev.a,
          b: isKind(s.b) ? s.b : prev.b,
          eps: typeof s.eps === 'number' ? s.eps : prev.eps,
          q0: typeof s.q0 === 'number' ? s.q0 : prev.q0,
          p0: typeof s.p0 === 'number' ? s.p0 : prev.p0,
        })),
      ),
    [id],
  );

  const start: PhasePoint = { q: state.q0, p: state.p0 };
  const corners = useMemo(() => flowLoop(state.a, state.b, start, state.eps), [state]);
  // every leg sampled along the exact flow, so curved flows (squeeze, rotation) draw curved
  const legs = useMemo(() => {
    const out: PhasePoint[][] = [];
    const order: [GeneratorKind, number][] = [
      [state.a, state.eps],
      [state.b, state.eps],
      [state.a, -state.eps],
      [state.b, -state.eps],
    ];
    order.forEach(([g, s], i) => {
      const from = corners[i];
      out.push(Array.from({ length: 31 }, (_, j) => generators[g].flow(from, (s * j) / 30)));
    });
    return out;
  }, [corners, state]);

  const end = corners[4];
  const gap = { q: end.q - start.q, p: end.p - start.p };
  const X = bracketField(state.a, state.b, start);
  const pred = { q: state.eps ** 2 * X.q, p: state.eps ** 2 * X.p };
  const gapLen = Math.hypot(gap.q, gap.p);
  const predLen = Math.hypot(pred.q, pred.p);
  const ab = poisson(state.a, state.b, start);

  // phase-plane window [-3, 3] x [-3, 3]
  const S = 3;
  const cx = 195;
  const cy = 125;
  const k = 110 / S;
  const X_ = (q: number) => cx + k * Math.max(-1.6 * S, Math.min(1.6 * S, q));
  const Y_ = (p: number) => cy - k * Math.max(-1.1 * S, Math.min(1.1 * S, p));
  const colors = ['#0c9687', '#dc7234', '#0c9687', '#dc7234'];
  // arrows are magnified so a second-order gap stays visible
  const mag = 2;

  function arrow(from: PhasePoint, d: PhasePoint, color: string, dashed = false) {
    const x1 = X_(from.q);
    const y1 = Y_(from.p);
    const x2 = X_(from.q + mag * d.q);
    const y2 = Y_(from.p + mag * d.p);
    const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
    return (
      <g>
        <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth="2.5" strokeDasharray={dashed ? '5 4' : undefined} />
        {Math.hypot(x2 - x1, y2 - y1) > 6 && (
          <path d="M0 0L-8 -4V4Z" fill={color} transform={`translate(${x2} ${y2}) rotate(${ang})`} />
        )}
      </g>
    );
  }

  function slider(key: 'eps' | 'q0' | 'p0', label: string, min: number, max: number, step: number) {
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

  function picker(key: 'a' | 'b', label: string) {
    return (
      <label style={{ display: 'inline-block', marginInline: 8, marginBlock: 6 }}>
        {label}{' '}
        <select
          value={state[key]}
          onChange={e => {
            const v = e.currentTarget.value;
            if (isKind(v)) set({ ...state, [key]: v });
          }}
        >
          {kinds.map(g => (
            <option value={g}>{names[g]}</option>
          ))}
        </select>
      </label>
    );
  }

  return (
    <div style={{ padding: '0.8rem', textAlign: 'center' }}>
      <strong>לולאת זרימות: A, אחר כך B, ואז שתיהן לאחור</strong>
      <svg
        viewBox="0 0 390 250"
        style={{ width: '100%', maxHeight: 260, display: 'block' }}
        direction="ltr"
        role="img"
        aria-label="מישור הפאזה ובו ארבעת קטעי הלולאה, חץ הפער בין נקודת ההתחלה לנקודת הסיום וחץ התחזית מסוגר פואסון"
      >
        <rect x={cx - 110 * 1.6} y={cy - 110} width={110 * 3.2} height={220} fill="currentColor" opacity=".04" />
        <line x1={cx - 176} y1={cy} x2={cx + 176} y2={cy} stroke="currentColor" opacity=".3" />
        <line x1={cx} y1={cy - 112} x2={cx} y2={cy + 112} stroke="currentColor" opacity=".3" />
        <text x={cx + 170} y={cy - 6} fill="currentColor" fontSize="12" textAnchor="end">
          q
        </text>
        <text x={cx + 6} y={cy - 98} fill="currentColor" fontSize="12">
          p
        </text>
        {legs.map((pts, i) => (
          <polyline
            fill="none"
            stroke={colors[i]}
            strokeWidth="2.2"
            strokeDasharray={i > 1 ? '6 4' : undefined}
            points={pts.map(s => `${X_(s.q).toFixed(1)},${Y_(s.p).toFixed(1)}`).join(' ')}
          />
        ))}
        {arrow(start, pred, '#2d6a9f', true)}
        {arrow(start, gap, '#c0392b')}
        <circle cx={X_(start.q)} cy={Y_(start.p)} r="5" fill="currentColor" />
        <circle cx={X_(end.q)} cy={Y_(end.p)} r="4.5" fill="#c0392b" />
        <g fontSize="11" fill="currentColor">
          <text x="8" y="244">
            ירוק: A · כתום: B · מקווקו: לאחור · אדום: פער · כחול: ε²X (חצים מוגדלים פי 2)
          </text>
        </g>
      </svg>

      <div>
        {picker('a', 'זרימה A')}
        {picker('b', 'זרימה B')}
      </div>
      {slider('eps', 'צעד ε', 0.02, 1, 0.02)}
      {slider('q0', 'מקום התחלתי q₀', -2, 2, 0.1)}
      {slider('p0', 'תנע התחלתי p₀', -2, 2, 0.1)}

      <output style={{ display: 'block', marginBlock: 6 }} aria-live="polite">
        סוגר בנקודת ההתחלה <bdi>{'{A,B}'} = {fmt(ab)}</bdi>
        <br />
        פער מדויק <bdi>
          ({fmt(gap.q)}, {fmt(gap.p)})
        </bdi>{' '}
        · תחזית <bdi>
          ε²X = ({fmt(pred.q)}, {fmt(pred.p)})
        </bdi>
        <br />
        גודל הפער <bdi>{fmt(gapLen)}</bdi> · גודל התחזית <bdi>{fmt(predLen)}</bdi> ·{' '}
        <strong>{gapLen < 1e-9 ? 'הלולאה נסגרת: הזרימות מתחלפות' : 'הלולאה אינה נסגרת'}</strong>
      </output>

      <button class="btn" onClick={() => set(initial)}>
        איפוס
      </button>
    </div>
  );
}
