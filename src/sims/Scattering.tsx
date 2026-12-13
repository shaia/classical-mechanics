import {useState,useEffect} from 'preact/hooks'
import {subscribeSteps} from '~/ui/steps'
import {detector} from '../physics/detector'
const initial={angle:60,width:30,energy:1}
export default function Scattering({id}:{id:string}){
 const [state,set]=useState(initial)
 useEffect(()=>subscribeSteps(id,s=>set({angle:Number(s.angle),width:Number(s.width),energy:Number(s.energy)})),[id])
 const {angle,width,energy}=state
 const {low,high,inner,outer,area,solid,mean}=detector(angle,width,energy)
 const scale=74/Math.max(4,outer)
 const end=(q:number)=>[282+79*Math.cos(q),106-79*Math.sin(q)].join(' ')
 const fmt=(n:number)=>Number(n.toPrecision(4))
 function slider(key:keyof typeof state,label:string,min:number,max:number,step:number){
  return <label style={{display:'block'}}>{label} <bdi>{state[key]}</bdi>
   <input style={{width:'100%'}} dir="ltr" type="range" min={min} max={max} step={step} value={state[key]}
    onInput={e=>set({...state,[key]:Number(e.currentTarget.value)})}/>
  </label>
 }
 return <div style={{padding:'1rem',textAlign:'center'}}>
  <svg viewBox="0 0 380 193" role="img" aria-label="טבעת של פרמטרי פגיעה וחתך דרך תחום הזוויות של הגלאי" style={{width:'100%'}}>
   <circle cx="90" cy="90" r="74" fill="none" stroke="currentColor" opacity=".3"/>
   <circle cx="90" cy="90" r={scale*(outer+inner)/2} strokeWidth={scale*(outer-inner)} stroke="#0c9687" fill="none"/>
   <path d="M14 90H166M90 14V166M190 106H370l-8 -4m8 4l-8 4" stroke="currentColor" fill="none"/>
   <path d="M203 106A79 79 0 0 1 361 106" fill="none" stroke="currentColor" opacity=".4"/>
   <path d={'M282 106L'+end(low)+'A79 79 0 0 0 '+end(high)+'Z'} fill="#dc72344d" stroke="#dc7234" strokeWidth="2"/>
   <g fill="currentColor" textAnchor="middle" fontSize="14">
    <text x="90" y="185">מישור הכניסה</text><text x="282" y="145">זוויות הגלאי</text>
    <text x="282" y="168" direction="ltr">{angle}° – {angle+width}°</text>
   </g>
  </svg>
  {slider('angle','סף במעלות',20,135,5)}
  {slider('width','רוחב במעלות',1,45,1)}
  {slider('energy','אנרגיה',.5,4,.25)}
  <output style={{display:'block'}} aria-live="polite">
   תחום ההיסטים <bdi>{fmt(inner)} – {fmt(outer)}</bdi><br/>
   שטח הטבעת {fmt(area)} · זווית מרחבית {fmt(solid)}<br/>
   חתך ממוצע ליחידת זווית מרחבית {fmt(mean)}
  </output>
  <button onClick={()=>set(initial)}>איפוס</button>
 </div>
}
