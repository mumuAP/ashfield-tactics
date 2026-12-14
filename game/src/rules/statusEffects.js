import {adjacent,coordinate} from "./grid.js"
import {occupy} from "./campaign.js"
import {pushLanding} from "./tacticalPreview.js"

function crownfire(state, boss) {
  boss.enraged = true
  boss.move += 1
  boss.skills[0] = {
    ...boss.skills[0], name:"Crownfire", power:10, max:4,
    info:"Phase II · Move +1, power +3, range +1."
  }
  state.events.push({p:boss.p,text:"Phase II · Crownfire"})
  state.log.unshift("Crownfire · Move +1 · Power +3 · Range +1")
}

export function wound(state, unit, amount, cause) {
  const loss = Math.min(unit.hp, amount)
  if (!(loss > 0)) return 0
  unit.hp -= loss
  const outcome = unit.hp ? "" : " · KO"
  const location = unit.type + " " + coordinate(unit.p)
  state.log.unshift(location + " −" + loss + " · " + cause + outcome)
  state.events.push({
    id:unit.id, p:unit.p, loss, text:"−" + loss + " " + cause + outcome
  })
  if (unit.type === "Regent" && unit.hp && !unit.enraged && unit.hp <= unit.max/2) {
    crownfire(state,unit)
  }
  return loss
}

export function knockBack(state, attacker, unit) {
  const landing = pushLanding(state,attacker,unit)
  if (!landing) {
    state.events.push({p:unit.p,text:"Push blocked"})
    return
  }
  const origin = coordinate(unit.p)
  unit.p = landing.p
  const water = state.land[unit.p] === "~"
  if (water) delete state.fire[unit.p]
  const route = origin + " → " + coordinate(unit.p)
  state.log.unshift(unit.type + " pushed · " + route)
  if (landing.loss) wound(state,unit,landing.loss,water ? "Drowning" : "Burn")
  else state.events.push({p:unit.p,text:"Push " + route})
}

// Existing flames tick first. New grass fires never cascade within the same turn.
export function fireFront(state) {
  const burning = []
  const next = {}
  for (const [key, turns] of Object.entries(state.fire)) {
    const tile = Number(key)
    if (state.land[tile] === "~" || turns < 1) continue
    burning.push(tile)
    if (turns === 1) continue
    for (const dest of [tile,...adjacent(tile)]) {
      if (tile !== dest && state.land[dest] !== ".") continue
      next[dest] = Math.max(next[dest] ?? 0,turns-1)
    }
  }
  return {burning,next}
}

export function spreadFire(state) {
  const {burning,next} = fireFront(state)
  for (const tile of burning) {
    const victim = occupy(state,tile)
    if (victim) wound(state,victim,3,"Wildfire")
  }
  state.fire = next
}
