import {useState,useEffect} from 'preact/hooks'
import {subscribeSteps} from '~/ui/steps'
import {junction} from '~/physics/junction'

const fmt=(v:number)=>+v.toFixed(3)
export default function Junction({id}:{id:string}){
 const [z,setZ]=useState(1)
 const [g,setG]=useState(0)
 useEffect(()=>subscribeSteps(id,s=>{setZ(Number(s.z));setG(Number(s.g))}),[id])
 const {incoming,outgoing,action,height,slope,optimal}=junction(z,g)
 const sample=(f:(u:number)=>number[])=>Array.from({length:121},(_,i)=>f(i/120).join(',')).join(' ')
 const y=(q:number)=>148-30*q
 const x=(a:number)=>26+82*a
 const s=(a:number)=>270-9*(a-optimal)**2
 const color='var(--accent)',mark='#d57434'
 return <div style={{padding:'1rem'}}>
  <svg role="img" aria-label="שני קטעי תנועה והפעולה כתלות בגובה החיבור" direction="ltr" viewBox="0 0 380 300" fill="currentColor" fontSize="15" style={{width:'100%'}}>
   <path d="M26 12V148H355M26 176V280H355M190 15V148" fill="none" stroke="currentColor" strokeOpacity=".45"/>
   <text x="5" y="20">q</text><text x="360" y="151">t</text>
   <text x="5" y="190">S</text><text x="360" y="283">z</text>
   <text x="186" y="165">1</text><text x="350" y="165">2</text>
   <polyline points={sample(u=>[26+328*u,y(height(2*u))])} fill="none" stroke={color} strokeWidth="3"/>
   <path d={'M149 '+y(z-incoming/4)+' L190 '+y(z)+' L231 '+y(z+outgoing/4)} fill="none" stroke={mark} strokeWidth="3"/>
   <circle cx="190" cy={y(z)} r="5" fill={mark}/>
   <polyline points={sample(u=>[x(4*u),s(4*u)])} fill="none" stroke={color} strokeWidth="3"/>
   <path d={'M'+x(optimal)+' 270v10'} stroke="currentColor" />
   <circle cx={x(z)} cy={s(z)} r="5" fill={mark}/>
  </svg>
  <label>גובה בנקודת החיבור <bdi>{z}</bdi>
    <input type="range" dir="ltr" style={{width:'100%'}} min="0" max="4" step="0.05" value={z} onInput={e=>setZ(+e.currentTarget.value)}/>
  </label>
  <label>תאוצת הכובד <bdi>{g}</bdi>
    <input type="range" dir="ltr" style={{width:'100%'}} min="0" max="4" step="0.1" value={g} onInput={e=>setG(+e.currentTarget.value)}/>
  </label>
  <div>תנע לפני החיבור <output dir="ltr">{fmt(incoming)}</output></div>
  <div>תנע אחרי החיבור <output dir="ltr">{fmt(outgoing)}</output></div>
  <div>פעולה <output dir="ltr">{fmt(action)}</output></div>
  <div>שיפוע הפעולה <output dir="ltr">{fmt(slope)}</output></div>
  <button class="btn" onClick={()=>setZ(optimal)}>התאמת התנעים</button>
 </div>
}