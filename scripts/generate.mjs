import {goalsFor,writeLesson,writeReview} from './foundations.mjs'
import {vocabulary} from './mechanics.mjs'
import fs from 'node:fs'
import path from 'node:path'
import {stringify} from 'yaml'
import {models} from './models.mjs'
function save(file,data){
 const target='src/'+file
 fs.mkdirSync(path.dirname(target),{recursive:true})
 fs.writeFileSync(target,file.endsWith('.yaml')?stringify(data):typeof data==='string'?data:JSON.stringify(data,null,2))
}
const rows=name=>fs.readFileSync('scripts/'+name+'.txt','utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/).map(l=>l.split('|'))
const concepts=rows('concepts'),misconceptions=[]
const chapters=[],sheet=[],glossary=[],groups=[]
let c,n=-1,count=0
for(const line of fs.readFileSync('scripts/lessons.txt','utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/)){
 if(line.startsWith('#')){
  const [title,blurb]=line.slice(1).split('|')
  chapters.push(c={n:++n,title,blurb,syllabus:title,lessons:[]})
  groups.push([])
  sheet.push({title,id:'ch'+n,items:[]})
  continue
 }
 const [title,formula,body,example,work]=line.split('|')
 const fn=models[count++], order=c.lessons.length+1,id=n+'.'+order, slug=n+'-'+order
 const objectives=goalsFor(id,'לפתור בעיה בנושא '+title+' ולהסביר את המעבר מהמשוואה לתוצאה')
 c.lessons.push({id,title,objectives})
 sheet[n].items.push({label:title,tex:formula})
 glossary.push({id:'term-'+slug,term:title,en:'',lesson:id,definition:body})
 groups[n].push({id,title,formula,body,example,work,fn,objectives:objectives.map(o=>o.id)})
}
save('map.json',chapters)
save('sheet.json',sheet)
for(const [lesson,id,term,definition] of rows('terms')) glossary.push({lesson,id,term,definition,en:''})
save('content/glossary/terms.yaml',[...glossary,...vocabulary])
for(const folder of ['misconceptions','videos'])save('content/'+folder+'/index.yaml',[])
const round=v=>Number(v.toPrecision(6))
function solve(l,x){
 return [{kind:'law',text:'$'+l.formula+'$'},{kind:'manipulation',text:'$'+l.work+'$'},{kind:'result',text:'בהצבת $x='+x+'$ מתקבלת התוצאה $'+round(l.fn(x))+'$.'}]
}
function open(l,x,label,points){
 return {type:'open',label,points,objectives:l.objectives,prompt:l.example+' הציבו $x='+x+'$ ונמקו את החישוב.',solution:solve(l,x),rubric:[{text:'בחירת המשוואה המתאימה והסבר ההנחות'},{text:'פיתוח הביטוי והצבה נכונה'}]}
}
for(const [n,group] of groups.entries()){
 const c=chapters[n]
 let summary='---\nchapter: '+n+'\ntitle: '+c.title+'\n---\n\n'+c.blurb+'\n'
 for(const [k,l] of group.entries()){
  const {id,title,body,example,formula,work,fn,objectives}=l,slug=id.replace('.','-')
  const base='Q-'+id+'-'
  const fields={id,chapter:n,order:k+1,title,minutes:5,objectives:c.lessons[k].objectives}
  const samples=Array.from({length:91},(_,j)=>round(fn(1+j/10)))
  const [prompt,truth,belief]=concepts.shift()
  const misconception='MC-'+slug
  misconceptions.push({id:misconception,title,truth,belief,remedy:{lesson:id,label:title}})
  const qs=[{id:base+'law',type:'mc',objectives,qualitative:true,prompt:example+' איזו משוואה מתאימה כנקודת מוצא?',choices:[0,1,2].map(d=>{
   const a=group[(k+d)%group.length]
   return {text:'$'+a.formula+'$',correct:d===0,feedback:d?'המשוואה מתארת את הנושא '+a.title+'. '+a.body:body}
  }),explanation:body}]
  qs.push({id:base+'concept',objectives,type:'mc',qualitative:true,level:'mid',prompt,choices:[
   {text:truth,correct:true,feedback:body},{text:belief,misconception,feedback:truth+'. '+body}
  ]})
  for(const [j,x] of [2,5].entries()){
   qs.push({type:'numeric',id:base+'calc'+j,objectives,level:j?'mid':'basic',prompt:example+' הציבו $x='+x+'$.',answer:round(fn(x)),unit:'',hints:['$'+formula+'$'],correctFeedback:'נכון. '+solve(l,x)[2].text,wrongFeedback:'בדקו את ההצבה בביטוי $'+work+'$.',explanation:solve(l,x).map(s=>s.text).join(' ')})
  }
  qs.push({type:'numeric',id:base+'change',objectives,level:'bagrut',prompt:example+' הזינו את ההפרש בין התוצאה עבור $x=6$ לתוצאה עבור $x=1$, לפי סדר זה.',answer:round(fn(6)-fn(1)),unit:'',correctFeedback:'נכון, חישבתם את השינוי עם הסימן.',wrongFeedback:'חשבו כל ערך בנפרד לפני החיסור.',explanation:'לפי $'+work+'$ הערך הסופי הוא $'+round(fn(6))+'$ וההתחלתי $'+round(fn(1))+'$.'})
  if(writeLesson(save,fields,qs))continue
  save('content/questions/ch'+n+'/'+slug+'.yaml',{chapter:n,questions:qs})
  save('content/workbook/'+slug+'.yaml',{lesson:id,practice:[{id:'W-'+id+'-01',objectives,level:'mid',prompt:example+' פתחו ביטוי כללי והציבו $x=7$.',answer:'$'+round(fn(7))+'$',solution:solve(l,7)}],challenge:[]})
  summary+='\n## '+title+'\n\n'+body+'\n\n$$\n'+formula+'\n$$\n'
  const extra='scripts/sections/'+slug+'.mdx'
  save('content/lessons/ch'+n+'/'+slug+'.mdx',[
  '---',stringify(fields).trim(),'---', '',
  "import Spread from '~/components/Spread.astro';",
  "import Formula from '~/components/Formula.astro';",
  "import Check from '~/components/Check.astro';",
  "import Curve from '~/sims/Curve';",'',
  '<Spread fig="fig-'+slug+'" n="'+id+'" caption="התוצאה בדוגמה כתלות בפרמטר. גררו את המחוון כדי לבדוק את החישוב.">',
  '<Curve slot="figure" client:load values={'+JSON.stringify(samples)+'} />','',
  '## הבעיה','',example,'','## דרך הפתרון','',body,'',
  '<Formula label="'+title+'" tex="'+formula+'" />','',
  'נציב את הנתונים ונשאיר את $x$ כפרמטר כדי לראות כיצד הוא משפיע על התוצאה.','',
  '$$',''+work,'$$','',solve(l,3)[2].text,'',
  'לפני הזזת המחוון נסו לחזות את התוצאה כאשר הפרמטר מוכפל. בדקו את התחזית בגרף.','',
  '</Spread>','',fs.existsSync(extra)?fs.readFileSync(extra,'utf8').replace(/^\uFEFF/,''):'','','<Check ids={["'+base+'concept","'+base+'calc0"]} />',''].join('\n'))
 }
 if(writeReview(save,n,c))continue
 save('content/summaries/ch'+n+'.mdx',summary)
 const questions=group.map((l,i)=>({id:'Q-'+n+'-bagrut-'+(i+1),type:'bagrut',title:l.title,prompt:'עבדו ביחידות עקביות. הראו את שלבי החישוב בשתי המערכות.',parts:[open(l,8,'א',10),open(group[(i+1)%group.length],9,'ב',10)]}))
 if(questions.length<5)questions.push({id:'Q-'+n+'-bagrut-5',type:'bagrut',title:'בדיקת טענות',prompt:'נמקו כל תשובה לפני הבחירה.',parts:group.map(({id,body,objectives},j)=>{
   const {truth,belief}=misconceptions.find(m=>m.remedy.lesson===id)
   return {type:'mc',objectives,points:5,label:'אבגד'[j],prompt:'האם הטענה נכונה? '+(j%2?truth:belief),choices:['כן','לא'].map((text,i)=>({text,correct:i===1-j%2,feedback:body}))}
 })})
 save('content/questions/ch'+n+'/bagrut.yaml',{chapter:n,questions})
}
save('content/misconceptions/index.yaml',misconceptions)
for(const [index,[lesson,title,prompt,...fields]] of rows('exams').entries()){
 const exam=index<5?'final-a':'final-b',n=index%5+1
 const objectives=['OBJ-'+lesson+'-1']
 const parts=[0,1].map(i=>{
  const [task,derivation,result]=fields.slice(3*i,3*i+3)
  return {type:'open',label:i?'ב':'א',points:12+i,objectives,prompt:task,
   solution:[{kind:'manipulation',text:derivation},{kind:'result',text:result}],
   rubric:[{text:'הנימוק והפיתוח תואמים את הפתרון',weight:7},{text:'הביטוי הסופי נכון כולל הסימנים',weight:5+i}]}
 })
 save('content/exams/'+exam+'/q'+n+'.yaml',{id:'E-'+exam+'-'+n,type:'bagrut',title,prompt,parts})
}
