import { useEffect, useState } from 'preact/hooks';
import { subscribeSteps } from '~/ui/steps';
import {
  angleBetween3,
  axisAngleFromMatrix,
  det3,
  matMul3,
  matVec3,
  project3D,
  rotX,
  rotZ,
} from '../physics/rigid3d';
import type { Mat3 } from '../physics/rigidbody';
import type { Vec3 } from '../physics/vec';

interface State {
  alphaDeg: number;
  betaDeg: number;
}

const initial: State = { alphaDeg: 90, betaDeg: 90 };
const fmt = (n: number) => Number(n.toFixed(2));

const BOX_CORNERS: Vec3[] = [
  [-0.75, -0.45, -0.18],
  [0.75, -0.45, -0.18],
  [0.75, 0.45, -0.18],
  [-0.75, 0.45, -0.18],
  [-0.75, -0.45, 0.18],
  [0.75, -0.45, 0.18],
  [0.75, 0.45, 0.18],
  [-0.75, 0.45, 0.18],
];

const EDGES: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 0],
  [4, 5], [5, 6], [6, 7], [7, 4],
  [0, 4], [1, 5], [2, 6], [3, 7],
];

function drawBox(R: Mat3, cx: number, cy: number, color: string) {
  const pts = BOX_CORNERS.map(c => project3D(matVec3(R, c), cx, cy, 56));
  const o = project3D([0, 0, 0], cx, cy, 56);
  const ex = project3D(matVec3(R, [1.05, 0, 0]), cx, cy, 56);
  const ez = project3D(matVec3(R, [0, 0, 0.95]), cx, cy, 56);
  const topFace = [4, 5, 6, 7].map(i => pts[i].map(v => v.toFixed(1)).join(',')).join(' ');
  return (
    <g>
      <polygon points={topFace} fill={color} opacity=".18" />
      {EDGES.map(([a, b], i) => (
        <line
          key={i}
          x1={pts[a][0]}
          y1={pts[a][1]}
          x2={pts[b][0]}
          y2={pts[b][1]}
          stroke={color}
          strokeWidth={i >= 4 && i < 8 ? 2.2 : 1.5}
          opacity={i < 4 ? 0.55 : 0.95}
        />
      ))}
      <line x1={o[0]} y1={o[1]} x2={ex[0]} y2={ex[1]} stroke="#0c9687" strokeWidth="2.5" />
      <circle cx={ex[0]} cy={ex[1]} r="3.5" fill="#0c9687" />
      <line x1={o[0]} y1={o[1]} x2={ez[0]} y2={ez[1]} stroke="#dc7234" strokeWidth="2.5" />
      <circle cx={ez[0]} cy={ez[1]} r="3.5" fill="#dc7234" />
    </g>
  );
}

export default function RotationLab({ id = 'fig-7-1-laba' }: { id?: string }) {
  const [state, set] = useState<State>(initial);

  useEffect(
    () =>
      subscribeSteps(id, s =>
        set(prev => ({
          alphaDeg: typeof s.alphaDeg === 'number' ? s.alphaDeg : prev.alphaDeg,
          betaDeg: typeof s.betaDeg === 'number' ? s.betaDeg : prev.betaDeg,
        })),
      ),
    [id],
  );

  const a = (state.alphaDeg * Math.PI) / 180;
  const b = (state.betaDeg * Math.PI) / 180;
  const RxRz = matMul3(rotX(a), rotZ(b));
  const RzRx = matMul3(rotZ(b), rotX(a));

  const aa1 = axisAngleFromMatrix(RxRz);
  const aa2 = axisAngleFromMatrix(RzRx);
  const diffDeg =
    (angleBetween3(matVec3(RxRz, [1, 0, 0]), matVec3(RzRx, [1, 0, 0])) * 180) / Math.PI;

  return (
    <div style={{ padding: '0.8rem', textAlign: 'center' }}>
      <strong>אי־חילופיות של סיבובים סופיים בתלת־ממד (SO(3))</strong>
      <svg
        viewBox="0 0 390 198"
        style={{ width: '100%', maxHeight: 215, display: 'block' }}
        direction="ltr"
        role="img"
        aria-label="השוואת תוצאת הסיבוב Rx(α)Rz(β) משמאל לעומת Rz(β)Rx(α) מימין על ספר קשיח בתלת ממד"
      >
        <line x1="195" y1="12" x2="195" y2="186" stroke="currentColor" opacity=".2" />
        {drawBox(RxRz, 98, 102, '#0c9687')}
        {drawBox(RzRx, 292, 102, '#dc7234')}
        <text x="98" y="20" fill="#0c9687" fontSize="13" textAnchor="middle">
          Rₓ(α)·R_z(β)
        </text>
        <text x="292" y="20" fill="#dc7234" fontSize="13" textAnchor="middle">
          R_z(β)·Rₓ(α)
        </text>
        <text x="98" y="186" fill="currentColor" fontSize="11" textAnchor="middle">
          Φ = {fmt((aa1.angle * 180) / Math.PI)}°
        </text>
        <text x="292" y="186" fill="currentColor" fontSize="11" textAnchor="middle">
          Φ = {fmt((aa2.angle * 180) / Math.PI)}°
        </text>
      </svg>

      <label style={{ display: 'block', marginBlock: 6 }}>
        זווית סביב ציר x (α במעלות) <bdi>{state.alphaDeg}°</bdi>
        <input
          dir="ltr"
          style={{ width: '100%', accentColor: '#0c9687' }}
          type="range"
          min="0"
          max="180"
          step="5"
          value={state.alphaDeg}
          onInput={e => set({ ...state, alphaDeg: Number(e.currentTarget.value) })}
        />
      </label>
      <label style={{ display: 'block', marginBlock: 6 }}>
        זווית סביב ציר z (β במעלות) <bdi>{state.betaDeg}°</bdi>
        <input
          dir="ltr"
          style={{ width: '100%', accentColor: '#0c9687' }}
          type="range"
          min="0"
          max="180"
          step="5"
          value={state.betaDeg}
          onInput={e => set({ ...state, betaDeg: Number(e.currentTarget.value) })}
        />
      </label>

      <output style={{ display: 'block', marginBlock: 6 }} aria-live="polite">
        זווית הפער בין כיווני הציר הירוק <bdi>Δ = {fmt(diffDeg)}°</bdi> ·{' '}
        <bdi>det(R) = {fmt(det3(RxRz))}</bdi>
        <br />
        ציר אוילר של <bdi>RₓR_z</bdi>:{' '}
        <bdi>
          ({fmt(aa1.axis[0])}, {fmt(aa1.axis[1])}, {fmt(aa1.axis[2])})
        </bdi>
      </output>
      <button class="btn" onClick={() => set(initial)}>
        איפוס
      </button>
    </div>
  );
}
