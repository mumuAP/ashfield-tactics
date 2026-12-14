import {distance,direction,lineOfSight,adjacent,validTile} from "./grid.js"
import {occupy} from "./campaign.js"

export function reach(s,u,skill) {
  return skill.max+Number(s.land[u.p]==="H" && skill.max>1)
}

export function inRange(s,u,p,skill,moved=false) {
  if(!skill || !validTile(p) || (moved && skill.effect==="steady")) return false
  if(skill.effect==="dash" && (u.pin || s.land[p]==="~")) return false
  const d=distance(u.p,p)
  return d>=skill.min && d<=reach(s,u,skill) && lineOfSight(s,u.p,p)
}

export function canTarget(s,u,p,skill,moved=false) {
  if(!inRange(s,u,p,skill,moved)) return false
  const t=occupy(s,p)
  if(skill.aim==="open") return !t
  if(skill.aim==="ground") return true
  if(skill.aim==="self") return p===u.p
  if(!t) return false
  return skill.aim==="friend"?t.side===u.side:t.side!==u.side
}

export function footprint(s,origin,p,skill) {
  if(skill.effect==="blast") return [p,...adjacent(p).filter(q=>s.land[q]!=="#")]
  if(skill.effect==="line") {
    const stride=Math.abs(direction(origin,p))===1?12:1
    return [p,...adjacent(p).filter(q=>Math.abs(q-p)===stride && s.land[q]!=="#")]
  }
  return [p]
}

export function damagePreview(s,u,t,skill) {
  const forest=s.land[t.p]==="F"
  const high=s.land[u.p]==="H"
  const approach=direction(t.p,u.p)
  const flank=approach!==t.face
  const rear=approach===-t.face
  const armor=t.type==="Bulwark"?2:0
  const hit=Math.min(100,90+(high?10:0)-(forest?20:0)+(flank?5:0))
  const ambush=skill.effect==="stab" && (flank || t.pin)
  const min=Math.max(1,skill.power*(ambush?2:1)+(rear?3:flank?2:0)-armor)
  const mods=[]
  if(high) mods.push("High +10%")
  if(forest) mods.push("Forest −20%")
  if(flank) mods.push(rear?"Rear +3":"Flank +2")
  if(armor) mods.push("Armor −2")
  if(ambush) mods.push("Ambush ×2")
  if(skill.effect==="push") {
    const q=t.p*2-u.p
    if(adjacent(t.p).includes(q) && !occupy(s,q)) {
      if(s.land[q]==="~") mods.push("Water +6")
      if(s.land[q]==="X" || s.fire[q]) mods.push("Burn +3")
    }
  }
  return {hit,min,max:min+2,mods,flank,forest}
}

export function interceptingAlly(s,target) {
  return s.units.find(g=>g.guard && g.hp && g.side===target.side && distance(g.p,target.p)===1)
}
