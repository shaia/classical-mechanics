import {useState} from 'preact/hooks';

export default function Curve({values}:{values:number[]}) {
  const [i,setIndex]=useState(20);
  const low=Math.min(0,...values), high=Math.max(0,...values);
  const x=(n:number)=>52+n*3.5;
  const y=(v:number)=>190-165*(v-low)/(high-low);
  const format=(n:number)=>Number(n.toPrecision(4));
  return <div style={{padding:'1rem'}}>
    <strong>איך התוצאה משתנה עם הפרמטר?</strong>
    <svg viewBox="0 0 400 225" role="img" aria-label="גרף התוצאה כתלות בפרמטר בדוגמה" direction="ltr" style={{width:'100%'}}>
      {[low,(low+high)/2,high].map(v=><g key={v}>
        <path d={'M52 '+y(v)+' H367'} stroke="currentColor" opacity=".2"/>
        <text x="47" y={y(v)+4} text-anchor="end" font-size="12" fill="currentColor">{format(v)}</text>
      </g>)}
      <path d={'M52 25 V190 M52 '+y(0)+' H367'} stroke="currentColor" fill="none"/>
      {[1,3,5,7,9,10].map(n=><text x={x((n-1)*10)} y="211" fill="currentColor" text-anchor="middle">{n}</text>)}
      <polyline points={values.map((v,n)=>x(n)+','+y(v)).join(' ')} fill="none" stroke="#137871" stroke-width="3"/>
      <path d={'M'+x(i)+' 190 V'+y(values[i])} stroke="#bc542d" stroke-dasharray="4 3"/>
      <circle cx={x(i)} cy={y(values[i])} r="6" fill="#bc542d"/>
    </svg>
    <label>פרמטר <bdi>x = {1+i/10}</bdi>
      <input style={{width:'100%',accentColor:'#137871'}} type="range" dir="ltr" min="0" max="90" value={i} onInput={e=>setIndex(+e.currentTarget.value)}/>
    </label>
    <p>תוצאה מחושבת <output dir="ltr">{format(values[i])}</output></p>
    <button class="btn" onClick={()=>setIndex(20)}>איפוס</button>
  </div>
}
