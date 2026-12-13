/** Full azimuth, angular limits in degrees, V = 2/r. */
export function detector(angle:number,width:number,energy:number){
 const low=angle*Math.PI/180,high=(angle+width)*Math.PI/180
 const outer=1/(energy*Math.tan(low/2)),inner=1/(energy*Math.tan(high/2))
 const area=Math.PI*(outer**2-inner**2)
 const solid=2*Math.PI*(Math.cos(low)-Math.cos(high))
 return {low,high,inner,outer,area,solid,mean:area/solid}
}
