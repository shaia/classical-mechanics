import {useState} from 'preact/hooks'
import {acceleration,action,arms,oscillator,projection,quadratic,rate,rodSpeed,rolling,trial} from '../physics/foundations'
const green='#10786e', red='#bc542d', line='#8a908a'
const controls = {
 '0.1':['מהירות העגלה',-3,4,.1,3,'קצב השינוי'],
 '0.2':['זווית הכיוון במעלות',-90,90,1,0,'ערך התבנית'],
 '0.3':['זמן',0,Math.PI,Math.PI/100,0,'מקום ומהירות'],
 '0.4':['משרעת ההפרעה',-2,2,.1,1,'הפעולה'],
 '1.1':['זווית המוט התחתון במעלות',-180,180,1,35,'מיקום הקצה'],
 '1.2':['מרחק מציר הסיבוב',0,4,.1,2,'גודל המהירות'],
 '1.3':['זווית גלגול ברדיאנים',0,2*Math.PI,Math.PI/100,Math.PI/2,'דרך המרכז'],
 '1.4':['זווית הכוח ביחס למסילה במעלות',0,180,1,60,'כוח משיק'],
 '1.5':['המסה מימין בקילוגרמים',1,6,.1,3,'תאוצה כלפי מטה מימין']
} as const
type Id=keyof typeof controls
const fmt=(x:number)=>Number(x.toFixed(3))
function segment(x:number,y:number,u:number,v:number,color=line,arrow=false){
 const angle=Math.atan2(v-y,u-x)*180/Math.PI
 return <g><line x1={x} y1={y} x2={u} y2={v} stroke={color} stroke-width="2.5"/>
 {arrow&&Math.hypot(x-u,y-v)>2&&<path d="M0 0L-11 -5V5Z" fill={color} transform={'translate('+u+' '+v+') rotate('+angle+')'}/>}</g>
}
function dot(x:number,y:number,r=7,color=red){return <circle cx={x} cy={y} r={r} fill={color}/>}
function curve(f:(t:number)=>number[],color=green){
 return <polyline fill="none" stroke={color} stroke-width="3" points={Array.from({length:201},(_,i)=>f(i/200).join(',')).join(' ')}/>
}
function axes(x:number,y:number,a:string,b:string){
 return <g>{segment(30,y,378,y)}{segment(x,235,x,18)}
 <text x="382" y={y-9}>{a}</text><text x={x+8} y="18">{b}</text></g>
}
function view(id:Id,a:number,b:number){
 switch(id){
 case '0.1':{
  // Linearization at q=2, t=0 over a short interval.
  const y=(t:number)=>125-38*((2+a*t)**2+t-4)
  return [fmt(rate(a)),<g>{axes(200,125,'t','f')}
   {curve(t=>[40+320*t,y(.3*t-.15)])}
   {segment(40,125+5.7*rate(a),360,125-5.7*rate(a),red)}
   {dot(200,125)}<text x="167" y="145">4</text></g>]
 }
 case '0.2':{
  const [s,c]=arms(a)
  return [fmt(quadratic(a)),<g>{axes(200,125,'x','y')}
   {curve(t=>{const [u,v]=arms(360*t);const r=114/Math.sqrt(quadratic(360*t));return [200+r*v,125-r*u]})}
   {segment(107,218,293,32,line)}{segment(107,32,293,218,line)}
   {segment(200,125,200+100*c,125-100*s,red,true)}
   {dot(200+114*c/Math.sqrt(quadratic(a)),125-114*s/Math.sqrt(quadratic(a)),5)}</g>]
 }
 case '0.3':{
  const {q,v}=oscillator(a)
  return [fmt(q)+' , '+fmt(v),<g>{axes(200,125,'q','v')}
   <ellipse cx="200" cy="125" rx="140" ry="80" fill="none" stroke={green} stroke-width="3"/>
   {segment(200+140*q,125-40*v,200+140*q+21*v,125-40*v+24*q,red,true)}
   {dot(200+140*q,125-40*v)}<text x="337" y="145">1</text><text x="181" y="49">2</text></g>]
 }
 case '0.4':return [fmt(action(a)),<g>{axes(46,205,'t','q')}{segment(46,205,350,50,line)}
  {curve(t=>[46+304*t,205-155*trial(t,a)])}{dot(46,205)}{dot(350,50)}
  <text x="340" y="226">1</text><text x="25" y="55">1</text></g>]
 case '1.1':{
  const [s,c]=arms(a),[u,v]=arms(b)
  const x=200+88*u,y=35+88*v
  return [fmt(s+u)+' , '+fmt(c+v),<g>
   <circle cx={x} cy={y} r="88" stroke={line} stroke-dasharray="4 4" fill="none"/>
   {segment(200,35,x,y,green)}{segment(x,y,x+88*s,y+88*c,red)}
   {dot(200,35,5,line)}{dot(x,y,8,green)}{dot(x+88*s,y+88*c,9)}</g>]
 }
 case '1.2':{
  const x=52+a*54
  return [fmt(rodSpeed(a)),<g>{segment(22,210,370,210)}{dot(52,210,5,line)}
   {segment(x,210,x+60,210,green,true)}{segment(x+60,210,x+60,210-40*a,green,true)}
   {segment(x,210,x+60,210-40*a,red,true)}{dot(x,210)}
   <text x={x+27} y="232">3</text><text x={x+67} y={195-20*a}>{fmt(2*a)}</text></g>]
 }
 case '1.3':{
  const {distance,rimX,rimY}=rolling(a),x=65+21*distance
  return [fmt(distance),<g>{segment(12,180,390,180)}
    {curve(t=>{const p=rolling(t*a);return [65+21*p.rimX,180-21*p.rimY]},red)}
    <circle cx={x} cy="138" r="42" stroke={green} stroke-width="3" fill="none"/>
    {segment(x,138,65+21*rimX,180-21*rimY)}{dot(x,138,5,green)}{dot(65+21*rimX,180-21*rimY)}
    {segment(65,210,x,210,green,true)}</g>]
 }
 case '1.4':{
  const [s,c]=arms(a)
  return [fmt(projection(a)),<g>{segment(22,195,370,195,line,true)}
    {segment(200+145*c,195-145*s,200+145*c,195)}
    {segment(200,195,200+145*c,195-145*s,red,true)}
    {segment(200,195,200+145*c,195,green,true)}{dot(200,195,6)}
    <text x="324" y="225">δs</text></g>]
 }
 case '1.5':{
  const d=acceleration(a)*13
  return [fmt(acceleration(a)),<g>
   <circle cx="200" cy="66" r="43" stroke={line} stroke-width="3" fill="none"/>{dot(200,66,5,line)}
   {[[-1,2],[1,a]].map(([sign,m])=>{
    const x=200+sign*43
    return <g key={sign}>{segment(x,66,x,158)}
     <rect x={x-28} y="148" width="56" height="42" rx="5" fill={sign>0?red:green}/>
     <text x={x} y="175" fill="white" text-anchor="middle">{m}</text>
     {segment(x+sign*45,170,x+sign*45,170+sign*d,red,true)}</g>
   })}</g>]
 }
 }
}
export default function Foundations({lesson}:{lesson:Id}){
 const [name,min,max,step,start,quantity]=controls[lesson]
 const [a,set]=useState<number>(start),[b,upper]=useState(0)
 const [value,diagram]=view(lesson,a,b)
 const style={width:'100%',accentColor:green,display:'block',marginBlock:'10px'}
 return <div style={{padding:'1rem'}}>
  <svg viewBox="0 0 404 250" style={{display:'block',width:'100%'}} direction="ltr" role="img" aria-label={quantity+' כתלות בפרמטר'} fill="currentColor" fontSize="16">{diagram}</svg>
  <label>{name} <bdi>{fmt(a)}</bdi>
    <input type="range" dir="ltr" style={style} min={min} max={max} step={step} value={a} onInput={e=>set(+e.currentTarget.value)}/>
  </label>
  {lesson==='1.1'&&<label>זווית המוט העליון במעלות <bdi>{b}</bdi>
    <input type="range" dir="ltr" style={style} min="-45" max="45" value={b} onInput={e=>upper(+e.currentTarget.value)}/>
  </label>}
  <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:'8px',flexWrap:'wrap'}}>
   <strong>{quantity} <output dir="ltr">{value}</output></strong>
   <button class="btn" onClick={()=>{set(start);upper(0)}}>איפוס</button>
  </div>
 </div>
}
