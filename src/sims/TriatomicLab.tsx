import { useEffect, useState } from 'preact/hooks';
import { subscribeSteps } from '~/ui/steps';
import { triatomicState, type TriatomicMode } from '../physics/smallosc2d';

interface State {
  massRatio: number;
  mode: TriatomicMode;
  t: number;
}

const initial: State = { massRatio: 2, mode: 'antisymmetric', t: 0 };
const fmt = (n: number) => Number(n.toFixed(3));

function springPath(x1: number, x2: number, y: number, coils = 7): string {
  const pts: string[] = [`M${x1.toFixed(1)},${y}`];
  const dx = x2 - x1;
  for (let i = 1; i < coils * 2; i++) {
    const px = x1 + (dx * i) / (coils * 2);
    const py = y + (i % 2 === 1 ? -8 : 8);
    pts.push(`L${px.toFixed(1)},${py}`);
  }
  pts.push(`L${x2.toFixed(1)},${y}`);
  return pts.join(' ');
}

export default function TriatomicLab({ id = 'fig-6-5-labb' }: { id?: string }) {
  const [state, set] = useState<State>(initial);
  const [playing, setPlaying] = useState(false);

  useEffect(
    () =>
      subscribeSteps(id, s => {
        setPlaying(false);
        set(prev => ({
          massRatio: typeof s.massRatio === 'number' ? s.massRatio : prev.massRatio,
          mode:
            s.mode === 'translation' ||
            s.mode === 'symmetric' ||
            s.mode === 'antisymmetric' ||
            s.mode === 'mixed'
              ? s.mode
              : prev.mode,
          t: typeof s.t === 'number' ? s.t : 0,
        }));
      }),
    [id],
  );

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      set(prev => ({ ...prev, t: (prev.t + 0.04) % 24 }));
    }, 30);
    return () => clearInterval(timer);
  }, [playing]);

  const st = triatomicState(state.massRatio, state.mode, state.t, 1, 1, 0.32);
  const scale = 92;
  const base = [95, 195, 295];
  const pos = [base[0] + scale * st.x[0], base[1] + scale * st.x[1], base[2] + scale * st.x[2]];
  const cmX = 195 + scale * st.xCm;
  const rMid = Math.min(20, 10 + 4 * Math.sqrt(state.massRatio));

  const tMax = 12;
  const trace = Array.from({ length: 121 }, (_, i) => {
    const tt = (tMax * i) / 120;
    return { t: tt, x: triatomicState(state.massRatio, state.mode, tt, 1, 1, 0.32).x };
  });
  const tx = (tt: number) => 28 + (334 * tt) / tMax;
  const ty = (val: number) => 156 - 78 * val;

  return (
    <div style={{ padding: '0.8rem', textAlign: 'center' }}>
      <strong>מולקולה תלת־אטומית קווית חופשית (m − M − m)</strong>
      <svg
        viewBox="0 0 390 212"
        style={{ width: '100%', maxHeight: 225, display: 'block' }}
        direction="ltr"
        role="img"
        aria-label="שלוש מסות מחוברות בשני קפיצים ללא קירות, עם מרכז המסה והתפתחות ההעתקים בזמן"
      >
        {base.map((bx, i) => (
          <line key={i} x1={bx} y1="22" x2={bx} y2="86" stroke="currentColor" strokeDasharray="3 3" opacity=".25" />
        ))}
        <path d={springPath(pos[0] + 12, pos[1] - rMid, 54)} fill="none" stroke="currentColor" strokeWidth="2" />
        <path d={springPath(pos[1] + rMid, pos[2] - 12, 54)} fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx={pos[0]} cy="54" r="12" fill="#0c9687" />
        <circle cx={pos[1]} cy="54" r={rMid} fill="#dc7234" />
        <circle cx={pos[2]} cy="54" r="12" fill="#0c9687" />
        <text x={pos[0]} y="58" fill="white" fontSize="11" textAnchor="middle">
          m
        </text>
        <text x={pos[1]} y="58" fill="white" fontSize="11" textAnchor="middle">
          M
        </text>
        <text x={pos[2]} y="58" fill="white" fontSize="11" textAnchor="middle">
          m
        </text>
        <line x1={cmX} y1="82" x2={cmX} y2="96" stroke="#2d6a9f" strokeWidth="2.5" />
        <text x={cmX} y="108" fill="#2d6a9f" fontSize="11" textAnchor="middle">
          CM
        </text>

        <line x1="28" y1="156" x2="362" y2="156" stroke="currentColor" opacity=".3" />
        <polyline
          fill="none"
          stroke="#0c9687"
          strokeWidth="2"
          points={trace.map(p => `${tx(p.t).toFixed(1)},${ty(p.x[0]).toFixed(1)}`).join(' ')}
        />
        <polyline
          fill="none"
          stroke="#dc7234"
          strokeWidth="2.2"
          points={trace.map(p => `${tx(p.t).toFixed(1)},${ty(p.x[1]).toFixed(1)}`).join(' ')}
        />
        <polyline
          fill="none"
          stroke="#2d6a9f"
          strokeWidth="1.8"
          strokeDasharray="5 3"
          points={trace.map(p => `${tx(p.t).toFixed(1)},${ty(p.x[2]).toFixed(1)}`).join(' ')}
        />
        <line x1={tx(state.t % tMax)} y1="118" x2={tx(state.t % tMax)} y2="196" stroke="currentColor" opacity=".45" />
      </svg>

      <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', flexWrap: 'wrap', marginBlock: 6 }}>
        {([
          ['translation', 'תרגום (ω=0)'],
          ['symmetric', 'סימטרי'],
          ['antisymmetric', 'אנטי־סימטרי'],
          ['mixed', 'משיכת קצה'],
        ] as [TriatomicMode, string][]).map(([key, label]) => (
          <button
            key={key}
            class="btn"
            style={{ opacity: state.mode === key ? 1 : 0.65 }}
            onClick={() => set({ ...state, mode: key })}
          >
            {label}
          </button>
        ))}
      </div>

      <label style={{ display: 'block', marginBlock: 6 }}>
        יחס מסות <bdi>M/m = {fmt(state.massRatio)}</bdi>
        <input
          dir="ltr"
          style={{ width: '100%', accentColor: '#0c9687' }}
          type="range"
          min="0.4"
          max="6"
          step="0.1"
          value={state.massRatio}
          onInput={e => set({ ...state, massRatio: Number(e.currentTarget.value) })}
        />
      </label>

      <output style={{ display: 'block', marginBlock: 6 }} aria-live="polite">
        <bdi>ω₀ = 0</bdi> · <bdi>ω_s = {fmt(st.frequencies[1])}</bdi> ·{' '}
        <bdi>ω_a = {fmt(st.frequencies[2])}</bdi> · יחס{' '}
        <bdi>ω_a/ω_s = {fmt(st.frequencies[2] / st.frequencies[1])}</bdi>
        <br />
        מרכז מסה <bdi>x_CM = {fmt(st.xCm)}</bdi> · התארכות קשרים{' '}
        <bdi>({fmt(st.bonds[0])}, {fmt(st.bonds[1])})</bdi>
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
