import { useEffect, useState } from 'preact/hooks';
import { subscribeSteps } from '~/ui/steps';
import { freeSymTop, project3D } from '../physics/rigid3d';
import type { Vec3 } from '../physics/vec';

interface State {
  ratio: number; // I3 / I1
  betaDeg: number; // angle between e3 and omega
  t: number;
}

const initial: State = { ratio: 1.8, betaDeg: 30, t: 0 };
const fmt = (n: number) => Number(n.toFixed(2));

export default function FreeTopLab({ id = 'fig-7-6-laba' }: { id?: string }) {
  const [state, set] = useState<State>(initial);
  const [playing, setPlaying] = useState(false);

  useEffect(
    () =>
      subscribeSteps(id, s => {
        setPlaying(false);
        set(prev => ({
          ratio: typeof s.ratio === 'number' ? s.ratio : prev.ratio,
          betaDeg: typeof s.betaDeg === 'number' ? s.betaDeg : prev.betaDeg,
          t: typeof s.t === 'number' ? s.t : 0,
        }));
      }),
    [id],
  );

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      set(prev => ({ ...prev, t: (prev.t + 0.03) % 20 }));
    }, 30);
    return () => clearInterval(timer);
  }, [playing]);

  const I1 = 1.0;
  const I3 = state.ratio;
  const beta = (state.betaDeg * Math.PI) / 180;
  const w3 = 2.0 * Math.cos(beta);
  const wPerp = 2.0 * Math.sin(beta);
  const top = freeSymTop(I1, I3, w3, wPerp, state.t);

  const cx = 195;
  const cy = 135;
  const sc = 96;
  const p = (v: Vec3) => project3D(v, cx, cy, sc, -0.5, 0.35);
  const o = p([0, 0, 0]);
  const pL = p([0, 0, 1.18]);
  const pE3 = p(top.e3Lab);
  const pW = p(top.wDirLab);

  // Space cone (e3 path around L) and omega path around L
  const ring = (ang: number) =>
    Array.from({ length: 65 }, (_, i) => {
      const ph = (2 * Math.PI * i) / 64;
      return p([Math.sin(ang) * Math.cos(ph), Math.sin(ang) * Math.sin(ph), Math.cos(ang)])
        .map(v => v.toFixed(1))
        .join(',');
    }).join(' ');

  const thetaLw = top.alpha - top.beta;
  const kind =
    Math.abs(state.ratio - 1) < 0.04
      ? 'סביבון כדורי (I₃ = I₁)'
      : state.ratio > 1
        ? 'סביבון פחוס / דיסקה (I₃ > I₁)'
        : 'סביבון מאורך / סיגר (I₃ < I₁)';

  return (
    <div style={{ padding: '0.8rem', textAlign: 'center' }}>
      <strong>סביבון סימטרי חופשי: חרוט המרחב וחרוט הגוף</strong>
      <svg
        viewBox="0 0 390 218"
        style={{ width: '100%', maxHeight: 225, display: 'block' }}
        direction="ltr"
        role="img"
        aria-label="וקטור התנע הזוויתי הקבוע L, ציר הסימטריה e3 הנע על חרוט המרחב, ווקטור המהירות הזוויתית ω"
      >
        <polygon points={ring(top.alpha)} fill="#0c968714" stroke="#0c9687" strokeDasharray="4 4" />
        <polygon points={ring(thetaLw)} fill="none" stroke="#dc7234" strokeDasharray="3 3" opacity=".75" />

        <line x1={o[0]} y1={o[1]} x2={pL[0]} y2={pL[1]} stroke="#2d6a9f" strokeWidth="2.8" />
        <circle cx={pL[0]} cy={pL[1]} r="4" fill="#2d6a9f" />
        <text x={pL[0] + 6} y={pL[1] + 2} fill="#2d6a9f" fontSize="13">L</text>

        <line x1={o[0]} y1={o[1]} x2={pE3[0]} y2={pE3[1]} stroke="#0c9687" strokeWidth="2.8" />
        <circle cx={pE3[0]} cy={pE3[1]} r="4.5" fill="#0c9687" />
        <text x={pE3[0] + 6} y={pE3[1] - 4} fill="#0c9687" fontSize="13">e₃</text>

        <line x1={o[0]} y1={o[1]} x2={pW[0]} y2={pW[1]} stroke="#dc7234" strokeWidth="2.8" />
        <circle cx={pW[0]} cy={pW[1]} r="4.5" fill="#dc7234" />
        <text x={pW[0] + 6} y={pW[1] + 12} fill="#dc7234" fontSize="13">ω</text>
      </svg>

      <label style={{ display: 'block', marginBlock: 6 }}>
        יחס מומנטים <bdi>I₃/I₁ = {fmt(state.ratio)}</bdi>
        <input
          dir="ltr"
          style={{ width: '100%', accentColor: '#0c9687' }}
          type="range"
          min="0.25"
          max="2.0"
          step="0.05"
          value={state.ratio}
          onInput={e => set({ ...state, ratio: Number(e.currentTarget.value) })}
        />
      </label>
      <label style={{ display: 'block', marginBlock: 6 }}>
        זווית β בין ω ל־e₃ (מעלות) <bdi>{state.betaDeg}°</bdi>
        <input
          dir="ltr"
          style={{ width: '100%', accentColor: '#0c9687' }}
          type="range"
          min="5"
          max="60"
          step="5"
          value={state.betaDeg}
          onInput={e => set({ ...state, betaDeg: Number(e.currentTarget.value) })}
        />
      </label>

      <output style={{ display: 'block', marginBlock: 6 }} aria-live="polite">
        {kind} · <bdi>α = {fmt((top.alpha * 180) / Math.PI)}°</bdi> מול{' '}
        <bdi>β = {state.betaDeg}°</bdi>
        <br />
        קצב גוף <bdi>Ω_b = {fmt(top.omegaBody)}</bdi> · קצב מרחב <bdi>Ω_s = {fmt(top.omegaSpace)}</bdi>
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
