import { useEffect, useMemo, useState } from 'preact/hooks';
import { subscribeSteps } from '~/ui/steps';
import { adiabaticity, adiabaticRun, phaseSpread, type AdiabaticSystem, type RampKind } from '../physics/adiabatic';

interface State {
  sys: AdiabaticSystem;
  ramp: RampKind;
  /** oscillator: initial and final angular frequency */
  wi: number;
  wf: number;
  /** box: initial and final length */
  Li: number;
  Lf: number;
  /** duration of the change; 0 is a sudden jump */
  tau: number;
  /** initial angle variable */
  phi: number;
}

const initial: State = { sys: 'oscillator', ramp: 'smooth', wi: 1, wf: 2, Li: 2, Lf: 1, tau: 10, phi: 0 };
const fmt = (n: number) => (Number.isFinite(n) ? Number(n.toFixed(3)).toString() : '∞');
const systems: [AdiabaticSystem, string][] = [
  ['oscillator', 'מתנד הרמוני'],
  ['box', 'קופסה עם דופן נעה'],
];
const ramps: [RampKind, string][] = [
  ['smooth', 'שינוי חלק'],
  ['linear', 'שינוי ליניארי'],
];
const numericKeys = ['wi', 'wf', 'Li', 'Lf', 'tau', 'phi'] as const;

