import {expect,it} from 'vitest'
import {energy,step,orbit} from '../../src/physics/phase'
for(const e of [0.2,1,2,3,4]){
 it('constant energy contours '+e,()=>{
  for(const branch of orbit(e))for(const [q,p] of branch)expect(energy(q,p)).toBeCloseTo(e,10)
 })
 it('bounded integration error '+e,()=>{
  let z={q:0,p:Math.sqrt(2*e)},error=0
  for(let i=0;i<5000;i++){
   z=step(z.q,z.p,.02)
   error=Math.max(error,Math.abs(energy(z.q,z.p)-e))
  }
  expect(error).toBeLessThan(.001)
 })
}
