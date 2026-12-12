import type {ModelId} from '../physics/mechanics'

const ink='#0c9687',accent='#dc7234'
const {sin,cos,PI}=Math
function dot(x:number,y:number,r=6,color=ink){
 return <circle cx={x} cy={y} r={r} fill={color}/>
}
function line(x:number,y:number,u:number,v:number,color='currentColor'){
 return <line x1={x} y1={y} x2={u} y2={v} stroke={color} strokeWidth="2"/>
}
function arrow(x:number,y:number,u:number,v:number,color=accent){
 return <g>{line(x,y,u,v,color)}
 {Math.hypot(x-u,y-v)>6&&<path d="M0 0L-8 -4V4Z" fill={color} transform={'translate('+u+' '+v+') rotate('+Math.atan2(v-y,u-x)*180/PI+')'}/>}</g>
}
function path(f:(t:number)=>number[],color=ink){
 return <polyline stroke={color} strokeWidth="2" fill="none" points={Array.from({length:151},(_,i)=>f(i/150).join(',')).join(' ')}/>
}
function scene(model:ModelId,x:number,b:number):[string,preact.JSX.Element]|null{
 switch(model){
 case '2.1-0':
 case '3.6-0':{
  const a=model==='2.1-0'?b:1,t=model==='2.1-0'?x:x+b
  const u=200+66*a*cos(t)
  return ['מקום המסה וכיוון המהירות',<g>{line(30,68,370,68)}
   {line(200,29,200,83)}
   {path(s=>[30+(u-30)*s,54+6*sin(20*PI*s)])}
   {dot(u,54,12)}{arrow(u,28,u-34*a*sin(t),28)}</g>]
 }
 case '2.2-0':
  return ['שתי צורות ההפרעה באותו משך זמן',<g>{line(42,52,42+b*39,52)}
   {path(s=>[42+39*b*s,52-20*x*sin(PI*s)])}
   {path(s=>[42+39*b*s,52-20*x*sin(2*PI*s)],accent)}
   {dot(42,52,4)}{dot(42+b*39,52,4)}</g>]
 case '2.3-0':
  return ['מסלול הניסיון ומקום החלקיק בזמן הנבחר',<g>{line(36,52,364,52)}
   {path(s=>[36+328*s,52-38*cos(6.3*b*s)])}
   {dot(36+328*x/6.3,52-38*cos(b*x),6,accent)}</g>]
 case '2.4-0':
 case '2.5-0':
 case '2.7-0':{
  const r=model==='2.4-0'?22+5.5*b:40,u=200+r*sin(x),v=49+r*cos(x)
  const v2=b*b-20+20*cos(x)
  const label=model==='2.5-0'?'כוח אופקי בנקודת החיבור':model==='2.4-0'?'תנוחת המוט ביחס לאנך, באיור סכמטי':
    v2<0?'הזווית אינה נגישה באנרגיה הזאת':v2+10*cos(x)<0?'במסלול המעגלי נדרשת דחיפה':'התגובה הנדרשת יכולה להתקבל ממתיחות'
  return [label,<g>
   <circle cx="200" cy="49" r={r} stroke="currentColor" opacity=".3" strokeDasharray="4 4" fill="none"/>
   {line(200,49,200,96,'#888')}{line(200,49,u,v)}{dot(200,49,3,accent)}{dot(u,v)}
   {model==='2.5-0'&&arrow(u,v,u+18*b,v)}
  </g>]
 }
 case '2.6-1':{
  const scale=30*Math.max(Math.abs(b),.25)
  const start=52-30*Math.sign(b)
  const xy=(t:number)=>b===0?[172+scale*t,start]:[172+scale*sin(b*t)/b,start+scale*(1-cos(b*t))/b]
  const [u,v]=xy(x)
  return ['מסלול מן הראשית והמהירות המשיקית',<g>
   {path(s=>xy(x*s))}{dot(u,v,4)}{arrow(u,v,u+21*cos(b*x),v+21*sin(b*x))}
  </g>]
 }
 case '3.1-0':
 case '3.3-0':{
  const r=11*x
  return ['הרדיוס והמהירות המשיקית בכיוון החיובי או השלילי',<g>
   <circle cx="200" cy="52" r={r} stroke={ink} fill="none"/>
   {line(200,52,200+r,52)}{dot(200,52,3)}{dot(200+r,52,4)}
   {arrow(200+r,52,200+r,52-6*b/x)}
  </g>]
 }
 case '3.2-1':{
  const u=200-41*sin(x)/(1+b),v=u+41*sin(x),y=52+41*cos(x)
  return ['העגלה והמסה ביחס למרכז המסה האופקי',<g>
   {line(70,40,330,40)}{line(200,5,200,97,accent)}
   <rect x={u-12-4*b} y="40" rx="4" width={24+8*b} height="12" fill={ink}/>
   {line(u,52,v,y)}{dot(v,y,8,accent)}
  </g>]
 }
 case '3.4-1':
  return ['חרוז על מוט מסתובב במבט מלמעלה והמהירות המשיקית',<g>
   {line(58,80,338,80)}{dot(58,80,4,accent)}{dot(58+62*x,80,9)}
   {arrow(58+62*x,80,58+62*x,80-6*b*x)}
  </g>]
 case '3.5-0':
  return ['המקום ההתחלתי והמקום לאחר תנועה במהירות קבועה',<g>
   {line(20,53,380,53)}{dot(200,53,7,accent)}{dot(200+6*b*x,53)}
   {arrow(200+6*b*x,31,200+6*b*x+9*b,31)}
  </g>]
 default:return null
 }
}
export default function MechanicsScene(props:{model:ModelId,x:number,b:number}){
 const frame=scene(props.model,props.x,props.b)
 if(!frame)return null
 const [label,drawing]=frame
 return <div style={{textAlign:'center',fontSize:'.87em'}}>
  <svg aria-hidden="true" viewBox="0 0 400 104" style={{width:'100%',maxHeight:110,display:'block'}} direction="ltr">{drawing}</svg>
  {label}
 </div>
}
