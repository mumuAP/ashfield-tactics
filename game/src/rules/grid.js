export const tiles=Array.from({length:96},(_,i)=>i)
export const col=p=>p%12
export const validTile=p=>Number.isInteger(p) && p>=0 && p<96
export const row=p=>Math.floor(p/12)
export const distance=(a,b)=>Math.abs(col(a)-col(b))+Math.abs(row(a)-row(b))
export const adjacent=p=>[p-12,p+1,p+12,p-1].filter(q=>q>=0 && q<96 && distance(q,p)===1)

export function direction(a,b) {
  const dx=col(b)-col(a),dy=row(b)-row(a)
  return Math.abs(dx)>=Math.abs(dy)?Math.sign(dx):12*Math.sign(dy)
}

export function lineOfSight(s,a,b) {
  if(!validTile(a) || !validTile(b) || s.land[a]==="#") return false
  const dx=col(b)-col(a),dy=row(b)-row(a)
  const samples=Math.max(Math.abs(dx),Math.abs(dy))*2
  for(let i=1;i<samples;i++) {
    const p=Math.round(col(a)+dx*i/samples)+12*Math.round(row(a)+dy*i/samples)
    if(s.land[p]==="#") return false
  }
  return s.land[b]!=="#"
}

export function coordinate(tile) {
  if (!validTile(tile)) return "off board"
  return String.fromCharCode(65 + col(tile)) + (row(tile) + 1)
}

export const bearings = [1, 12, -1, -12]
export function facingName(face) {
  return ["East", "South", "West", "North"][bearings.indexOf(face)]
}

export function turnRight(face) {
  return bearings[(bearings.indexOf(face) + 1) % bearings.length]
}

export const terrain={
  ".":["Meadow","Flammable"],F:["Forest","Cover −20%"],H:["Heights","+10% hit, +1 range"],
  "~":["River","Push for 6 damage"],"=":["Bridge","Safe crossing"],
  "#":["Wall","Blocks sight"],M:["Mud","Costs 2 moves"],X:["Embers","3 on entry"]
}
