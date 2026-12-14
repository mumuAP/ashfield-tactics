import {adjacent} from "./grid.js"
import {occupy} from "./campaign.js"
import {pushLanding} from "./tacticalPreview.js"

export function wound(s,t,n,why) {
  t.hp=Math.max(0,t.hp-n)
  s.log.unshift(t.type+" −"+n+" · "+why+(t.hp?"":" · KO"))
  s.events.push({id:t.id,p:t.p,loss:n,text:"−"+n+" "+why})
  if(t.type==="Regent" && t.hp && !t.enraged && t.hp<=t.max/2) {
    t.enraged=true
    t.move++
    t.skills[0]={...t.skills[0],power:10,max:4,name:"Crownfire",info:"Phase II • Range and power up."}
    s.events.push({p:t.p,text:"Phase II · Crownfire"})
    s.log.unshift("Regent · Phase II · Crownfire")
  }
}

export function knockBack(s,u,t) {
  const landing=pushLanding(s,u,t)
  if(!landing) return
  t.p=landing.p
  if(s.land[t.p]==="~") delete s.fire[t.p]
  if(landing.loss) wound(s,t,landing.loss,s.land[t.p]==="~"?"Drowning":"Burn")
}

export function spreadFire(s) {
  const next={}
  for(const key of Object.keys(s.fire)) {
    const p=Number(key)
    if(s.land[p]==="~") continue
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
