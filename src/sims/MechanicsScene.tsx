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

 case '4.1-0':
 case '4.3-0':{
  const well=(q:number)=>model==='4.1-0'?(q*q-1)**2:q**4/4+b*q*q/2
  const limit=model==='4.1-0'?1.6:2,scale=model==='4.1-0'?29:9,base=model==='4.1-0'?86:82
  return ['חתך המסילה והמקום הנבדק',<g>
   {path(t=>[200+85*limit*(2*t-1),base-scale*well(limit*(2*t-1))])}
   {model==='4.1-0'&&line(48,base-scale*b,352,base-scale*b,accent)}
   {dot(200+85*x,base-scale*well(x),5,accent)}
  </g>]
 }
 case '4.2-0':{

  return ['דגימות במרווחי זמן שווים מהמרכז עד הפנייה',<g>
   {line(44,56,356,56)}
   {Array.from({length:13},(_,i)=>dot(44+312*sin(i*PI/24),56,3))}
   {dot(44+312*x,56,6,accent)}
  </g>]
 }
 case '4.4-0':
 case '4.4-1':{
  const q=model==='4.4-0'?x:2*Math.asin(Math.tanh(b*x))
  const u=200+40*sin(q),v=52+40*cos(q)
  return ['זווית המטוטלת ביחס לאנך התחתון',<g>
   <circle cx="200" cy="52" r="40" stroke="currentColor" opacity=".3" fill="none"/>
   {line(200,52,200,92)}{line(200,52,u,v,ink)}{dot(200,52,3)}{dot(u,v,6,accent)}
  </g>]
 }
 case '4.5-0':{
  const c=60+280*x/(x+b)
  return ['מרכז המסה בכתום קרוב יותר לגוף הכבד',<g>
   {line(60,52,340,52)}{dot(60,52,7*Math.sqrt(b))}{dot(340,52,7*Math.sqrt(x))}
   {line(c,24,c,82,accent)}{dot(c,52,4,accent)}
  </g>]
 }
 case '5.1-0':{
  const r=11*x
  return ['וקטור המהירות המשיקית עבור המרחק הנבחר',<g>
   <circle cx="175" cy="52" r={r} stroke="currentColor" opacity=".3" fill="none"/>
   {dot(175,52,4,accent)}{line(175,52,175+r,52)}{dot(175+r,52,4)}
   {arrow(175+r,52,175+r,52-11*b/x)}
  </g>]
 }
 case '5.2-1':
 case '5.4-1':{
  const pos=(q:number)=>{
   const r=model==='5.2-1'?28/(1+.4*cos(b*q)):44*(1+.05*cos(Math.sqrt(b+3)*q))
   return [200+r*cos(q),52-r*sin(q)]
  }
  const [u,v]=pos(x)
  return ['עקבת המסלול עד הזווית שנבחרה',<g>
   {path(t=>pos(x*t))}{line(200,52,u,v)}{dot(200,52,3)}{dot(u,v,4,accent)}
  </g>]
 }
 case '5.3-0':
 case '5.3-1':{
  const c=47*b,d=47*Math.sqrt(1-b*b)
  const q=model==='5.3-1'?x:Math.atan2(Math.sqrt(1-b*b)*sin(x),b+cos(x))
  const u=200+47*cos(q),v=52-d*sin(q)
  return ['המרחק נמדד מהמוקד הכתום',<g>
   <ellipse cx="200" cy="52" rx="47" ry={d} stroke={ink} strokeWidth="2" fill="none"/>
   {line(200+c,52,u,v)}{dot(200+c,52,4,accent)}{dot(u,v,4)}
  </g>]
 }
 case '5.5-1':
 case '5.6-0':{
  const q=model==='5.5-1'?2*Math.atan2(b,x):x
  return ['הזווית בין כיוון הכניסה לכיוון היציאה',<g>
   {arrow(100,80,170,80,ink)}{line(194,80,280,80)}
   {path(t=>[194+24*cos(t*q),80-24*sin(t*q)])}
   {arrow(194,80,194+70*cos(q),80-70*sin(q))}
  </g>]
 }
 case '6.1-0':{
  const well=(q:number)=>.5*q*q-b*q**3/3+.125*q**4
  return ['הבור המדויק בירוק והפרבולה המשיקה בכתום',<g>
   {path(t=>{const q=-1.2+2.7*t;return [180+90*q,84-42*well(q)]},ink)}
   {path(t=>{const q=-1.2+2.7*t;return [180+90*q,84-42*.5*q*q]},accent)}
   {dot(180+90*x,84-42*well(x),5,accent)}
  </g>]
 }
 case '6.2-0':{
  const u=200+50*cos(x),v=54-36*sin(x)
  return ['כיוון ההעתק על אליפסת הפוטנציאל',<g>
   {path(t=>{const th=2*PI*t,r=36/Math.sqrt(Math.max(.3,2+b*sin(2*th)));return [200+1.4*r*cos(th),54-r*sin(th)]},ink)}
   {line(200,54,u,v,accent)}{dot(u,v,5,accent)}
  </g>]
 }
 case '6.3-1':{
  const u=200+56*cos(x),v=54-40*sin(x)
  return ['וקטור ניסיון במישור הקואורדינטות',<g>
   {line(120,54,280,54,'#888')}{line(200,12,200,96,'#888')}
   {arrow(200,54,u,v,ink)}{dot(u,v,4,accent)}
  </g>]
 }
 case '6.4-0':
 case '6.5-0':{
  const w1=model==='6.4-0'?2:3,w2=Math.sqrt(w1*w1+2*b)
  const q1=.5*(cos(w1*x)+cos(w2*x)),q2=.5*(cos(w1*x)-cos(w2*x))
  const u1=145+28*q1,u2=255+28*q2
  return ['שתי מסות מצומדות בין קירות ברגע הנבחר',<g>
   {line(45,26,45,82)}{line(355,26,355,82)}
   {path(s=>[45+(u1-45)*s,54+6*sin(12*PI*s)],ink)}
   {path(s=>[u1+(u2-u1)*s,54+6*sin(12*PI*s)],accent)}
   {path(s=>[u2+(355-u2)*s,54+6*sin(12*PI*s)],ink)}
   {dot(u1,54,10,ink)}{dot(u2,54,10,accent)}
  </g>]
 }
 case '6.5-1':{
  const rMid=Math.min(18,8+4*Math.sqrt(x))
  return ['האופן האנטי־סימטרי במולקולה תלת־אטומית',<g>
   {line(90,54,310,54,'#888')}
   {dot(110,54,9,ink)}{dot(200,54,rMid,accent)}{dot(290,54,9,ink)}
   {arrow(110,30,136,30,ink)}{arrow(290,30,316,30,ink)}{arrow(200,30,174,30,accent)}
  </g>]
 }
 case '6.6-0':{
  const len=42+14*b*cos(x*2)
  return ['מטוטלת שאורך החוט שלה מתנודד בתדירות האפנון',<g>
   {line(150,18,250,18)}{dot(200,18,4,accent)}
   {line(200,18,200+len*sin(.45),18+len*cos(.45),ink)}
   {dot(200+len*sin(.45),18+len*cos(.45),8,ink)}
  </g>]
 }
 case '6.7-0':{
  const well=(q:number)=>.5*q*q+.25*b*q**4
  return ['פוטנציאל דאפינג בירוק והפרבולה ההרמונית בכתום',<g>
   {path(t=>{const q=-1.2+2.4*t;return [200+90*q,86-46*well(q)]},ink)}
   {path(t=>{const q=-1.2+2.4*t;return [200+90*q,86-46*.5*q*q]},accent)}
   {line(200-90*x,86-46*well(x),200+90*x,86-46*well(x),accent)}
  </g>]
 }
 case '7.1-0':{
  const c=cos(x),s=sin(x)
  return ['סיבוב וקטור יחידה במישור בזווית α',<g>
   <circle cx="200" cy="54" r="36" stroke="currentColor" opacity=".25" fill="none"/>
   {arrow(200,54,236,54,'#888')}{arrow(200,54,200+36*c,54-36*s,ink)}
   {arrow(200,54,200+36*cos(x+b),54-36*sin(x+b),accent)}
  </g>]
 }
 case '7.2-0':{
  const px=200+34*cos(x),py=54-34*sin(x)
  return ['נקודה על היקף גלגל מתגלגל ווקטור מהירותה',<g>
   {line(70,88,330,88)}<circle cx="200" cy="54" r="34" stroke={ink} strokeWidth="2" fill="none"/>
   {dot(200,54,4)}{dot(px,py,5,accent)}
   {arrow(px,py,px+20*(b-sin(x)),py-20*cos(x),accent)}
  </g>]
 }
 case '7.3-0':{
  const u=200+40*sin(x),v=82-40*cos(x)
  return ['ציר הסימטריה של סביבון בנטייה θ והיטל הנקיפה',<g>
   {line(200,14,200,88,'#888')}{line(200,82,u,v,ink)}{dot(u,v,6,accent)}
   {arrow(u,v,u+14*b*cos(x)*sin(x),v-14*b*cos(x)*cos(x),accent)}
  </g>]
 }
 case '7.4-0':{
  const wx=200+42*sin(x),wy=84-42*cos(x)
  const Lx=sin(x),Lz=b*cos(x),Ln=Math.hypot(Lx,Lz)||1
  return ['אי־המקבילות בין המהירות הזוויתית (ירוק) לתנע הזוויתי (כתום)',<g>
   {line(200,16,200,88,'#888')}{line(140,84,260,84,'#888')}
   {arrow(200,84,wx,wy,ink)}{arrow(200,84,200+48*Lx/Ln,84-48*Lz/Ln,accent)}
  </g>]
 }
 case '7.5-0':{
  const unstable=x>1&&x<4
  return [unstable?'בתחום הביניים: ציר הסיבוב מתערער והגוף מתהפך':'מחוץ לתחום הביניים: הסיבוב יציב',<g>
   <rect x="155" y="34" width="90" height="36" rx="5" fill="none" stroke={unstable?accent:ink} strokeWidth="2.5"/>
   {line(200,14,200,90,'#888')}{dot(200,52,5,unstable?accent:ink)}
  </g>]
 }
 case '7.6-0':{
  const a=Math.atan(.5/x),be=Math.atan(.5)
  return ['השוואת זווית L (כחול), ציר הסימטריה (ירוק) ו־ω (כתום)',<g>
   {line(200,88,200,16,'#2d6a9f')}
   {arrow(200,88,200+56*sin(a),88-56*cos(a),ink)}
   {arrow(200,88,200+56*sin(a-be),88-56*cos(a-be),accent)}
  </g>]
 }
 case '7.7-0':{
  const w=b/(.5*(x+Math.sqrt(x*x-2*b)))
  return ['סביבון כבד בנקיפה איטית סביב האנך',<g>
   {line(200,16,200,88,'#888')}{line(200,88,236,34,ink)}
   <ellipse cx="236" cy="34" rx="22" ry="7" fill="none" stroke={accent} strokeWidth="2" transform="rotate(34 236 34)"/>
   {arrow(200,26,200+26*Math.min(1.6,w),26,accent)}
  </g>]
 }
 case '8.1-0':{
  const v=b,k=40*v/Math.sqrt(1-v*v)/110,cx=200+110*v,cy=60+40*Math.sqrt(1-v*v)
  return ['הגרף של f(v)=−√(1−v²) והמשיק בשיפוע p (כתום)',<g>
   {path(t=>{const u=-.97+1.94*t;return [200+110*u,60+40*Math.sqrt(1-u*u)]},ink)}
   {line(cx-60,cy+60*k,cx+60,cy-60*k,accent)}
   {dot(cx,cy,5,accent)}
  </g>]
 }
 case '8.2-0':{
  const u=200+36*sin(x),v=52+36*cos(x)
  return ['חרוז על חישוק המסתובב סביב הציר האנכי',<g>
   {line(200,6,200,98,'#888')}
   <ellipse cx="200" cy="52" rx={36*Math.abs(cos(b))+6} ry="36" fill="none" stroke={ink} strokeWidth="2"/>
   {dot(u,v,6,accent)}{arrow(232,12,232+10*Math.min(3,b),12,accent)}
  </g>]
 }
 case '8.3-0':{
  const n=Math.min(60,Math.floor(x/b))
  const pts:number[][]=[]
  let q=1,p=0
  for(let i=0;i<=n;i++){pts.push([200+28*q,52-28*p]);const pn=p-b*q;q=q+b*p;p=pn}
  return ['מסלול אוילר המפורש מתפתל החוצה ממעגל האנרגיה',<g>
   <circle cx="200" cy="52" r="28" fill="none" stroke={ink} strokeWidth="2"/>
   <polyline fill="none" stroke={accent} strokeWidth="2" points={pts.map(p=>p.join(',')).join(' ')}/>
  </g>]
 }
 case '8.4-0':{
  const e=b
  return ['עקומת האנרגיה במישור הפאזה של המטוטלת',<g>
   {line(40,52,360,52,'#888')}
   {path(t=>{const q=-PI+2*PI*t;return [200+50*q,52-14*2*cos(q/2)]},'#888')}
   {path(t=>{const q=-PI+2*PI*t;return [200+50*q,52-14*Math.sqrt(2*Math.max(0,e+cos(q)))]},ink)}
   {path(t=>{const q=-PI+2*PI*t;return [200+50*q,52+14*Math.sqrt(2*Math.max(0,e+cos(q)))]},ink)}
   {dot(200+50*x,52-14*Math.sqrt(2*Math.max(0,e+cos(x))),5,accent)}
  </g>]
 }
 case '8.5-0':{
  const pts:number[][]=[]
  let q=b,p=1
  const k=60
  pts.push([q,p]);q+=x*p;pts.push([q,p]);p-=x*q;pts.push([q,p]);q-=x*p;pts.push([q,p]);p+=x*q;pts.push([q,p])
  return ['לולאת סחיפה ובעיטה שאינה נסגרת',<g>
   <polyline fill="none" stroke={ink} strokeWidth="2" points={pts.map(([u,v])=>(200+k*(u-b))+','+(70-k*(v-1))).join(' ')}/>
   {dot(200,70,5,'#888')}{dot(200+k*(q-b),70-k*(p-1),5,accent)}
  </g>]
 }
 case '8.6-0':{
  const w=b,c=cos(w*x),s=Math.abs(w*x)<1e-8?x:sin(w*x)/w
  const q=c+.5*s,p=.5*c-w*w*s
  return ['מצב המתנד (ירוק) ומטען הבוסט K על ציר המקום (כתום)',<g>
   {line(60,52,340,52,'#888')}{line(200,10,200,94,'#888')}
   {dot(200+40*Math.max(-3.4,Math.min(3.4,q)),52-20*Math.max(-2,Math.min(2,p)),6,ink)}
   {dot(200+40*Math.max(-3.4,Math.min(3.4,q-p*x)),52,5,accent)}
  </g>]
 }
 case '9.1-0':{
  const a=b,k=18
  return ['אליפסת האנרגיה (אפור) ותמונתה אחרי המתיחה (ירוק): השטח זהה',<g>
   {line(60,52,340,52,'#888')}{line(200,8,200,96,'#888')}
   {path(t=>[200+k*cos(2*PI*t),52-k*2*sin(2*PI*t)],'#888')}
   {path(t=>[200+k*a*cos(2*PI*t),52-k*(2/a)*sin(2*PI*t)],ink)}
   {dot(200+k*x,52-k*(2/a)*Math.sqrt(Math.max(0,1-(x/a)**2)),5,accent)}
  </g>]
 }
 case '9.2-0':{
  const l=b,k=30
  return ['מעגל היחידה (אפור) ותמונתו בכיווץ (ירוק)',<g>
   {line(60,52,340,52,'#888')}{line(200,8,200,96,'#888')}
   {path(t=>[200+k*cos(2*PI*t),52-k*sin(2*PI*t)],'#888')}
   {path(t=>[200+k*Math.min(4,l)*cos(2*PI*t),52-k*sin(2*PI*t)/l],ink)}
   {dot(200+k*l*cos(x),52-k*sin(x)/l,5,accent)}
  </g>]
 }
 case '9.3-0':{
  const r=Math.sqrt(2*b),k=18
  return ['נקודה על מעגל ברדיוס √(2P) בזווית Q',<g>
   {line(110,52,290,52,'#888')}{line(200,4,200,100,'#888')}
   {path(t=>[200+k*r*cos(2*PI*t),52-k*r*sin(2*PI*t)],ink)}
   {line(200,52,200+k*r*sin(x),52-k*r*cos(x),accent)}
   {dot(200+k*r*sin(x),52-k*r*cos(x),5,accent)}
  </g>]
 }
 case '9.4-0':{
  const e=x*b,k=34,q=1,p=0
  return ['צעד מדויק על המעגל (ירוק) וצעד ליניארי על המשיק (כתום)',<g>
   {path(t=>[200+k*cos(2*PI*t),52-k*sin(2*PI*t)],'#888')}
   {dot(200+k*q,52-k*p,4,'#888')}
   {dot(200+k*cos(e),52+k*sin(e),5,ink)}
   {arrow(200+k*q,52-k*p,200+k,52+k*Math.min(1.4,e),accent)}
  </g>]
 }
 case '9.5-0':{
  const g=b,r=14*Math.exp(-g*x/2),R=34*Math.exp(-g*x/2),f=x
  const cq=R*cos(f),cp=-R*sin(f)
  return ['חבילת מצבים במתנד מרוסן: השטח קטן כמו e^{−γt}',<g>
   {line(110,52,290,52,'#888')}{line(200,4,200,100,'#888')}
   {path(t=>[200+cq+r*cos(2*PI*t),52-cp-r*sin(2*PI*t)],ink)}
   {dot(200+34,52,4,'#888')}
  </g>]
 }
 case '9.6-0':{
  const k=12,q0=b
  return ['הפוטנציאל q²−2xq ושיווי המשקל המוזז ל־q=x',<g>
   {line(40,54,360,54,'#888')}
   {path(t=>{const q=-3+8*t;return [200+40*(q-1),Math.max(4,54-k*(q*q-2*q0*q)/3)]},ink)}
   {line(200+40*(q0-1),6,200+40*(q0-1),98,accent)}
   {dot(200+40*(x-1),Math.max(4,54-k*(x*x-2*q0*x)/3),5,accent)}
  </g>]
 }
 case '10.1-0':{
  const T=b,k=24
  return ['הקו הישר מן הראשית אל האירוע (T, x) במישור הזמן והמקום',<g>
   {line(60,52,360,52,'#888')}{line(60,6,60,98,'#888')}
   {line(60,52,60+50*T,52-k*x/1.5,ink)}
   {dot(60,52,4,'#888')}{dot(60+50*T,52-k*x/1.5,6,accent)}
  </g>]
 }
 case '10.2-0':{
  const t=b,k=14,S=(q:number)=>q*q/(2*t)
  return ['פרופיל הפעולה S=q²/2t בזמן t, והשיפוע בנקודה הנבחרת',<g>
   {line(50,94,350,94,'#888')}
   {path(u=>{const q=-3+6*u;return [200+50*q,Math.max(4,94-k*S(q))]})}
   {arrow(200+50*x,Math.max(4,94-k*S(x)),200+50*x+24,Math.max(4,94-k*S(x))-24*k*(x/t)/50,accent)}
   {dot(200+50*x,Math.max(4,94-k*S(x)),5,accent)}
  </g>]
 }
 case '10.3-0':{
  const E=b,k=18,a=Math.sqrt(2*E)
  return ['הפוטנציאל q²/2, קו האנרגיה ונקודות המפנה ±√(2E)',<g>
   {path(u=>{const q=-3+6*u;return [200+50*q,Math.max(4,98-k*q*q/2)]},'#888')}
   {line(200-50*Math.min(3,a),98-k*E,200+50*Math.min(3,a),98-k*E,ink)}
   {dot(200-50*Math.min(3,a),98-k*E,4,ink)}{dot(200+50*Math.min(3,a),98-k*E,4,ink)}
   {Math.abs(x)<=a&&dot(200+50*x,98-k*x*x/2,6,accent)}
  </g>]
 }
 case '10.4-0':{
  const l=b,E=-.3,e=Math.sqrt(Math.max(0,1+2*E*l*l)),p=l*l,k=14
  const bound=1+2*E*l*l>=0
  return [bound?'מסלול קפלר באנרגיה E=−0.3 ומעגל ברדיוס r':'אין תנועה: E נמוכה מן המינימום של הפוטנציאל האפקטיבי',<g>
   {dot(170,52,4,'#888')}
   {bound&&path(u=>{const f=2*PI*u,r=p/(1+e*cos(f));return [170+k*r*cos(f),52-k*r*sin(f)]})}
   {path(u=>[170+k*x*cos(2*PI*u),52-k*x*sin(2*PI*u)],accent)}
  </g>]
 }
 case '10.5-0':{
  const E=Math.max(x,.01),w=b,k=16,aq=Math.sqrt(2*E)/w,ap=Math.sqrt(2*E),qm=(4*E)**.25
  return ['מסלול המתנד (ירוק) ומסלול הפוטנציאל q⁴/4 (כתום) באותה אנרגיה',<g>
   {line(40,52,360,52,'#888')}{line(200,4,200,100,'#888')}
   {path(u=>[200+k*Math.min(9,aq)*cos(2*PI*u),52-k*ap*sin(2*PI*u)])}
   {path(u=>{const q=qm*cos(2*PI*u);return [200+k*q,52-k*Math.sign(sin(2*PI*u))*Math.sqrt(Math.max(0,2*(E-q**4/4)))]},accent)}
  </g>]
 }
 case '10.6-0':{
  const r=b
  return ['המסלול במישור (q₁, q₂) עד הזמן הנבחר',<g>
   <rect x="150" y="4" width="100" height="96" fill="none" stroke="currentColor" opacity=".2"/>
   <polyline stroke={ink} strokeWidth="1.2" fill="none" points={Array.from({length:Math.max(2,Math.ceil(x*20)+1)},(_,i)=>{const t=x*i/Math.max(1,Math.ceil(x*20));return (200+46*cos(t))+','+(52-44*cos(r*t))}).join(' ')}/>
   {dot(200+46*cos(x),52-44*cos(r*x),5,accent)}
  </g>]
 }
 case '10.7-0':{
  const wi=b,wf=x,Ei=6,Ef=6*wf/wi
  const ellipse=(E:number,w:number)=>[Math.sqrt(2*E)/w,Math.sqrt(2*E)]
  const [qi,pi]=ellipse(Ei,wi),[qf,pf]=ellipse(Ef,wf)
  const k=Math.min(44/Math.max(pi,pf),150/Math.max(qi,qf))
  return ['אליפסה התחלתית (אפור) ואליפסה סופית בשינוי איטי (ירוק): אותו שטח',<g>
   {line(40,52,360,52,'#888')}{line(200,4,200,100,'#888')}
   {path(u=>[200+k*qi*cos(2*PI*u),52-k*pi*sin(2*PI*u)],'#888')}
   {path(u=>[200+k*qf*cos(2*PI*u),52-k*pf*sin(2*PI*u)])}
  </g>]
 }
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
