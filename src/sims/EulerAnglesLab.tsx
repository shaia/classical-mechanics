import { useEffect, useState } from 'preact/hooks';
import { subscribeSteps } from '~/ui/steps';
import { eulerMatrixZXZ, eulerOmegaBody, matVec3, project3D, rotZ } from '../physics/rigid3d';
import type { Vec3 } from '../physics/vec';

interface State {
  phiDeg: number;
  thetaDeg: number;
  psiDeg: number;
  phiDot: number;
  psiDot: number;
}

const initial: State = { phiDeg: 35, thetaDeg: 50, psiDeg: 40, phiDot: 2.0, psiDot: 3.0 };
const fmt = (n: number) => Number(n.toFixed(2));

export default function EulerAnglesLab({ id = 'fig-7-3-laba' }: { id?: string }) {
  const [state, set] = useState<State>(initial);

  useEffect(
    () =>
      subscribeSteps(id, s =>
        set(prev => ({
          phiDeg: typeof s.phiDeg === 'number' ? s.phiDeg : prev.phiDeg,
          thetaDeg: typeof s.thetaDeg === 'number' ? s.thetaDeg : prev.thetaDeg,
          psiDeg: typeof s.psiDeg === 'number' ? s.psiDeg : prev.psiDeg,
          phiDot: typeof s.phiDot === 'number' ? s.phiDot : prev.phiDot,
          psiDot: typeof s.psiDot === 'number' ? s.psiDot : prev.psiDot,
        })),
      ),
    [id],
  );

  const phi = (state.phiDeg * Math.PI) / 180;
  const theta = (state.thetaDeg * Math.PI) / 180;
  const psi = (state.psiDeg * Math.PI) / 180;

  const R = eulerMatrixZXZ(phi, theta, psi);
  const nodeAxis = matVec3(rotZ(phi), [1.15, 0, 0]);
  const e1 = matVec3(R, [1.05, 0, 0]);
  const e2 = matVec3(R, [0, 1.05, 0]);
  const e3 = matVec3(R, [0, 0, 1.15]);
  const wBody = eulerOmegaBody(theta, psi, state.phiDot, 0, state.psiDot);

  const cx = 195;
  const cy = 114;
  const sc = 80;
  const p = (v: Vec3) => project3D(v, cx, cy, sc);
  const o = p([0, 0, 0]);

  const drawAxis = (v: Vec3, color: string, label: string, dashed = false) => {
    const pt = p(v);
    return (
      <g>
        <line
          x1={o[0]}
          y1={o[1]}
          x2={pt[0]}
          y2={pt[1]}
          stroke={color}
          strokeWidth={dashed ? 1.6 : 2.6}
          strokeDasharray={dashed ? '4 4' : undefined}
        />
        <circle cx={pt[0]} cy={pt[1]} r={dashed ? 2.5 : 4} fill={color} />
        <text x={pt[0] + 6} y={pt[1] - 4} fill={color} fontSize="12">
          {label}
        </text>
      </g>
    );
  };

  // Equatorial disk of body (e1-e2 plane)
  const disk = Array.from({ length: 49 }, (_, i) => {
    const a = (2 * Math.PI * i) / 48;
    const v = matVec3(R, [0.75 * Math.cos(a), 0.75 * Math.sin(a), 0]);
    return p(v).map(x => x.toFixed(1)).join(',');
  }).join(' ');

  const gimbalLock = state.thetaDeg <= 5 || state.thetaDeg >= 175;

  function slider(key: keyof State, label: string, min: number, max: number, step: number) {
    return (
      <label style={{ display: 'block', marginBlock: 5 }}>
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

  return (
    <div style={{ padding: '0.8rem', textAlign: 'center' }}>
      <strong>זוויות אוילר (ZXZ): נקיפה φ, נטייה θ, סחרור ψ</strong>
      <svg
        viewBox="0 0 390 215"
        style={{ width: '100%', maxHeight: 220, display: 'block' }}
        direction="ltr"
        role="img"
        aria-label="צירי המעבדה, קו הקשרים N וצירי הגוף e1, e2, e3 עבור זוויות אוילר ZXZ"
      >
        {drawAxis([1.15, 0, 0], '#888', 'x', true)}
        {drawAxis([0, 1.15, 0], '#888', 'y', true)}
        {drawAxis([0, 0, 1.2], '#888', 'z', true)}
        <polygon points={disk} fill="#0c96871a" stroke="#0c9687" strokeWidth="1.4" />
        {drawAxis(nodeAxis, '#8e44ad', 'N', true)}
        {drawAxis(e1, '#0c9687', 'e₁')}
        {drawAxis(e2, '#2d6a9f', 'e₂')}
        {drawAxis(e3, '#dc7234', 'e₃')}
      </svg>

      {slider('phiDeg', 'נקיפה φ (מעלות)', 0, 180, 5)}
      {slider('thetaDeg', 'נטייה θ (מעלות)', 0, 180, 5)}
      {slider('psiDeg', 'סחרור ψ (מעלות)', 0, 180, 5)}
      {slider('phiDot', 'קצב נקיפה φ̇', -3, 3, 0.2)}

      <output style={{ display: 'block', marginBlock: 6 }} aria-live="polite">
        במערכת הגוף (עבור <bdi>ψ̇ = {state.psiDot}</bdi>):{' '}
        <bdi>
          ω = ({fmt(wBody[0])}, {fmt(wBody[1])}, {fmt(wBody[2])})
        </bdi>
        {gimbalLock ? (
          <>
            <br />
            <strong>נעילת גימבל (θ≈0 או 180°):</strong> φ ו־ψ מתלכדים סביב אותו ציר!
          </>
        ) : null}
      </output>
      <button class="btn" onClick={() => set(initial)}>
        איפוס
      </button>
    </div>
  );
}
