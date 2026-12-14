import {adjacent} from "./grid.js"
import {occupy} from "./campaign.js"

export function entryDamage(s,p) {
  if(s.land[p]==="~") return 6
  if(s.land[p]==="X" || s.fire[p]) return 3
  return 0
}

export function movementPaths(s,u) {
  const limit=moveAllowance(u)
  const origin={cost:0,path:[u.p],loss:0}
  const open=[origin]
  const paths=new Map([[u.p,origin]])
  const visits=new Map([[u.p,[origin]]])
  while(open.length) {
    const route=open.shift()
    const p=route.path.at(-1)
    for(const q of adjacent(p)) {
      if("#~".includes(s.land[q]) || occupy(s,q)) continue
      const cost=route.cost+(s.land[q]==="M"?2:1)
      const loss=route.loss+entryDamage(s,q)
      const old=paths.get(q)
      if(cost>limit || loss>=u.hp) continue
      // A short dangerous route may reach a distant tile that a detour cannot.
      const seen=visits.get(q) || []
      if(seen.some(r=>r.loss<=loss && r.cost<=cost)) continue
      const candidate={cost,path:[...route.path,q],loss}
      seen.push(candidate)
      visits.set(q,seen)
      if(!old || old.loss>loss || old.loss===loss && old.cost>cost) paths.set(q,candidate)
      open.push(candidate)
    }
  }
  return paths
}

export function moveAllowance(u) {
  return u.pin?0:u.move+(u.haste?2:0)
}
