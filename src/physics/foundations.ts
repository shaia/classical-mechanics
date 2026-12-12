export const radians = (degrees:number) => degrees*Math.PI/180
export const rate = (v:number) => 4*v+1
export const quadratic = (angle:number) => 2+Math.sin(2*radians(angle))
export const oscillator = (t:number) => ({q: Math.cos(2*t), v:-2*Math.sin(2*t)})
export const trial = (t:number, a:number) => t+a*t*(1-t)
export const action = (a:number) => 0.5+a*a/6
export const rodSpeed = (r:number) => Math.hypot(3,2*r)
export const projection = (degrees:number) => 5*Math.cos(radians(degrees))
export const acceleration = (m:number) => 10*(m-2)/(m+2)
export function arms(angle:number){
  const a = radians(angle)
  return [Math.sin(a),Math.cos(a)]
}
export function rolling(theta:number){
  return {distance:2*theta, rimX:2*(theta-Math.sin(theta)), rimY:2*(1-Math.cos(theta))}
}

// Sine trial path with fixed endpoints, in units m = omega = 1.
export function modeAction(halfPeriods:number,n:number,amplitude:number){
 const duration=halfPeriods*Math.PI
 const potential=amplitude**2*duration/4
 const kinetic=potential*(n/halfPeriods)**2
 return {kinetic,potential,difference:kinetic-potential}
}
