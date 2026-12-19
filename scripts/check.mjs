import fs from 'node:fs'
import assert from 'node:assert/strict'
import {parse} from 'yaml'
import {models} from './models.mjs'
const chapters=JSON.parse(fs.readFileSync('src/map.json','utf8'))
const read=p=>parse(fs.readFileSync('src/content/'+p+'.yaml','utf8'))
const seen=new Set()
const concepts=read('misconceptions/index')
// ONLY=10.3 limits the per-lesson checks to one lesson, for authors working in parallel
const only=process.env.ONLY
let i=0,review=0
assert.equal(chapters.length,11)
for(const {n,lessons} of chapters){
 if(!only||only.split('.')[0]===String(n)){
  const bank=read('questions/ch'+n+'/bagrut')
  assert.ok(bank.questions.length>=5)
  review+=bank.questions.length
 }
 for(const {id,objectives} of lessons){
  if(only&&id!==only){i++;continue}
  const slug=id.replace('.','-')
  const text=fs.readFileSync('src/content/lessons/ch'+n+'/'+slug+'.mdx','utf8')
  assert.ok(text.includes(objectives[0].id))
  assert.ok(concepts.some(m=>m.remedy.lesson===id))
  assert.equal(read('workbook/'+slug).lesson,id)
  const f=models[i++]
  for(let t=10;t<=100;t++)assert.ok(Number.isFinite(f(t/10)))
  const {questions}=read('questions/ch'+n+'/'+slug)
  if(n<=10){
   const examples=Array.from(text.matchAll(/<Example id="([^"]+)"/g),m=>m[1])
   assert.ok(examples.length>=6,id)
   if(n>=2){
    assert.doesNotMatch(text,/^\$$/m,id+' has a standalone inline math delimiter')
    assert.ok(examples.length>=10,id)
    const figures=new Set(Array.from(text.matchAll(/<Spread\s+fig="([^"]+)"/g),m=>m[1]))
    const steps=Array.from(text.matchAll(/<Step\s+fig="([^"]+)"/g),m=>m[1])
    assert.ok(steps.length>=8,id)
    for(const fig of steps)assert.ok(figures.has(fig),fig)
    assert.ok(text.includes('<Explore ')&&text.includes('<Explain '),id)
   }
   assert.equal(new Set(examples).size,examples.length,id)
   for(const anchor of examples)assert.ok(text.includes('href="#'+anchor+'"'),anchor)
   assert.equal(questions.length,10,id)
   assert.equal(read('workbook/'+slug).practice.length,n>=4?12:11,id)
   for(const o of objectives)assert.ok(questions.some(q=>q.objectives.includes(o.id)),id)
   for(const [,ref] of text.matchAll(/"(Q-[^"]+)"/g))assert.ok(questions.some(q=>q.id===ref),ref)
  }
  for(const q of questions){
   assert.ok(!seen.has(q.id))
   seen.add(q.id)
   if(q.type==='mc')assert.equal(q.choices.filter(a=>a.correct).length,1)
   if(q.type==='numeric')assert.ok(Number.isFinite(q.answer))
   assert.ok(q.objectives.every(o=>objectives.some(a=>a.id===o)))
  }
 }
}
assert.equal(i,66)
for(const exam of ['final-a','final-b'])for(let j=1;j<=5;j++){
 const q=read('exams/'+exam+'/q'+j)
 assert.equal(q.parts.reduce((total,p)=>total+p.points,0),25)
 assert.ok(q.parts.every(p=>p.solution.every(s=>s.text)))
}
console.log({lessons:i,questions:seen.size,review})
