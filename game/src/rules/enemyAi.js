import {currentUnit,enemyDefeated} from "./campaign.js"
import {distance} from "./grid.js"
import {movementPaths} from "./pathfinding.js"
import {canTarget} from "./hitChance.js"
import {predictStrike} from "./tacticalPreview.js"
import {spreadFire,wound} from "./statusEffects.js"

function considerHealing(state, actor, risk, best) {
  const mend = actor.skills[1]
  for (const ally of state.units) {
    if (ally.side !== actor.side || !ally.hp || ally.id === actor.id) continue
    const gain = Math.min(mend.power,ally.max - ally.hp)
    if (gain < 7 || !canTarget(state,actor,ally.p,mend)) continue
    const score = 49 + gain + (ally.hp < 10 ? 3 : 0) - risk
    if (score > best.score) best = {to:actor.p,slot:1,target:ally.p,score}
  }
  return best
}

function attackScore(forecast, cover, risk) {
  const {recipient,min,hit} = forecast
  const objective = recipient.type === "Regent" ? 10 : 0
  const finish = min >= recipient.hp ? 12 : 0
  return 50 + min*hit/100 + cover - risk + 10/recipient.hp + finish + objective
}

export function planIntent(state, actor = currentUnit(state)) {
  if (!actor?.hp || state.result) return null
  const opponents = state.units.filter(unit => unit.side !== actor.side && unit.hp)
  const paths = movementPaths(state,actor)
  let best = {score:-Infinity,to:actor.p,slot:3}
  for (const [to,route] of paths) {
    const unit = {...actor,p:to}
    if (route.loss && actor.type === "Regent") {
      // Entry damage can unlock Crownfire before the attack is chosen.
      unit.skills = actor.skills.slice()
      wound({events:[],log:[]},unit,route.loss,"Burn")
    }
    const risk = route.loss*8 + (state.fire[to] ? 15 : 0) + route.cost/10
    if (unit.type === "Oracle") best = considerHealing(state,unit,risk,best)
    const cover = Number(state.land[to] === "F")
    for (const target of opponents) {
      const chase = -distance(to,target.p)*2 - risk
      if (chase > best.score) best = {to,slot:3,score:chase}
      for (const [slot,skill] of unit.skills.entries()) {
        if (skill.aim !== "enemy" || !canTarget(state,unit,target.p,skill,route.cost > 0)) continue
        const hit = predictStrike(state,unit,target,skill)
        const score = attackScore(hit,cover,risk)
        if (score > best.score) best = {to,slot,target:target.p,score,damage:hit.min,hit,skill}
      }
    }
  }
  return {...best,path:paths.get(best.to).path}
}

// Assume intervening allies wait. Project turn-end fire and expiring guards on a draft.
export function nextThreat(state) {
  if (state.result) return null
  const firstEnemy = (world,order) => order.find(id => world.units[id].side && world.units[id].hp)
  let world = state
  let id = firstEnemy(world,world.queue)
  const crossesRound = id === undefined
  if (crossesRound || state.units.some(unit => unit.guard)) world = structuredClone(state)
  if (crossesRound) {
    if (state.round >= 24) return null
    for (const index of world.queue) world.units[index].guard = false
    spreadFire(world)
    if (enemyDefeated(world) || !world.units.some(unit => !unit.side && unit.hp)) return null
    world.queue = world.order.filter(index => world.units[index].hp)
    world.round++
    id = firstEnemy(world,world.queue)
  }
  if (id === undefined) return null
  if (world !== state) {
    for (const index of world.queue) {
      world.units[index].guard = false
      if (index === id) break
    }
  }
  const foe = world.units[id]
  return {foe,round:world.round,...planIntent(world,foe)}
}
