import { useEffect, useState } from 'preact/hooks';
import { subscribeSteps } from '~/ui/steps';
import { coupledMatrices, evaluateNormalMotion2, solveGeneralizedEigen2, type Vec2 } from '../physics/smallosc2d';

type Preset = 'pluck1' | 'mode1' | 'mode2' | 'custom';

interface State {
  m2: number;
  kc: number;
  preset: Preset;
  angleDeg: number;
  t: number;
}

const initial: State = { m2: 1.5, kc: 1.5, preset: 'pluck1', angleDeg: 0, t: 0 };
const fmt = (n: number) => Number(n.toFixed(3));

export default function NormalCoordLab({ id = 'fig-6-4-laba' }: { id?: string }) {
  const [state, set] = useState<State>(initial);
  const [playing, setPlaying] = useState(false);

  useEffect(
    () =>
      subscribeSteps(id, s => {
        setPlaying(false);
        set(prev => ({
          m2: typeof s.m2 === 'number' ? s.m2 : prev.m2,
          kc: typeof s.kc === 'number' ? s.kc : prev.kc,
          preset:
            s.preset === 'pluck1' || s.preset === 'mode1' || s.preset === 'mode2' || s.preset === 'custom'
              ? s.preset
              : prev.preset,
          angleDeg: typeof s.angleDeg === 'number' ? s.angleDeg : prev.angleDeg,
          t: typeof s.t === 'number' ? s.t : 0,
        }));
      }),
    [id],
  );

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      set(prev => ({ ...prev, t: (prev.t + 0.04) % 16 }));
    }, 30);
    return () => clearInterval(timer);
  }, [playing]);

  const { M, K } = coupledMatrices(1, state.m2, 4, 4, state.kc);
  const eig = solveGeneralizedEigen2(M, K);

  let eta0: Vec2;
  if (state.preset === 'mode1') {
    const v = eig.modes[0];
    const n = Math.hypot(v[0], v[1]) || 1;
    eta0 = [v[0] / n, v[1] / n];
  } else if (state.preset === 'mode2') {
    const v = eig.modes[1];
    const n = Math.hypot(v[0], v[1]) || 1;
    eta0 = [v[0] / n, v[1] / n];
  } else if (state.preset === 'custom') {
    const rad = (state.angleDeg * Math.PI) / 180;
    eta0 = [Math.cos(rad), Math.sin(rad)];
  } else {
    eta0 = [1, 0];
  }

  const now = evaluateNormalMotion2(M, K, eta0, [0, 0], state.t, eig);
  const tMax = 12;
  const samples = Array.from({ length: 161 }, (_, i) => {
    const tt = (tMax * i) / 160;
    const s = evaluateNormalMotion2(M, K, eta0, [0, 0], tt, eig);
    return { t: tt, eta: s.eta, Q: s.Q };
  });

  const maxAmp = Math.max(1.2, ...samples.flatMap(s => [...s.eta.map(Math.abs), ...s.Q.map(Math.abs)]));
  const tx = (tt: number) => 32 + (336 * tt) / tMax;
  const yTop = (v: number) => 56 - (38 * v) / maxAmp;
  const yBot = (v: number) => 154 - (38 * v) / maxAmp;
  const cursorX = tx(state.t % tMax);

  const eTot = Math.max(1e-9, now.totalEnergy);
  const barW = 140;
  const wE1 = (barW * now.modeEnergy[0]) / eTot;
  const wE2 = (barW * now.modeEnergy[1]) / eTot;

  return (
    <div style={{ padding: '0.8rem', textAlign: 'center' }}>
      <strong>קואורדינטות פיזיקליות לעומת קואורדינטות נורמליות</strong>
      <svg
        viewBox="0 0 390 236"
        style={{ width: '100%', maxHeight: 245, display: 'block' }}
        direction="ltr"
        role="img"
        aria-label="התפתחות בזמן של הקואורדינטות הפיזיקליות η₁, η₂ למעלה ושל הקואורדינטות הנורמליות Q₁, Q₂ למטה עם פסי אנרגיית אופן קבועה"
      >
        <line x1="32" y1="56" x2="368" y2="56" stroke="currentColor" opacity=".3" />
        <polyline
          fill="none"
          stroke="#0c9687"
          strokeWidth="2"
          points={samples.map(s => `${tx(s.t).toFixed(1)},${yTop(s.eta[0]).toFixed(1)}`).join(' ')}
        />
        <polyline
          fill="none"
          stroke="#dc7234"
          strokeWidth="2"
          strokeDasharray="5 3"
          points={samples.map(s => `${tx(s.t).toFixed(1)},${yTop(s.eta[1]).toFixed(1)}`).join(' ')}
        />
        <text x="34" y="16" fill="currentColor" fontSize="12">
          η₁(t), η₂(t)
        </text>

        <line x1="32" y1="154" x2="368" y2="154" stroke="currentColor" opacity=".3" />
        <polyline
          fill="none"
          stroke="#0c9687"
          strokeWidth="2.2"
          points={samples.map(s => `${tx(s.t).toFixed(1)},${yBot(s.Q[0]).toFixed(1)}`).join(' ')}
        />
        <polyline
          fill="none"
          stroke="#dc7234"
          strokeWidth="2.2"
          strokeDasharray="5 3"
          points={samples.map(s => `${tx(s.t).toFixed(1)},${yBot(s.Q[1]).toFixed(1)}`).join(' ')}
        />
        <text x="34" y="112" fill="currentColor" fontSize="12">
          Q₁(t), Q₂(t)
        </text>

        <line x1={cursorX} y1="18" x2={cursorX} y2="192" stroke="currentColor" opacity=".45" />

        <text x="32" y="218" fill="#0c9687" fontSize="12">
          E(Q₁)
        </text>
        <rect x="74" y="208" width={barW} height="12" fill="currentColor" opacity=".12" rx="3" />
        <rect x="74" y="208" width={wE1} height="12" fill="#0c9687" rx="3" />

        <text x="224" y="218" fill="#dc7234" fontSize="12">
          E(Q₂)
        </text>
        <rect x="266" y="208" width={barW * 0.72} height="12" fill="currentColor" opacity=".12" rx="3" />
        <rect x="266" y="208" width={wE2 * 0.72} height="12" fill="#dc7234" rx="3" />
      </svg>

      <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', flexWrap: 'wrap', marginBlock: 6 }}>
        {([
          ['pluck1', 'משיכת מסה 1'],
          ['mode1', 'אופן 1 בלבד'],
          ['mode2', 'אופן 2 בלבד'],
          ['custom', 'זווית חופשית'],
        ] as [Preset, string][]).map(([key, label]) => (
          <button
            key={key}
            class="btn"
            style={{ opacity: state.preset === key ? 1 : 0.65 }}
            onClick={() => set({ ...state, preset: key })}
          >
            {label}
          </button>
        ))}
      </div>

      <label style={{ display: 'block', marginBlock: 6 }}>
        מסה שנייה m₂ <bdi>{fmt(state.m2)}</bdi>
        <input
          dir="ltr"
          style={{ width: '100%', accentColor: '#0c9687' }}
          type="range"
          min="0.5"
          max="3"
          step="0.1"
          value={state.m2}
          onInput={e => set({ ...state, m2: Number(e.currentTarget.value) })}
        />
      </label>
      <label style={{ display: 'block', marginBlock: 6 }}>
        קבוע צימוד k_c <bdi>{fmt(state.kc)}</bdi>
        <input
          dir="ltr"
          style={{ width: '100%', accentColor: '#0c9687' }}
          type="range"
          min="0.2"
          max="5"
          step="0.1"
          value={state.kc}
          onInput={e => set({ ...state, kc: Number(e.currentTarget.value) })}
        />
      </label>
      {state.preset === 'custom' && (
        <label style={{ display: 'block', marginBlock: 6 }}>
          זווית התחלתית במעלות <bdi>{state.angleDeg}</bdi>
          <input
            dir="ltr"
            style={{ width: '100%', accentColor: '#0c9687' }}
            type="range"
            min="0"
            max="180"
            step="5"
            value={state.angleDeg}
            onInput={e => set({ ...state, angleDeg: Number(e.currentTarget.value) })}
          />
        </label>
      )}
      <output style={{ display: 'block', marginBlock: 6 }} aria-live="polite">
        <bdi>Q₁ = {fmt(now.Q[0])}</bdi> · <bdi>Q₂ = {fmt(now.Q[1])}</bdi>
        <br />
        אנרגיות אופנים: <bdi>E₁ = {fmt(now.modeEnergy[0])}</bdi> · <bdi>E₂ = {fmt(now.modeEnergy[1])}</bdi> ·{' '}
        סה״כ <bdi>{fmt(now.totalEnergy)}</bdi>
      </output>
      <button class="btn" onClick={() => setPlaying(p => !p)}>
        {playing ? 'עצירה' : 'הפעלה'}
      </button>{' '}
      <button
        class="btn"
        onClick={() => {
          setPlaying(false);
          set(initial);
        }}
      >
        איפוס
      </button>
    </div>
  );
}
