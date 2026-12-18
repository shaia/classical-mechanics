import { useEffect, useMemo, useState } from 'preact/hooks';
import { subscribeSteps } from '~/ui/steps';
import {
  legendreBranches,
  legendreFamily,
  legendreSup,
  type LegendreKind,
} from '../physics/hamiltonian';

interface State {
  kind: LegendreKind;
  p: number;
}

const kinds: { kind: LegendreKind; label: string }[] = [
  { kind: 'quadratic', label: 'v²/2' },
  { kind: 'quartic', label: 'v⁴/4' },
  { kind: 'relativistic', label: '−√(1−v²)' },
  { kind: 'nonconvex', label: 'v⁴/4−v²/2' },
];

const initial: State = { kind: 'quadratic', p: 1 };
const P_MAX = 2.4;
const fmt = (n: number) => Number(n.toFixed(3));
const colors = ['#dc7234', '#2d6a9f', '#8e44ad'];

export default function LegendreLab({ id = 'fig-8-1-laba' }: { id?: string }) {
  const [state, set] = useState<State>(initial);

  useEffect(
    () =>
      subscribeSteps(id, s =>
        set(prev => ({
          kind: typeof s.kind === 'string' && s.kind in legendreFamily ? (s.kind as LegendreKind) : prev.kind,
          p: typeof s.p === 'number' ? s.p : prev.p,
        })),
      ),
    [id],
  );

  const fam = legendreFamily[state.kind];
  const [va, vb] = fam.vRange;

  // fixed vertical window per function: the curve and every intercept -g(p) for |p| <= P_MAX
  const view = useMemo(() => {
    const curve = Array.from({ length: 161 }, (_, i) => {
      const v = va + ((vb - va) * i) / 160;
      return [v, fam.f(v)] as [number, number];
    });
    const gSamples: { p: number; g: number }[] = [];
    const sup: [number, number][] = [];
    for (let i = 0; i <= 96; i++) {
      const p = -P_MAX + (2 * P_MAX * i) / 96;
      for (const b of legendreBranches(state.kind, p)) gSamples.push({ p, g: b.g });
      sup.push([p, fam.g ? fam.g(p) : legendreSup(state.kind, p).g]);
    }
    const ys = [...curve.map(c => c[1]), ...gSamples.map(s => -s.g), 0];
    const gs = [...gSamples.map(s => s.g), ...sup.map(s => s[1]), 0];
    return {
      curve,
      gSamples,
      sup,
      fLo: Math.min(...ys),
      fHi: Math.max(...ys),
      gLo: Math.min(...gs),
      gHi: Math.max(...gs),
    };
  }, [state.kind]);

  const branches = legendreBranches(state.kind, state.p);
  const best = fam.g ? { g: fam.g(state.p) } : legendreSup(state.kind, state.p);
  const h = 1e-4;
  const slopeOfG = fam.g ? (fam.g(state.p + h) - fam.g(state.p - h)) / (2 * h) : null;

  // top panel: f(v) with tangent lines; v = 0 axis carries the intercepts
  const X = (v: number) => 36 + (330 * (v - va)) / (vb - va);
  const pad = 0.08 * (view.fHi - view.fLo || 1);
  const Y = (y: number) => 14 + (130 * (view.fHi + pad - y)) / (view.fHi - view.fLo + 2 * pad);
  // bottom panel: g(p)
  const PX = (p: number) => 36 + (330 * (p + P_MAX)) / (2 * P_MAX);
  const gpad = 0.08 * (view.gHi - view.gLo || 1);
  const GY = (g: number) => 172 + (100 * (view.gHi + gpad - g)) / (view.gHi - view.gLo + 2 * gpad);

  return (
    <div style={{ padding: '0.8rem', textAlign: 'center' }}>
      <strong>משיק בשיפוע p, החיתוך שלו בציר האנכי, וההתמרה g(p)</strong>
      <div role="group" aria-label="בחירת הפונקציה" style={{ display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap', marginBlock: 6 }}>
        {kinds.map(k => (
          <button
            class="btn"
            aria-pressed={state.kind === k.kind}
            style={{ fontWeight: state.kind === k.kind ? 700 : 400, opacity: state.kind === k.kind ? 1 : 0.65 }}
            onClick={() => set({ ...state, kind: k.kind })}
          >
            <bdi dir="ltr">f = {k.label}</bdi>
          </button>
        ))}
      </div>
      <svg
        viewBox="0 0 390 300"
        style={{ width: '100%', maxHeight: 320, display: 'block' }}
        direction="ltr"
        role="img"
        aria-label="למעלה גרף הפונקציה והמשיקים בשיפוע הנבחר עם נקודת החיתוך בציר האנכי, למטה גרף ההתמרה כפונקציה של השיפוע"
      >
        <defs>
          <clipPath id={id + '-top'}>
            <rect x="36" y="14" width="330" height="130" />
          </clipPath>
        </defs>
        <rect x="36" y="14" width="330" height="130" fill="currentColor" opacity=".05" />
        <line x1="36" y1={Y(0)} x2="366" y2={Y(0)} stroke="currentColor" opacity=".3" />
        <line x1={X(0)} y1="14" x2={X(0)} y2="144" stroke="currentColor" opacity=".3" />
        <polyline
          fill="none"
          stroke="#0c9687"
          strokeWidth="2.5"
          points={view.curve.map(([v, y]) => `${X(v).toFixed(1)},${Y(y).toFixed(1)}`).join(' ')}
        />
        <g clipPath={`url(#${id}-top)`}>
          {branches.map((b, i) => {
            const y0 = fam.f(b.v);
            const line = (v: number) => y0 + state.p * (v - b.v);
            return (
              <g key={i}>
                <line x1={X(va)} y1={Y(line(va))} x2={X(vb)} y2={Y(line(vb))} stroke={colors[i]} strokeWidth="1.8" />
                <circle cx={X(b.v)} cy={Y(y0)} r="5" fill={colors[i]} />
                <circle cx={X(0)} cy={Y(-b.g)} r="4" fill="white" stroke={colors[i]} strokeWidth="2" />
              </g>
            );
          })}
        </g>
        <g fill="currentColor" fontSize="11">
          <text x="40" y="26">f(v)</text>
          <text x="362" y={Y(0) - 4} textAnchor="end">v</text>
          {branches[0] && (
            <text x={X(0) + 6} y={Y(-branches[0].g) + 14}>
              −g(p)
            </text>
          )}
        </g>

        <rect x="36" y="172" width="330" height="100" fill="currentColor" opacity=".05" />
        <line x1="36" y1={GY(0)} x2="366" y2={GY(0)} stroke="currentColor" opacity=".3" />
        <line x1={PX(0)} y1="172" x2={PX(0)} y2="272" stroke="currentColor" opacity=".3" />
        {view.gSamples.map((s, i) => (
          <circle key={i} cx={PX(s.p)} cy={GY(s.g)} r="1.3" fill="#888" />
        ))}
        <polyline
          fill="none"
          stroke="#0c9687"
          strokeWidth="2.2"
          points={view.sup.map(([p, g]) => `${PX(p).toFixed(1)},${GY(g).toFixed(1)}`).join(' ')}
        />
        <line x1={PX(state.p)} y1="172" x2={PX(state.p)} y2="272" stroke="#dc7234" strokeDasharray="3 3" />
        {branches.map((b, i) => (
          <circle key={i} cx={PX(state.p)} cy={GY(b.g)} r="4.5" fill={colors[i]} />
        ))}
        <g fill="currentColor" fontSize="11">
          <text x="40" y="184">g(p)</text>
          <text x="362" y="290" textAnchor="end">p</text>
          <text x="40" y="290">{-P_MAX}</text>
          <text x={PX(0)} y="290" textAnchor="middle">0</text>
        </g>
      </svg>

      <label style={{ display: 'block', marginBlock: 6 }}>
        שיפוע p <bdi>{fmt(state.p)}</bdi>
        <input
          dir="ltr"
          style={{ width: '100%', accentColor: '#0c9687' }}
          type="range"
          min={-P_MAX}
          max={P_MAX}
          step={0.05}
          value={state.p}
          onInput={e => set({ ...state, p: Number(e.currentTarget.value) })}
        />
      </label>

      <output style={{ display: 'block', marginBlock: 6 }} aria-live="polite">
        מספר ענפים: <strong>{branches.length}</strong>
        {branches.map((b, i) => (
          <span key={i}>
            {' · '}
            <bdi dir="ltr">
              v = {fmt(b.v)}, g = {fmt(b.g)}
            </bdi>
          </span>
        ))}
        <br />
        ערך מרבי של <bdi dir="ltr">pv − f(v)</bdi>: <bdi dir="ltr">{fmt(best.g)}</bdi>
        {slopeOfG !== null && (
          <>
            {' · '}שיפוע ההתמרה <bdi dir="ltr">g′(p) = {fmt(slopeOfG)}</bdi>
          </>
        )}
      </output>

      <button class="btn" onClick={() => set(initial)}>
        איפוס
      </button>
    </div>
  );
}
