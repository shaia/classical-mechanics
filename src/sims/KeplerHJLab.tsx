import { useEffect, useMemo, useState } from 'preact/hooks';
import { subscribeSteps } from '~/ui/steps';
import { closedForm, conicRadius, minimumEnergy, orbitPoints, quadrature, stateAt, veff } from '../physics/keplerhj';

interface State {
  /** energy E (m = k = 1) */
  E: number;
  /** angular momentum ℓ = p_φ, the separation constant */
  l: number;
  /** strength λ of the extra λ/r² term (0 is pure Kepler) */
  lam: number;
  /** time since the periapsis as a fraction of the radial period */
  f: number;
}

const initial: State = { E: -0.3, l: 1, lam: 0, f: 0 };
const KEYS = ['E', 'l', 'lam', 'f'] as const;
const TURNS = 3;
const fmt = (n: number) => Number(n.toFixed(3));
const green = '#0c9687';
const orange = '#dc7234';

export default function KeplerHJLab({ id = 'fig-10-4-laba' }: { id?: string }) {
  const [state, set] = useState<State>(initial);

  useEffect(
    () =>
      subscribeSteps(id, s =>
        set(prev => {
          const next = { ...prev };
          for (const key of KEYS) if (typeof s[key] === 'number') next[key] = s[key] as number;
          return next;
        }),
      ),
    [id],
  );

  const q = { E: state.E, l: state.l, lam: state.lam };
  const Q = useMemo(() => quadrature(q), [state.E, state.l, state.lam]);
  const cf = Q ? closedForm(q) : null;
  const now = Q ? stateAt(Q, state.f) : null;
  const L2 = state.l * state.l + 2 * state.lam;
  const Vmin = L2 > 0 ? minimumEnergy(state.l, state.lam) : -2;

  // left panel: V_eff(r) for 0 < r ≤ rTop, energies from yLo to yHi
  const rTop = Q ? 1.2 * Q.el.rMax : Math.max(4, 3 * Math.max(L2, 0.3));
  const yLo = 1.25 * Math.min(Vmin, state.E);
  const yHi = -0.6 * yLo;
  const lx = (r: number) => 14 + (176 * r) / rTop;
  const ly = (V: number) => 14 + (172 * (yHi - Math.max(yLo, Math.min(yHi, V)))) / (yHi - yLo);
  const curve = Array.from({ length: 161 }, (_, i) => {
    const r = rTop * (0.01 + (0.99 * i) / 160);
    return `${lx(r).toFixed(1)},${ly(veff(r, state.l, state.lam)).toFixed(1)}`;
  }).join(' ');

  // right panel: the orbit, fitted to its bounding box together with the centre
  const pts = Q ? orbitPoints(Q, TURNS) : [];
  const conicOk = Q !== null && 1 + 2 * state.E * state.l * state.l >= 0;
  const conic: [number, number][] = conicOk
    ? Array.from({ length: 241 }, (_, i) => {
        const f = (2 * Math.PI * i) / 240;
        const r = conicRadius(f, state.E, state.l);
        return [r * Math.cos(f), r * Math.sin(f)];
      })
    : [];
  let xMin = 0,
    xMax = 0,
    yMin = 0,
    yMax = 0;
  for (const [x, y] of [...pts, ...conic]) {
    xMin = Math.min(xMin, x);
    xMax = Math.max(xMax, x);
    yMin = Math.min(yMin, y);
    yMax = Math.max(yMax, y);
  }
  const k = Math.min(176 / (xMax - xMin || 1), 172 / (yMax - yMin || 1));
  const ox = 300 - (k * (xMin + xMax)) / 2;
  const oy = 100 + (k * (yMin + yMax)) / 2;
  const toSvg = ([x, y]: [number, number]) => `${(ox + k * x).toFixed(1)},${(oy - k * y).toFixed(1)}`;
  const body: [number, number] | null = now ? [now.r * Math.cos(now.phi), now.r * Math.sin(now.phi)] : null;

  function slider(key: keyof State, label: string, min: number, max: number, step: number) {
    return (
      <label style={{ display: 'block', marginBlock: 6 }}>
        {label} <bdi>{state[key]}</bdi>
        <input
          dir="ltr"
          style={{ width: '100%', accentColor: green }}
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
      <strong>בעיית קפלר מהפרדת משתנים: הפוטנציאל האפקטיבי והמסלול שנבנה מ־∂W/∂ℓ</strong>
      <svg
        viewBox="0 0 400 200"
        style={{ width: '100%', maxHeight: 280, display: 'block' }}
        direction="ltr"
        role="img"
        aria-label="משמאל הפוטנציאל האפקטיבי כפונקציה של המרחק, קו האנרגיה ונקודות המפנה; מימין המסלול שנבנה באינטגרציה מספרית מעל חתך החרוט האנליטי, והגוף הנע עליו"
      >
        <rect x="4" y="4" width="192" height="192" fill="none" stroke="currentColor" opacity=".2" />
        <line x1="4" y1={ly(0)} x2="196" y2={ly(0)} stroke="currentColor" opacity=".25" />
        <line x1={lx(0)} y1="8" x2={lx(0)} y2="192" stroke="currentColor" opacity=".25" />
        <polyline points={curve} fill="none" stroke="currentColor" strokeWidth="1.4" opacity=".8" />
        <line x1={lx(0)} y1={ly(state.E)} x2="192" y2={ly(state.E)} stroke={orange} strokeDasharray="4 3" opacity=".8" />
        {Q && (
          <>
            <line x1={lx(Q.el.rMin)} y1={ly(state.E)} x2={lx(Q.el.rMax)} y2={ly(state.E)} stroke={green} strokeWidth="3" />
            <circle cx={lx(Q.el.rMin)} cy={ly(state.E)} r="3.5" fill={green} />
            <circle cx={lx(Q.el.rMax)} cy={ly(state.E)} r="3.5" fill={green} />
            {now && <circle cx={lx(now.r)} cy={ly(state.E)} r="5" fill={orange} />}
          </>
        )}
        <g fill="currentColor" fontSize="11">
          <text x="192" y={ly(0) - 4} textAnchor="end">
            r
          </text>
          <text x={lx(0) + 4} y="18">
            V_eff
          </text>
          <text x="190" y={ly(state.E) + 12} textAnchor="end" fill={orange}>
            E
          </text>
          {Q && (
            <>
              <text x={lx(Q.el.rMin)} y={ly(state.E) - 7} textAnchor="middle" fill={green}>
                r₋
              </text>
              <text x={lx(Q.el.rMax)} y={ly(state.E) - 7} textAnchor="middle" fill={green}>
                r₊
              </text>
            </>
          )}
        </g>

        <rect x="204" y="4" width="192" height="192" fill="none" stroke="currentColor" opacity=".2" />
        {conicOk && (
          <polyline points={conic.map(toSvg).join(' ')} fill="none" stroke={orange} strokeWidth="2.6" strokeDasharray="5 4" opacity=".75" />
        )}
        {Q && <polyline points={pts.map(toSvg).join(' ')} fill="none" stroke={green} strokeWidth="1.5" />}
        <circle cx={ox} cy={oy} r="3" fill="currentColor" opacity=".6" />
        {body && (
          <>
            <line x1={ox} y1={oy} x2={ox + k * body[0]} y2={oy - k * body[1]} stroke={orange} strokeWidth="1" opacity=".7" />
            <circle cx={ox + k * body[0]} cy={oy - k * body[1]} r="5" fill={orange} />
          </>
        )}
        {!Q && (
          <text x="300" y="104" textAnchor="middle" fontSize="11" fill="currentColor">
            {L2 > 0 ? 'E < V_eff,min' : 'ℓ² + 2λ ≤ 0'}
          </text>
        )}
      </svg>

      {slider('E', 'אנרגיה E', -2, -0.05, 0.01)}
      {slider('l', 'תנע זוויתי ℓ', 0.2, 2, 0.01)}
      {slider('lam', 'איבר נוסף λ/r²', -0.2, 0.5, 0.01)}
      {slider('f', 'זמן מאז נקודת הקרבה t/T', 0, 1, 0.01)}

      <output style={{ display: 'block', marginBlock: 6 }} aria-live="polite">
        {Q && cf && now ? (
          <>
            <bdi>e = {fmt(Q.el.e)}</bdi> · <bdi>r₋ = {fmt(Q.el.rMin)}</bdi> · <bdi>r₊ = {fmt(Q.el.rMax)}</bdi> · <bdi>a = {fmt(Q.el.a)}</bdi> ·{' '}
            <bdi>Δφ (r₋→r₊) = {fmt(Q.dphi)}</bdi> · <bdi>T מ־∂W/∂E = {fmt(Q.period)}</bdi> · <bdi>2πa^(3/2) = {fmt(cf.period)}</bdi> ·{' '}
            <bdi>J_r = {fmt(Q.Jr)}</bdi> · <bdi>{state.lam === 0 ? '1/√(−2E) − ℓ' : '1/√(−2E) − √(ℓ²+2λ)'} = {fmt(cf.Jr)}</bdi> · <bdi>t = {fmt(now.t)}</bdi> ·{' '}
            <bdi>r = {fmt(now.r)}</bdi> · <bdi>φ = {fmt(now.phi)}</bdi>
          </>
        ) : (
          <>
            {L2 > 0 ? (
              <>
                אין תנועה קשורה: האנרגיה נמוכה מתחתית הפוטנציאל האפקטיבי, <bdi>V_eff,min = {fmt(Vmin)}</bdi>
              </>
            ) : (
              <>
                אין מחסום צנטריפוגלי: <bdi>ℓ² + 2λ = {fmt(L2)} ≤ 0</bdi>, והגוף נופל אל המרכז
              </>
            )}
          </>
        )}
      </output>

      <button class="btn" onClick={() => set(initial)}>
        איפוס
      </button>
    </div>
  );
}
