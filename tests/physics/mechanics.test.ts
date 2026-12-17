import {describe,it,expect} from 'vitest'
import {mechanics} from '../../src/physics/mechanics'

describe('interactive analytical mechanics',()=>{
 for(const [key,{axis,parameter,evaluate}] of Object.entries(mechanics)){
  it(key+' has finite values over both control ranges',()=>{
   for(const b of [parameter[1],parameter[2],parameter[4]]){
    for(let i=0;i<=100;i++){
     const x=axis[1]+(axis[2]-axis[1])*i/100
     expect(evaluate(x,b).every(Number.isFinite)).toBe(true)
    }
   }
  })
 }
 it('changes the character of a stationary path at the half-period',()=>{
  const f=mechanics['2.2-0'].evaluate
  expect(f(1,Math.PI)[0]).toBeCloseTo(0)
  expect(f(1,4)[0]).toBeLessThan(0)
  expect(f(1,4)[1]).toBeGreaterThan(0)
  expect(f(-1,4)).toEqual(f(1,4))
 })
 it('recovers local residuals and the linear pendulum limit',()=>{
  const [r,mean]=mechanics['2.3-1'].evaluate(1,.001)
  expect(mean).toBeCloseTo(r,5)
  const [exact,linear]=mechanics['2.4-0'].evaluate(.001,2)
  expect(exact).toBeCloseTo(linear,7)
 })
 it('distinguishes string and rod thresholds',()=>{
  const f=mechanics['2.7-0'].evaluate
  expect(f(Math.PI,Math.sqrt(50))[0]).toBeCloseTo(0)
  expect(f(Math.PI,Math.sqrt(40))[0]).toBeCloseTo(-10)
  expect(f(Math.PI,Math.sqrt(40))[1]).toBeCloseTo(0)
 })
 it('checks invariants at several points',()=>{
  for(const t of [.5,1,2,3,4]){
   const [vx,vy]=mechanics['2.6-1'].evaluate(t,-1.5)
   expect(vx*vx+vy*vy).toBeCloseTo(1)
   const [x,y]=mechanics['3.2-0'].evaluate(t,.5)
   expect((x+2*y)/3).toBeCloseTo(t/2)
   const [area,w]=mechanics['3.3-0'].evaluate(t,-3)
   expect(area).toBeCloseTo(w*t*t/2)
   const [energy,reduced]=mechanics['3.4-1'].evaluate(t,1.5)
   expect(energy-reduced).toBeCloseTo((1.5*t)**2)
   const [p,charge]=mechanics['3.5-1'].evaluate(t,2)
   expect(charge-p).toBeCloseTo(2*t)
   expect(mechanics['3.6-1'].evaluate(Math.PI,t)[0]).toBeCloseTo(0)
  }
 })
 it('verifies chapter 6 small-oscillation identities',()=>{
  expect(mechanics['6.1-0'].evaluate(0,.5)).toEqual([0,0])
  expect(mechanics['6.2-1'].evaluate(2,0)).toEqual([2,3])
  expect(mechanics['6.3-0'].evaluate(4,0)[0]).toBeCloseTo(0)
  expect(mechanics['6.4-1'].evaluate(Math.PI/4,2)[1]).toBeCloseTo(0)
  expect(mechanics['6.5-1'].evaluate(2,1)[0]).toBeCloseTo(Math.SQRT2)
  expect(mechanics['6.6-0'].evaluate(2,.4)[0]).toBeCloseTo(.1)
  expect(mechanics['6.6-1'].evaluate(2,.05)[0]).toBeCloseTo(.2)
  expect(mechanics['6.7-0'].evaluate(0,1)).toEqual([1,1])
  expect(mechanics['6.7-1'].evaluate(1,.4)[0]).toBeCloseTo(-.2)
 })
 it('verifies chapter 7 rigid-body identities',()=>{
  expect(mechanics['7.1-0'].evaluate(Math.PI/2,Math.PI/2)[0]).toBeCloseTo(2*Math.PI/3)
  expect(mechanics['7.2-0'].evaluate(Math.PI/2,1)[0]).toBeCloseTo(0)
  expect(mechanics['7.3-0'].evaluate(Math.PI/3,2)[0]).toBeCloseTo(4)
  expect(mechanics['7.4-0'].evaluate(Math.PI/4,1)[0]).toBeCloseTo(0)
  expect(mechanics['7.5-0'].evaluate(2.5,2)[0]).toBeGreaterThan(0)
  expect(mechanics['7.5-0'].evaluate(4.5,2)[0]).toBeLessThan(0)
  expect(mechanics['7.6-0'].evaluate(1,2)[0]).toBeCloseTo(0)
  expect(mechanics['7.7-0'].evaluate(10,1)[0]).toBeCloseTo(.1,2)
  expect(mechanics['7.7-1'].evaluate(2,2)[0]).toBeCloseTo(4)
 })
})
