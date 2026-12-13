import {it,expect} from 'vitest'
import {junction} from '../../src/physics/junction'

for(const g of [0,1.3,2,4])it('matches one-sided momenta and action slopes at gravity '+g,()=>{
 for(const z of [0,1.1,3,4]){
  const j=junction(z,g),h=1e-5
  expect(j.height(0)).toBe(0)
  expect(j.height(1)).toBe(z)
  expect(j.height(2)).toBeCloseTo(2)
  expect((z-j.height(1-h))/h).toBeCloseTo(j.incoming,4)
  expect((j.height(1+h)-z)/h).toBeCloseTo(j.outgoing,4)
  expect((junction(z+h,g).action-junction(z-h,g).action)/(2*h)).toBeCloseTo(j.slope,7)
  expect(junction(j.optimal,g).slope).toBeCloseTo(0)
  expect(j.action-junction(j.optimal,g).action).toBeCloseTo((z-j.optimal)**2)
 }
})