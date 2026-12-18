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
 it('verifies chapter 8 Hamiltonian identities',()=>{
  // the supporting line touches sqrt(1+p^2) at p=v/sqrt(1-v^2) and lies below it elsewhere
  const v=.6,touch=v/Math.sqrt(1-v*v)
  const [g,line]=mechanics['8.1-0'].evaluate(touch,v)
  expect(line).toBeCloseTo(g)
  for(const p of [-2,0,2.5]){const [a,b]=mechanics['8.1-0'].evaluate(p,v);expect(b).toBeLessThanOrEqual(a+1e-12)}
  expect(mechanics['8.1-1'].evaluate(1,1)[0]).toBeCloseTo(mechanics['8.1-1'].evaluate(1,1)[1])
  expect(mechanics['8.2-0'].evaluate(Math.PI/2,2)[0]).toBeCloseTo(-2)
  expect(mechanics['8.2-1'].evaluate(1,1)[0]).toBe(0)
  const [euler,symplectic]=mechanics['8.3-0'].evaluate(20,.1)
  expect(euler).toBeCloseTo(1.01**200-1,6)
  expect(Math.abs(symplectic)).toBeLessThan(.06)
  expect(mechanics['8.4-0'].evaluate(0,1)[0]).toBeCloseTo(mechanics['8.4-0'].evaluate(0,1)[1])
  const [stretch,squeeze]=mechanics['8.4-1'].evaluate(2.3,1.4)
  expect(stretch*squeeze).toBeCloseTo(1,12)
  const [exact,approx]=mechanics['8.5-0'].evaluate(.01,1)
  expect(exact/approx).toBeCloseTo(1,1)
  const [a,b]=mechanics['8.5-1'].evaluate(.7,1.3)
  expect(a+b).toBe(0)
  for(const t of [1,4,9])expect(mechanics['8.6-0'].evaluate(t,0)[0]).toBeCloseTo(1,12)
  expect(mechanics['8.6-0'].evaluate(4,1)[0]).not.toBeCloseTo(1,2)
 })
 it('verifies chapter 9 canonical transformation identities',()=>{
  // the scaled ellipse keeps the area 2π for every a, and a=√2 makes it a circle of radius √2
  for(const a of [.8,1.41,2.3]){
   let area=0
   for(let i=0;i<4000;i++){const Q=-a+2*a*(i+.5)/4000;area+=2*mechanics['9.1-0'].evaluate(Q,a)[0]*2*a/4000}
   expect(area).toBeCloseTo(2*Math.PI,2)
  }
  expect(mechanics['9.1-0'].evaluate(0,Math.SQRT2)[0]).toBeCloseTo(Math.SQRT2)
  expect(mechanics['9.1-1'].evaluate(2,.5)[0]).toBe(1)
  expect(mechanics['9.2-0'].evaluate(0,2)[0]).toBe(2)
  expect(mechanics['9.2-0'].evaluate(Math.PI/2,2)[0]).toBeCloseTo(.5)
  expect(mechanics['9.2-1'].evaluate(5,1)[0]).toBe(1)
  const [q,p]=mechanics['9.3-0'].evaluate(.7,1.3)
  expect((q*q+p*p)/2).toBeCloseTo(1.3,12)
  expect(mechanics['9.3-1'].evaluate(2,1)[0]).toBe(5)
  expect(mechanics['9.4-0'].evaluate(.5,1)[0]).toBeCloseTo(1.25)
  const [exact,lin]=mechanics['9.4-1'].evaluate(.01,1)
  expect(exact-lin).toBeCloseTo(.00005,6)
  expect(mechanics['9.5-0'].evaluate(5,.2)[0]).toBeCloseTo(Math.exp(-1))
  expect(mechanics['9.5-1'].evaluate(2,1)[0]).toBe(3)
  const [V,min]=mechanics['9.6-0'].evaluate(2,2)
  expect(V).toBe(min)
  expect(mechanics['9.6-1'].evaluate(Math.PI/2,1)[0]).toBeCloseTo(Math.SQRT2)
 })
})
