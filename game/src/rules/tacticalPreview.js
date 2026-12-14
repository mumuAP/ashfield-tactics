import {currentUnit,occupy} from "./campaign.js"
import {adjacent,distance,lineOfSight} from "./grid.js"
import {damagePreview,canTarget,reach,footprint} from "./hitChance.js"
import {entryDamage} from "./pathfinding.js"

// Suggest a follow-up, without spending a move or consuming a random roll.
export function attacksAfterMove(s,destination,slot) {
  const u={...currentUnit(s),p:destination}
  const skill=u.skills[slot]
  if(skill.aim!=="enemy") return []
  const options=[]
  for(const t of s.units) {
    if(!t.hp || t.side===u.side || !canTarget(s,u,t.p,skill,true)) continue
    const f=damagePreview(s,u,t,skill)
    const lethal=f.min>=t.hp
    options.push({target:t,...f,value:f.hit*(f.min+Number(lethal)*6)})
  }
  return options.sort((a,b)=>b.value-a.value)
}

export function describeTarget(s,u,t,skill,moved) {
  const d=distance(u.p,t.p)
  if(skill.effect==="steady" && moved) return "Requires a stationary shot"
  if(skill.effect==="dash" && u.pin) return "Pinned · cannot dash"
  if(skill.aim==="open") return "Choose an empty landing tile"
  if(skill.aim==="self") return "Click the Warden to guard"
  if(skill.aim==="friend" && t.side!==u.side) return "Choose an ally"
  if(d<skill.min) return "Too close · minimum "+skill.min
  if(d>reach(s,u,skill)) return "Out of reach · distance "+d
  if(!lineOfSight(s,u.p,t.p)) return "Wall blocks sight"
  if(t.pin) return "Pinned · movement disabled"
  if(t.haste) return "Haste · 2 extra moves"
  if(t.guard) return "Guarding adjacent allies"
  return ""
}

export function pushLanding(s,attacker,victim) {
  const q=victim.p*2-attacker.p
  if(!adjacent(victim.p).includes(q) || occupy(s,q) || s.land[q]==="#") return null
  return {p:q,loss:entryDamage(s,q)}
}

export function forecastArea(s,u,p,skill) {
  const losses=new Map()
  let friendly=false
  for(const q of footprint(s,u.p,p,skill)) {
    const t=occupy(s,q)
    if(!t) continue
    const f=damagePreview(s,u,t,skill)
    const landing=skill.effect==="push"?pushLanding(s,u,t):null
    losses.set(q,f.min+(landing?.loss||0))
    if(t.side===u.side) friendly=true
  }
  return {losses,friendly}
}
