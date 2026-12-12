import {expect,it} from 'vitest'
import {modeAction,acceleration,action,arms,oscillator,projection,quadratic,rate,rodSpeed,rolling,trial} from '../../src/physics/foundations'

it('compares the moving measurement with a centered derivative',()=>{
 for(const v of [-2,-.25,0,3]){
  const f=(t:number)=>(2+v*t)**2+t
  expect((f(.001)-f(-.001))/.002).toBeCloseTo(rate(v),8)
 }
})
it('resolves both principal directions',()=>{
 expect(quadratic(-45)).toBeCloseTo(1)
 expect(quadratic(45)).toBeCloseTo(3)
})
it('preserves the oscillator ellipse and the rod lengths',()=>{
 for(let i=0;i<=180;i++){
  const {q,v}=oscillator(i/50)
  expect(4*q*q+v*v).toBeCloseTo(4,11)
  expect(Math.hypot(...arms(i))).toBeCloseTo(1,11)
 }
})
it('integrates kinetic energy with both endpoints fixed',()=>{
 for(const a of [-2,-.5,0,1,2]){
  expect(trial(0,a)).toBe(0)
  expect(trial(1,a)).toBe(1)
  let total=0
  for(let i=0;i<1000;i++)total+=500*(trial((i+1)/1000,a)-trial(i/1000,a))**2
  expect(total).toBeCloseTo(action(a),5)
 }
})
it('matches the constrained motion examples',()=>{
 expect(rodSpeed(2)).toBe(5)
 expect(rolling(2*Math.PI).rimY).toBeCloseTo(0)
 expect(rolling(Math.PI).rimY).toBeCloseTo(4)
 expect(projection(120)).toBeCloseTo(-2.5)
 expect(acceleration(2)).toBe(0)
 expect(acceleration(6)).toBe(5)
 expect(acceleration(1)).toBeLessThan(0)
})

it('distinguishes both signs of the second variation with the same fixed endpoints',()=>{
 expect(modeAction(1,1,0.7).difference).toBeCloseTo(0)
 expect(modeAction(1.5,1,0.1).difference).toBeLessThan(0)
 expect(modeAction(1.5,2,0.1).difference).toBeGreaterThan(0)
 const slow=modeAction(1.5,1,.6)
 const fast=modeAction(1.5,2,.6)
 expect(fast.kinetic).toBeCloseTo(4*slow.kinetic)
 expect(fast.potential).toBeCloseTo(slow.potential)
})
