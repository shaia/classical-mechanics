import {useEffect,useState} from 'preact/hooks'
import {step,orbit} from '../physics/phase'
const X=(q:number)=>260+q*67
const Y=(p:number)=>172-p*52
const contours=[0.2,0.55,1,1.5,2,2.6,3.3,4]
function path(e:number){
 return orbit(e).map(branch=>'M'+branch.map(([q,p])=>X(q).toFixed(2)+','+Y(p).toFixed(2)).join(' ')).join(' ')
}
const grid=contours.map(e=><path key={e} d={path(e)} stroke={e===2?'#b76540':'#52988b'} opacity={e===2?1:0.45} strokeWidth={e===2?2:1.4}/>)
import {subscribeSteps} from '~/ui/steps'
export default function Pendulum({id='phase'}:{id?:string}){
 useEffect(()=>subscribeSteps(id,s=>reset(Number(s.energy))),[id])
 const [e,setE]=useState(1)
 const [running,play]=useState(false)
 const [{q,p},move]=useState({q:0,p:Math.SQRT2})
 function reset(v:number){setE(v);move({q:0,p:Math.sqrt(2*v)});play(false)}
 useEffect(()=>{
  if(!running)return
  const handle=setInterval(()=>move(({q,p})=>{
    const next=step(q,p,0.02)
    if(e!==2)return next
    const t=Math.asinh(Math.tan(q/2))+0.02
    return {q:Math.atan(Math.sinh(t))*2,p:2/Math.cosh(t)}
  }),20)
  return ()=>clearInterval(handle)
 },[running,e])
 return <div style={{textAlign:'center',padding:'0.6rem'}}>
   <strong>מטוטלת במרחב הפאזה</strong>
   <svg viewBox="0 0 520 345" style={{width:'100%',display:'block'}} role="img" aria-label="מסלולים של מטוטלת לפי זווית ותנע. המסלול הכתום מפריד בין תנודות לסיבובים">
    <g fill="none">
     <path d="M30 172H490M260 18V326" stroke="currentColor" opacity=".6"/>
     {grid}
     <path d={path(e)} stroke="#13746c" strokeWidth="3"/>
    </g>
    <g fill="currentColor" fontSize="17" textAnchor="middle"><text x="497" y="164">זווית</text><text x="284" y="19">תנע</text><text x="51" y="194" direction="ltr">−π</text><text x="470" y="194">π</text></g>
    <circle r="7" cx={X(Math.atan2(Math.sin(q),Math.cos(q)))} cy={Y(p)} fill="#be4a24" stroke="white" strokeWidth="2"/>
   </svg>
   <label>אנרגיה <bdi>{e.toFixed(1)}</bdi> · {e===2?'מסלול מפריד':e<2?'תנודה':'סיבוב'}
    <input type="range" dir="ltr" min="0.1" max="4" step="0.1" value={e} style={{display:'block',margin:'10px auto',width:'80%',accentColor:'#13746c'}} onInput={ev=>reset(+ev.currentTarget.value)}/>
   </label>
   <button class="btn" onClick={()=>play(!running)}>{running?'עצירה':'הפעלה'}</button>{' '}
   <button class="btn" onClick={()=>reset(e)}>איפוס</button>
 </div>
}
