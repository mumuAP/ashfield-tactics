import {currentUnit} from "./campaign.js"
import {distance} from "./grid.js"
import {movementPaths} from "./pathfinding.js"
import {damagePreview,canTarget} from "./hitChance.js"

export function planIntent(s,actor=currentUnit(s)) {
  const foes=s.units.filter(t=>t.side!==actor.side && t.hp)
  let best={score:-Infinity,to:actor.p,slot:3}
  for(const [to,route] of movementPaths(s,actor)) {
    const u={...actor,p:to}
    const risk=route.loss*8+(s.fire[to]?15:0)+route.cost*0.1
    if(actor.type==="Oracle") {
      for(const ally of s.units) {
        if(ally.side || !ally.hp || ally.id===actor.id) continue
        const heal=Math.min(9,ally.max-ally.hp)
        const score=49+heal+(ally.hp<10?3:0)-risk
        if(heal>=7 && score>best.score && canTarget(s,u,ally.p,u.skills[1])) {
          best={to,slot:1,target:ally.p,score}
        }
      }
    }
    for(const t of foes) {
      const chase=-distance(to,t.p)*2-risk
      if(chase>best.score) best={to,slot:3,score:chase}
      for(const [slot,skill] of u.skills.entries()) {
        if(skill.aim!=="enemy" || !canTarget(s,u,t.p,skill,to!==actor.p)) continue
        const f=damagePreview(s,u,t,skill)
        const cover=s.land[to]==="F"?1:0
        const priority=t.type==="Regent"?10:0
        const score=50+f.min*f.hit/100+cover-risk+10/t.hp+(f.min>=t.hp?12:0)+priority
        if(score>best.score) best={to,slot,target:t.p,score,damage:f.min}
      }
    }
  }
  return best
}

export function nextThreat(s) {
  if(s.result) return null
  const order=s.round===24?s.queue:[...s.queue,...s.order]
  const foe=order.map(i=>s.units[i]).find(u=>u.side && u.hp)
  if(!foe) return null
  const action=planIntent(s,foe)
  return {foe,...action,path:movementPaths(s,foe).get(action.to).path}
}