export default function AdiabaticLab({ id = 'fig-10-7-laba' }: { id?: string }) {
  const [state, set] = useState<State>(initial);

  useEffect(
    () =>
      subscribeSteps(id, s =>
        set(prev => {
          const next = { ...prev };
          if (s.sys === 'oscillator' || s.sys === 'box') next.sys = s.sys;
          if (s.ramp === 'smooth' || s.ramp === 'linear') next.ramp = s.ramp;
          for (const key of numericKeys) if (typeof s[key] === 'number') next[key] = s[key] as number;
          return next;
        }),
      ),
    [id],
  );

  const box = state.sys === 'box';
  const from = box ? state.Li : state.wi;
  const to = box ? state.Lf : state.wf;
  const params = { system: state.sys, ramp: state.ramp, from, to, tau: state.tau };
  const run = useMemo(
    () => adiabaticRun({ ...params, phi: state.phi, maxSamples: box ? 4000 : 1500 }),
    [state.sys, state.ramp, from, to, state.tau, state.phi],
  );
  const spread = useMemo(() => phaseSpread(params, 36), [state.sys, state.ramp, from, to, state.tau]);
  const eps = useMemo(() => adiabaticity(params), [state.sys, state.ramp, from, to, state.tau]);
  const s = run.samples;

  // ---- left panel: the phase plane, q in x, p in y, separate scales fitted to everything drawn
  // orbit extents: the oscillator ellipse has semi-axes √(2J/ω), √(2Jω); the box rectangle is [0, L] × [−v, v]
  const ellipse = (J: number, w: number) => [Math.sqrt((2 * J) / w), Math.sqrt(2 * J * w)];
  const pf = box ? Math.abs(s[s.length - 1].p) : 0;
  const orbits = box
    ? { start: [state.Li, (Math.PI * run.Ji) / state.Li], predicted: [state.Lf, (Math.PI * run.Ji) / state.Lf], final: [state.Lf, pf] }
    : { start: ellipse(run.Ji, state.wi), predicted: ellipse(run.Ji, state.wf), final: ellipse(run.Jf, state.wf) };
  let qMax = 0,
    pMax = 0;
  for (const [a, b] of Object.values(orbits)) {
    qMax = Math.max(qMax, a);
    pMax = Math.max(pMax, b);
  }
  for (const x of s) {
    qMax = Math.max(qMax, Math.abs(x.q));
    pMax = Math.max(pMax, Math.abs(x.p));
  }
  const kq = box ? 170 / qMax : 84 / qMax;
  const kp = 80 / pMax;
  const lx = (q: number) => (box ? 15 + kq * q : 100 + kq * q);
  const ly = (p: number) => 100 - kp * p;
  const orbit = ([a, b]: number[]) =>
    box
      ? `${lx(0)},${ly(b)} ${lx(a)},${ly(b)} ${lx(a)},${ly(-b)} ${lx(0)},${ly(-b)} ${lx(0)},${ly(b)}`
      : Array.from({ length: 97 }, (_, i) => {
          const u = (2 * Math.PI * i) / 96;
          return `${lx(a * Math.sin(u)).toFixed(1)},${ly(b * Math.cos(u)).toFixed(1)}`;
        }).join(' ');
  const trail = s.map(x => `${lx(x.q).toFixed(1)},${ly(x.p).toFixed(1)}`).join(' ');
  const last = s[s.length - 1];

  // ---- right panel: J(t) above, E(t) below, over the ramp and the tail
  const tEnd = last.t || 1;
  const rx = (t: number) => 214 + (176 * t) / tEnd;
  const Jhi = Math.max(1.2, ...s.map(x => x.J)) * 1.05;
  const Ehi = Math.max(run.Ei, run.EfAdiabatic, ...s.map(x => x.E)) * 1.08;
  const jy = (J: number) => 92 - (82 * J) / Jhi;
  const ey = (E: number) => 192 - (82 * E) / Ehi;
  const Jline = s.map(x => `${rx(x.t).toFixed(1)},${jy(x.J).toFixed(1)}`).join(' ');
  const Eline = s.map(x => `${rx(x.t).toFixed(1)},${ey(x.E).toFixed(1)}`).join(' ');

  function slider(key: (typeof numericKeys)[number], label: string, min: number, max: number, step: number) {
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

  function group<K extends 'sys' | 'ramp'>(key: K, label: string, options: [State[K], string][]) {
    return (
      <div role="group" aria-label={label} style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center', marginTop: 6 }}>
        {options.map(([value, name]) => (
          <button
            class="btn"
            aria-pressed={state[key] === value}
            style={{ fontWeight: state[key] === value ? 700 : 400 }}
            onClick={() => set({ ...state, [key]: value })}
          >
            {name}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div style={{ padding: '0.8rem', textAlign: 'center' }}>
      <strong>{box ? 'חלקיק בקופסה שדופנה זזה' : 'מתנד שתדירותו משתנה'}: מה נשמר כשהפרמטר משתנה לאט?</strong>
      <svg
        viewBox="0 0 400 200"
        style={{ width: '100%', maxHeight: 280, display: 'block' }}
        direction="ltr"
        role="img"
        aria-label={
          box
            ? 'משמאל מישור הפאזה של חלקיק בקופסה: המלבן ההתחלתי, המלבן הסופי, המלבן שחוזה שימור הפעולה והמסלול; מימין הפעולה והאנרגיה כתלות בזמן'
            : 'משמאל מישור הפאזה של המתנד: האליפסה ההתחלתית, האליפסה הסופית, האליפסה שחוזה שימור הפעולה והמסלול; מימין הפעולה והאנרגיה כתלות בזמן'
        }
      >
        <rect x="4" y="4" width="192" height="192" fill="none" stroke="currentColor" opacity=".2" />
        <line x1="4" y1={ly(0)} x2="196" y2={ly(0)} stroke="currentColor" opacity=".25" />
        <line x1={lx(0)} y1="4" x2={lx(0)} y2="196" stroke="currentColor" opacity=".25" />
        <polyline points={trail} fill="none" stroke="#dc7234" strokeWidth="1" opacity=".55" />
        <polyline points={orbit(orbits.start)} fill="none" stroke="currentColor" strokeWidth="1.4" opacity=".45" />
        <polyline points={orbit(orbits.predicted)} fill="none" stroke="#0c9687" strokeWidth="1.4" strokeDasharray="4 3" />
        <polyline points={orbit(orbits.final)} fill="none" stroke="#0c9687" strokeWidth="2" />
        <circle cx={lx(s[0].q)} cy={ly(s[0].p)} r="3.5" fill="currentColor" opacity=".6" />
        <circle cx={lx(last.q)} cy={ly(last.p)} r="4.5" fill="#dc7234" />
        <g fill="currentColor" fontSize="11">
          <text x="192" y={ly(0) - 4} textAnchor="end">
            q
          </text>
          <text x={lx(0) + 4} y="15">
            p
          </text>
        </g>

        <rect x="204" y="4" width="192" height="192" fill="none" stroke="currentColor" opacity=".2" />
        {state.tau > 0 && <rect x={rx(0)} y="6" width={rx(run.tau) - rx(0)} height="188" fill="currentColor" opacity=".06" />}
        <line x1={rx(run.tau)} y1="6" x2={rx(run.tau)} y2="194" stroke="currentColor" strokeDasharray="2 3" opacity=".5" />
        <line x1="210" y1={jy(0)} x2="394" y2={jy(0)} stroke="currentColor" opacity=".3" />
        <line x1="210" y1={ey(0)} x2="394" y2={ey(0)} stroke="currentColor" opacity=".3" />
        <line x1="210" y1={jy(run.Ji)} x2="394" y2={jy(run.Ji)} stroke="#0c9687" strokeDasharray="4 3" opacity=".7" />
        <line x1="210" y1={ey(run.EfAdiabatic)} x2="394" y2={ey(run.EfAdiabatic)} stroke="#dc7234" strokeDasharray="4 3" opacity=".7" />
        <polyline points={Jline} fill="none" stroke="#0c9687" strokeWidth="1.6" />
        <polyline points={Eline} fill="none" stroke="#dc7234" strokeWidth="1.6" />
        <g fill="currentColor" fontSize="10">
          <text x="218" y="16" fill="#0c9687">
            {box ? 'J = |p|L/π' : 'J = E/ω'}
          </text>
          <text x="218" y="116" fill="#dc7234">
            E
          </text>
          <text x={Math.min(rx(run.tau) + 3, 380)} y="190">
            τ
          </text>
          <text x="392" y={jy(0) - 3} textAnchor="end">
            t
          </text>
          <text x="392" y={ey(0) - 3} textAnchor="end">
            t
          </text>
        </g>
      </svg>

      {group('sys', 'מערכת', systems)}
      {group('ramp', 'צורת השינוי', ramps)}
      {box ? slider('Li', 'אורך התחלתי Lᵢ', 0.5, 3, 0.05) : slider('wi', 'תדירות התחלתית ωᵢ', 0.5, 3, 0.05)}
      {box ? slider('Lf', 'אורך סופי L_f', 0.5, 3, 0.05) : slider('wf', 'תדירות סופית ω_f', 0.5, 3, 0.05)}
      {slider('tau', 'משך השינוי τ', 0, 40, 0.1)}
      {slider('phi', 'זווית התחלתית φ', 0, 6.28, 0.01)}

      <output style={{ display: 'block', marginBlock: 6 }} aria-live="polite">
        <bdi>Jᵢ = {fmt(run.Ji)}</bdi> · <bdi>J_f = {fmt(run.Jf)}</bdi> · <bdi>J_f/Jᵢ = {fmt(run.Jf / run.Ji)}</bdi> ·{' '}
        <bdi>Eᵢ = {fmt(run.Ei)}</bdi> · <bdi>E_f = {fmt(run.Ef)}</bdi> · לפי שימור J: <bdi>E_f = {fmt(run.EfAdiabatic)}</bdi>
        <br />
        J_f/Jᵢ על פני 36 זוויות התחלתיות: <bdi>{fmt(spread.min)}</bdi> עד <bdi>{fmt(spread.max)}</bdi>, ממוצע <bdi>{fmt(spread.mean)}</bdi> ·
        איטיות <bdi>ε = {fmt(eps)}</bdi>
      </output>

      <button class="btn" onClick={() => set(initial)}>
        איפוס
      </button>
    </div>
  );
}
