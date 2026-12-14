import {adjacent} from "./grid.js"
import {occupy} from "./campaign.js"
import {entryDamage} from "./pathfinding.js"

export function wound(s,t,n,why) {
  t.hp=Math.max(0,t.hp-n)
  s.log.unshift(t.type+" −"+n+" · "+(t.hp?why:"Fallen"))
}

export function knockBack(s,u,t) {
  const q=2*t.p-u.p
  if(!adjacent(t.p).includes(q) || occupy(s,q) || s.land[q]==="#") return
  t.p=q
  const loss=entryDamage(s,q)
  if(loss) wound(s,t,loss,s.land[q]==="~"?"Drowning":"Burn")
}

export function spreadFire(s) {
  const next={}
  for(const key of Object.keys(s.fire)) {
    const p=Number(key)
    const ticks=s.fire[p]
    const t=occupy(s,p)
    if(t) wound(s,t,3,"Wildfire")
    if(ticks>1) {
      next[p]=Math.max(next[p]||0,ticks-1)
      for(const q of adjacent(p)) {
        if(s.land[q]===".") next[q]=Math.max(next[q]||0,ticks-1)
      }
    }
  }
  s.fire=next
}
