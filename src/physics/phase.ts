// Dimensionless simple pendulum. Verlet updates preserve phase area.
export function step(q:number,p:number,h:number) {
 const half=p-h*Math.sin(q)/2
 const angle=q+h*half
 return {q:angle,p:half-h*Math.sin(angle)/2}
}
export const energy=(q:number,p:number)=>p*p/2+1-Math.cos(q)
export function orbit(E:number) {
 const turn=E>=2?Math.PI:Math.acos(1-E)
 const upper=Array.from({length:201},(_,i)=>{
  const q=turn*Math.sin((i-100)*Math.PI/200)
  return [q,Math.sqrt(Math.max(0,2*(E-1+Math.cos(q))))]
 })
 return [upper,upper.map(([q,p])=>[q,-p])]
}
