// A unit mass in uniform gravity, with two one-second arcs from 0 to z to 2.
export function junction(z:number,g:number){
 const incoming=z-g/2
 const outgoing=2-z+g/2
 const arc=(a:number,b:number)=> (b-a)**2/2-g*(a+b)/2-g*g/24
 const action=arc(0,z)+arc(z,2)
 const height=(t:number)=>{
  const [a,b,u]=t<=1?[0,z,t]:[z,2,t-1]
  return a+(b-a)*u+g*u*(1-u)/2
 }
 return {incoming,outgoing,action,height,slope:incoming-outgoing,optimal:1+g/2}
}