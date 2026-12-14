import {adjacent} from "./grid.js"
import {occupy} from "./campaign.js"

export function entryDamage(s,p) {
  if(s.land[p]==="~") return 6
  if(s.land[p]==="X" || s.fire[p]) return 3
  return 0
}

export function movementPaths(s,u) {
  const limit=u.pin?0:u.move+(u.haste?2:0)
  const open=[u.p]
  const paths=new Map([[u.p,{cost:0,path:[u.p],loss:0}]])
  while(open.length) {
    const p=open.shift()
    const route=paths.get(p)
    for(const q of adjacent(p)) {
      if("#~".includes(s.land[q]) || occupy(s,q)) continue
      const cost=route.cost+(s.land[q]==="M"?2:1)
      const loss=route.loss+entryDamage(s,q)
      const old=paths.get(q)
      if(cost>limit || loss>=u.hp) continue
      if(old && (old.loss<loss || old.loss===loss && old.cost<=cost)) continue
      paths.set(q,{cost,path:[...route.path,q],loss})
      open.push(q)
    }
  }
  return paths
}
