import {currentUnit,occupy,enemyDefeated} from "./campaign.js"
import {bearings, coordinate, direction, facingName, validTile} from "./grid.js"
import {movementPaths,entryDamage} from "./pathfinding.js"
import {canTarget,damagePreview,footprint,interceptingAlly} from "./hitChance.js"
import {wound,knockBack,spreadFire} from "./statusEffects.js"

function roll(s,sides) {
  s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0
  return 1+Math.floor(s.rng/4294967296*sides)
}

export function planMove(state, destination, facing) {
  if (state.result || !validTile(destination)) return null
  if (facing !== undefined && !bearings.includes(facing)) return null
  const original = currentUnit(state)
  if (!original?.hp) return null
  const route = movementPaths(state, original).get(destination)
  if (!route) return null

  const draft = structuredClone(state)
  draft.events = []
  const actor = currentUnit(draft)
  if (route.cost > 0) {
    actor.p = destination
    actor.face = direction(route.path.at(-2), destination)
    if (route.loss) wound(draft, actor, route.loss, "Burn")
  }
  if (facing !== undefined) actor.face = facing
  return { s: draft, route }
}

function strike(state, attacker, intended, ability) {
  const estimate = damagePreview(state, attacker, intended, ability)
  const offensive = !attacker.side && intended.side
  const die = roll(state, 100)
  if (offensive) state.totals.attempts++
  if (die > estimate.hit) {
    const cause = estimate.forest ? "Forest −20%" : "Accuracy"
    const text = ["Miss", cause, die + " vs " + estimate.hit,coordinate(intended.p)].join(" · ")
    state.log.unshift(text)
    state.events.push({ p: intended.p, text })
    return
  }
  if (offensive) {
    state.totals.hits++
    if (estimate.flank) state.totals.flanks++
  }
  const guard = interceptingAlly(state, intended)
  const recipient = guard ?? intended
  if (guard) {
    guard.guard = false
    if (!guard.side) state.totals.intercepts++
  }
  const amount = estimate.min + roll(state, 3) - 1
  wound(state, recipient, amount, guard ? "Intercept" : ability.name)
  if (guard || !recipient.hp) return
  if (ability.effect === "pin") {
    recipient.pin = true
    state.log.unshift(recipient.type + " pinned at " + coordinate(recipient.p))
    state.events.push({p:recipient.p,text:"Pinned · Move 0"})
  }
  if (ability.effect === "push") {
    const start = recipient.p
    knockBack(state, attacker, recipient)
    if (start !== recipient.p && offensive) state.totals.pushes++
  }
}

function cast(s,u,p,skill) {
  if(u.p!==p) u.face=direction(u.p,p)
  if (skill.effect === "dash") {
    const origin = coordinate(u.p)
    u.p = p
    s.log.unshift(u.type + " dashed · " + origin + " → " + coordinate(p))
    const loss = entryDamage(s,p)
    if (loss) wound(s,u,loss,"Burn")
    else s.events.push({p,text:"Dash · " + coordinate(p)})
    return
  }
  if (skill.aim === "self" || skill.aim === "friend") {
    const ally = occupy(s, p)
    const changes = []
    if (skill.effect === "heal") {
      const restored = Math.min(ally.max - ally.hp, skill.power)
      ally.hp += restored
      s.totals.restored += restored
      changes.push("+" + restored + " HP")
    }
    if (skill.effect === "guard") {
      ally.guard = true
      changes.push("Guard ready")
    }
    if (skill.effect === "haste") {
      if (ally.pin) changes.push("Freed")
      if (s.fire[p]) changes.push("Doused")
      ally.pin = false
      ally.haste = true
      delete s.fire[p]
      changes.push("+2 move")
    }
    const text = changes.join(" · ")
    s.events.push({ p, text })
    s.log.unshift(ally.type + " · " + text)
    return
  }
  const ignited = []
  let targets = 0
  for (const tile of footprint(s,u.p,p,skill)) {
    if (skill.aim === "ground" && s.land[tile] === ".") {
      s.fire[tile] = 3
      ignited.push(coordinate(tile))
    }
    const unit = occupy(s,tile)
    if (unit) {
      strike(s,u,unit,skill)
      targets++
    }
  }
  if (skill.aim === "ground") {
    const report = ignited.length ? "Fire · " + ignited.join(" ") : "No grass ignited"
    if (ignited.length || !targets) s.log.unshift(report)
    if (!targets) s.events.push({p,text:report})
  }
}

function objective(state) {
  if (!state.units.some(unit => !unit.side && unit.hp)) {
    state.defeatReason = "The patrol fell"
    return "loss"
  }
  return enemyDefeated(state) ? "win" : null
}

function finishTurn(state) {
  const alive = id => state.units[id].hp > 0
  state.steps++
  state.queue = state.queue.slice(1).filter(alive)
  state.result = objective(state)
  if (!state.result && !state.queue.length) {
    spreadFire(state)
    state.result = objective(state)
    if (!state.result && state.round >= 24) {
      state.defeatReason = "Nightfall"
      state.result = "loss"
    }
    if (!state.result) {
      state.round++
      state.queue = state.order.filter(alive)
      state.log.unshift("Turn " + state.round + " begins")
    }
  }
  if (state.result) state.queue = []
  else currentUnit(state).guard = false
  state.log.length = Math.min(60, state.log.length)
  return state
}

// A move is provisional until a valid skill or wait commits the turn.
export function resolveTurn(state, order) {
  if (!Number.isInteger(order?.slot) || order.slot < 0 || order.slot > 3) return null
  const prepared = planMove(state, order.to, order.face)
  if (!prepared) return null
  const { s: draft, route } = prepared
  const actor = currentUnit(draft)
  const skill = actor.skills[order.slot]
  actor.haste = false
  if (order.slot === 3) {
    draft.log.unshift(actor.type + " held " + coordinate(actor.p) + " · " + facingName(actor.face))
  } else {
    if (!canTarget(draft, actor, order.target, skill, route.cost > 0)) return null
    cast(draft, actor, order.target, skill)
  }
  actor.pin = false
  return finishTurn(draft)
}
