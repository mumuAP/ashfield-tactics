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
    for(const t of foes) {
      const chase=-distance(to,t.p)*2-risk
      if(chase>best.score) best={to,slot:3,score:chase}
      for(const [slot,skill] of u.skills.entries()) {
        if(skill.aim!=="enemy" || !canTarget(s,u,t.p,skill,to!==actor.p)) continue
        const f=damagePreview(s,u,t,skill)
        const cover=s.land[to]==="F"?1:0
        const score=50+f.min*f.hit/100+cover-risk+10/t.hp+(f.min>=t.hp?12:0)
        if(score>best.score) best={to,slot,target:t.p,score,damage:f.min}
      }
    }
  }
  return best
}
