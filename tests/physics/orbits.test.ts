import {describe,expect,it} from 'vitest'
import {mechanics} from '../../src/physics/mechanics'
import {detector} from '../../src/physics/detector'

describe('energy and orbit experiments',()=>{
 it('matches the two quadratures at the simple root and uses the logarithmic limit',()=>{
  const f=mechanics['4.2-1'].evaluate
  for(const x of [.001,.03,.5,1]){
   const [a,b]=f(x,.5)
   expect(a).toBeCloseTo(b,11)
   expect(f(x,1)[0]).toBeCloseTo(-Math.log(x),11)
  }
 })
 it('preserves the separatrix energy at every selected time',()=>{
  for(const w of [.5,1,2])for(const t of [-6,-1,0,1,6]){
   const [q,v]=mechanics['4.4-1'].evaluate(t,w)
   expect(v*v/2+w*w*(1-Math.cos(q))).toBeCloseTo(2*w*w,10)
  }
 })
 it('reproduces the Kepler ellipse and the derivative of its clock',()=>{
  for(const e of [0,.3,.9])for(const u of [-3,-1,0,1,3]){
   const f=mechanics['5.3-1'].evaluate
   const q=Math.atan2(Math.sqrt(1-e*e)*Math.sin(u),Math.cos(u)-e)
   const [r]=mechanics['5.3-0'].evaluate(q,e)
   expect(r).toBeCloseTo((f(u+1e-5,e)[0]-f(u-1e-5,e)[0])/2e-5,8)
  }
 })
 it('relates the measured deflection to the two closest distances',()=>{
  for(const b of [.01,1,5])for(const a of [.1,1,2]){
   const [r,s]=mechanics['5.5-0'].evaluate(b,a)
   const [q]=mechanics['5.5-1'].evaluate(b,a)
   expect(r*s).toBeCloseTo(b*b,10)
   expect(a/Math.tan(q/2)).toBeCloseTo(b,10)
  }
 })
 it('integrates the angular density over the detector window',()=>{
  for(const e of [.5,1,2,4]){
   const {area,low,high,mean}=detector(60,30,e)
   const f=mechanics['5.6-1'].evaluate
   expect(area).toBeCloseTo(f(low,e)[0]-f(high,e)[0],10)
   expect(mean).toBeCloseTo(2/e**2,10)
   expect(detector(60,.0001,e).mean).toBeCloseTo(mechanics['5.6-0'].evaluate(low,1/e)[0],3)
  }
 })
})
