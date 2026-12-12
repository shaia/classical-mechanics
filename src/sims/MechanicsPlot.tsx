import {useState} from 'preact/hooks'
import MechanicsScene from './MechanicsScene'
import {mechanics,type ModelId} from '../physics/mechanics'

const fmt=(n:number)=>Number(n.toFixed(4))
export default function MechanicsPlot({model}:{model:ModelId}){
 const {axis,parameter,labels,evaluate}=mechanics[model]
 const [x,setX]=useState(axis[4]),[b,setB]=useState(parameter[4])
 const [,left,right]=axis
 const samples=Array.from({length:401},(_,i)=>evaluate(left+(right-left)*i/400,b))
 const low=Math.min(0,...samples.flat()),high=Math.max(0,...samples.flat())
 const margin=Math.max(.001,(high-low)*.08)
 const y=(n:number)=>210-185*(n-low+margin)/(high-low+2*margin)
 const point=52+330*(x-left)/(right-left)
 const values=evaluate(x,b)
 const colors=['#0c9687','#dc7234']
 return <div style={{padding:'1rem'}}>
  <MechanicsScene model={model} x={x} b={b}/>
  <svg viewBox="-18 0 422 242" style={{width:'100%',maxHeight:240,display:'block'}} direction="ltr" role="img" aria-label={labels.join(' לעומת ')+' לפי '+axis[0]} fill="currentColor" fontSize="14">
   {[high,low,0].filter((n,i,a)=>i===a.indexOf(n)).map(n=><g>
    <path d={'M52 '+y(n)+'h330'} stroke="currentColor" opacity=".28"/>
    <text x="48" textAnchor="end" y={y(n)+4}>{Number(n.toPrecision(3))}</text>
   </g>)}
   <path d={'M'+point+' 20V215'} stroke="currentColor" opacity=".55"/>
   <text x="52" y="233">{left}</text><text x="382" y="233" textAnchor="end">{right}</text>
   {values.map((v,j)=><g stroke={colors[j]} fill="none">
    <polyline strokeWidth="3" strokeDasharray={j?'6 4':undefined} points={samples.map((p,i)=>(52+330*i/400)+','+y(p[j])).join(' ')}/>
    <circle cx={point} cy={y(v)} r={j?4:7} strokeWidth="3"/>
   </g>)}
  </svg>
  {values.map((v,i)=><div><span style={{display:'inline-block',width:'1.6em',marginInlineEnd:'6px',verticalAlign:'middle',borderTop:'3px '+(i?'dashed ':'solid ')+colors[i]}}/>{labels[i]} <output dir="ltr">{fmt(v)}</output></div>)}
  {[axis,parameter].map(([name,min,max,step],i)=><label style={{display:'block',marginBlock:12}}>{name} <bdi>{fmt(i?b:x)}</bdi>
   <input dir="ltr" style={{width:'100%',accentColor:colors[0]}} type="range" min={min} max={max} step={step} value={i?b:x} onInput={e=>(i?setB:setX)(+e.currentTarget.value)}/>
  </label>)}
  <button class="btn" onClick={()=>{setX(axis[4]);setB(parameter[4])}}>איפוס</button>
 </div>
}
