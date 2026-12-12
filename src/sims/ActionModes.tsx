import {useEffect,useState} from 'preact/hooks'
import {subscribeSteps} from '~/ui/steps'
import {modeAction} from '~/physics/foundations'

export default function ActionModes({id}:{id:string}){
 const [ratio,setRatio]=useState(1.5)
 const [n,setMode]=useState(1)
 const [amplitude,setAmplitude]=useState(0.6)
 useEffect(()=>subscribeSteps(id,state=>{
   setMode(Number(state.n))
   setRatio(Number(state.ratio))
   setAmplitude(0.6)
 }),[id])
 const {kinetic,potential,difference}=modeAction(ratio,n,amplitude)
 const path=Array.from({length:241},(_,i)=>[30+i*1.5,110-85*amplitude*Math.sin(n*Math.PI*i/240)].join(',')).join(' ')
 const scale=300/Math.max(1,kinetic,potential)
 const slider={width:'100%',accentColor:'var(--accent)',display:'block',direction:'ltr'} as const
 return <div style={{padding:'1rem'}}>
  <svg viewBox="0 0 420 306" role="img" aria-label="המסלול הנבחר והשוואה בין האינטגרלים של האנרגיה הקינטית והפוטנציאלית" fill="currentColor" direction="ltr" fontSize="16">
   <path d="M30 15V205 M30 110H390" stroke="currentColor" fill="none"/>
   <text x="9" y="26">q</text><text x="386" y="131">T</text>
   <polyline points={path} strokeWidth="3" stroke="var(--velocity)" fill="none"/>
   <text x="20" y="244">∫K dt</text><rect x="75" y="227" width={scale*kinetic} height="21" fill="var(--velocity)"/>
   <text x="20" y="280">∫V dt</text><rect x="75" y="263" width={scale*potential} height="21" fill="var(--accel)"/>
  </svg>
  <label>משך ביחידות של חצי מחזור <bdi>{ratio}</bdi>
   <input style={slider} type="range" min=".5" max="3" step=".05" value={ratio} onInput={e=>setRatio(+e.currentTarget.value)}/></label>
  <label>מספר חצאי הגלים <bdi>{n}</bdi>
   <input style={slider} type="range" min="1" max="5" value={n} onInput={e=>setMode(+e.currentTarget.value)}/></label>
  <label>משרעת <bdi>{amplitude}</bdi>
   <input style={slider} type="range" min="-1" max="1" step=".05" value={amplitude} onInput={e=>setAmplitude(+e.currentTarget.value)}/></label>
  <p>הפרש הפעולות <output dir="ltr">{difference.toFixed(4)}</output></p>
  <button class="btn" onClick={()=>{setRatio(1.5);setMode(1);setAmplitude(.6)}}>איפוס</button>
 </div>
}
