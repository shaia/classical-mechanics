import fs from 'node:fs'
import {units,review} from './mechanics.mjs'
import { parse, stringify } from 'yaml'

const source=name=>fs.readFileSync('scripts/'+name,'utf8').replace(/^\uFEFF/,'').trim()
const lines=name=>source(name+'.txt').split(/\r?\n/).map(line=>line.split('|'))
const problems=parse(source('worked.yaml'))
const followUp=new Map(lines('study-problems').map(([id,...parts])=>[id,parts]))
const lessons=new Map()
let lesson
for(const row of lines('foundations')){
 if(/^\d+\.\d+$/.test(row[0])){
  const [id,subtitle,...goals]=row
  lesson={subtitle,goals,questions:[]}
  lessons.set(id,lesson)
 }else lesson.questions.push(row)
}

export function goalsFor(id,defaultGoal){
 return ((lessons.get(id)??units.get(id))?.goals??[defaultGoal]).map((text,i)=>({id:'OBJ-'+id+'-'+(i+1),text}))
}

export function writeLesson(save,fields,questions){
 const {id,chapter,objectives}=fields
 const data=lessons.get(id)??units.get(id)
 if(!data)return false
 const slug=id.replace('.','-')
 const section=data.section??source('sections/'+slug+'.mdx')
 const items=Array.from(section.matchAll(/<Example id="([^"]+)" title="([^"]+)">/g),
  ([,anchor,title])=>'<li><a href="#'+anchor+'">'+title+'</a></li>')
 const index=['<details class="sheet worked-index">',
  '<summary>דוגמאות פתורות בשיעור ('+items.length+')</summary>',
  '<ol>',...items,'</ol>','</details>'].join('\n')
 const body=section.replace('<Spread',()=>index+'\n\n<Spread')
 const metadata={...fields,subtitle:data.subtitle,minutes:[80,90,90,70,85,90,85,80,85][Array.from(lessons.keys()).indexOf(id)]??(body.length>30000?110:95),
  figures:Array.from(body.matchAll(/<Spread\s+fig="([^"]+)"/g),m=>m[1])}
 save('content/lessons/ch'+chapter+'/'+slug+'.mdx','---\n'+stringify(metadata)+'---\n\n'+body+'\n')
 const practice=[]
 for(const [i,[prompt,value,hint,explanation]] of data.questions.entries()){
  const answer=Number(value.replace('−','-'))
  const targets=[objectives[i<2?0:1].id]
  const level=i<2?'basic':i===2?'mid':'bagrut'
  questions.push({id:'Q-'+id+'-extra'+(i+1),type:'numeric',objectives:targets,prompt,answer,unit:'',hints:[hint],level,
   correctFeedback:'נכון. '+explanation,wrongFeedback:hint,explanation})
  practice.push({id:'W-'+id+'-0'+(i+1),objectives:targets,level,prompt,answer:'$'+Number(answer.toPrecision(5))+'$',
   solution:[{kind:'reasoning',text:hint},{kind:'result',text:explanation}]})
 }
 const order={basic:0,mid:1,bagrut:2}
 questions.sort((a,b)=>order[a.level??'basic']-order[b.level??'basic'])
 const [,prompt,answer,law,work,result]=data.written??lines('written').find(row=>row[0]===id)
 practice.push({id:'W-'+id+'-06',level:'bagrut',objectives:objectives.map(o=>o.id),prompt,answer,
  solution:[{kind:'law',text:law},{kind:'manipulation',text:work},{kind:'result',text:result}]})
 for (const [i,problem] of (data.advanced??problems[id]).entries()) {
  practice.push({...problem,id:'W-'+id+'-'+String(7+i).padStart(2,'0'),objectives:objectives.map(o=>o.id)})
 }
 if(followUp.has(id)){
  const [prompt,law,work,result]=followUp.get(id)
  practice.push({id:'W-'+id+'-12',level:'bagrut',objectives:objectives.map(o=>o.id),prompt,answer:result,
   solution:[{kind:'law',text:law},{kind:'manipulation',text:work},{kind:'result',text:result}]})
 }
 save('content/questions/ch'+chapter+'/'+slug+'.yaml',{chapter,questions})
 save('content/workbook/'+slug+'.yaml',{lesson:id,practice,challenge:[]})
 return true
}

export function writeReview(save,n,chapter){
 if(n>10||!fs.existsSync('scripts/sections/summary-'+n+'.mdx'))return false
 const problems=[...lines('problems'),...review].filter(([id])=>id.split('.')[0]===String(n))
 const questions=problems.map(([id,title,prompt,...parts],index)=>({
  id:'Q-'+n+'-bagrut-'+(index+1),type:'bagrut',prompt,title,
  parts:[0,1].map(i=>{
   const [task,reason,result]=parts.slice(3*i,3*i+3)
   return {label:'אב'[i],points:10,type:'open',prompt:task,objectives:['OBJ-'+id+'-'+(i+1)],standalone:!i,
    solution:[{kind:'manipulation',text:reason},{kind:'result',text:result}],
    rubric:[{text:'בחירת משתנים ונימוק של דרך הפתרון'},{text:'תוצאה נכונה ובדיקת התנאים בשאלה'}]}
  })
 }))
 save('content/questions/ch'+n+'/bagrut.yaml',{chapter:n,questions})
 save('content/summaries/ch'+n+'.mdx','---\n'+stringify({chapter:n,title:chapter.title})+'---\n\n'+source('sections/summary-'+n+'.mdx')+'\n')
 return true
}
