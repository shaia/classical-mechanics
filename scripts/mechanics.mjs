import fs from 'node:fs'
import assert from 'node:assert/strict'

export const units=new Map()
export const review=[]
export const vocabulary=[]
for(const file of fs.readdirSync('scripts/mechanics').sort((a,b)=>a.localeCompare(b,'en',{numeric:true}))){
 if(!/^\d+-\d+\.md$/.test(file))continue
 try{
 const slug=file.slice(0,-3), id=slug.replace('-','.'), [chapter,order]=slug.split('-').map(Number)
 const [header,theory,experiment,extension,exercises,assessment,closing,explore]=fs.readFileSync('scripts/mechanics/'+file,'utf8').trim().replace(/\r/g,'').split(/\n@@\n/)
 assert.ok(explore?.startsWith('<Explore '),id)
 const [meta,opening,vote,lab,term]=header.split('\n').map(s=>s.split('|'))
 const [subtitle,...goals]=meta
 const [name,definition]=term
 vocabulary.push({id:'idea-'+slug,term:name,definition,lesson:id,en:''})
 const [title,intro]=opening
 const [prompt,correct,other,third,reason]=vote
 const answer=(order+chapter)%3
 const choices=[other,third]
 choices.splice(answer,0,correct)
 const rows=exercises.split('\n').map(line=>line.split('|'))
 const exam=assessment.split('|')
 for(const [a,n] of [[meta,3],[opening,2],[vote,5],[lab,2],[term,2],[rows,10],[exam,8],...rows.map(r=>[r,5])])assert.equal(a.length,n,id+' '+a[0])
 review.push([id,...exam])
 const questions=rows.slice(0,5).map(([, ...q])=>q)
 const written=[id,exam[1]+' '+exam[2]+' '+exam[5],exam[4]+' '+exam[7],exam[3],exam[4]+' '+exam[6],exam[7]]
 const advanced=rows.slice(5).map(([,prompt,law,work,result],i)=>({prompt,level:i<2?'mid':'bagrut',answer:result,
  solution:[{kind:'law',text:law},{kind:'manipulation',text:work},{kind:'result',text:result}]}))
 function example(i){
  const [heading,task,a,b,c]=rows[i]
  const steps=i<5?[b,c]:[a,b,c]
  return ['<Example id="ex-'+slug+'-'+(i+1)+'" title="'+heading+'">',task,'<Solution>',...steps,'</Solution>','</Example>'].join('\n\n')
 }
 function figure(index){
  return '<Spread fig="fig-'+slug+'-'+index+'" n="'+id+'אב'[index]+'" caption="'+lab[index]+'">\n<MechanicsPlot slot="figure" client:load model="'+id+'-'+index+'" />'
 }
 const investigation=fs.readFileSync('scripts/sections/lab-'+slug+'.mdx','utf8').trim()
 const guided=chapter>=4
 const sequence=guided?fs.readFileSync('scripts/sections/study-'+slug+'.mdx','utf8').trim().split(/\r?\n@@\r?\n/):[]
 if(guided){
  assert.equal(sequence.length,3,id)
  for(const part of sequence) assert.ok(part.includes('<Example ')&&part.includes('<Solution'),id)
 }
 const imports=investigation.match(/^import .+$/gm)
 const section=[
  "import MechanicsPlot from '~/sims/MechanicsPlot';",
  imports.join('\n'),
  figure(0),'<Hook title="'+title+'">',intro,'</Hook>',
  '<Predict id="pred-'+slug+'" title="לפני הניסוי" prompt="'+prompt+'" choices={'+JSON.stringify(choices)+'} answer={'+answer+'}>',reason,'</Predict>',
  explore,'</Spread>','<Page>',theory,sequence[0]??example(0),example(5),'</Page>',
  figure(1),experiment,'</Spread>',
  '<Page>',extension,sequence[1]??example(3),example(6),'<Check ids={["Q-'+id+'-extra2","Q-'+id+'-concept"]} />',
  '</Page>',investigation.replace(/^import .+$/gm,'').trim(),'<Page>',
  fs.readFileSync('scripts/sections/'+slug+'.mdx','utf8').trim(),
  ...(guided?[sequence[2]]:[]),
  '## תרגול מעמיק',example(7),example(8),example(9),'<Revisit id="pred-'+slug+'" />',
  '<Check ids={["Q-'+id+'-extra5","Q-'+id+'-extra3"]} />',
  '<Summary>','<Term id="idea-'+slug+'">'+name+'</Term> — '+definition,closing,'</Summary>','</Page>'
 ].join('\n\n')
 units.set(id,{section,goals,subtitle,questions,written,advanced})
 }catch(error){
  // LENIENT=1 skips a lesson whose sources are still being written, so parallel authors can regenerate
  if(!process.env.LENIENT)throw error
  console.warn('skipping',file+':',error.message)
 }
}
