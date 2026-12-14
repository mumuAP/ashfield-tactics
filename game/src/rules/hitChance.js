import {distance,direction,lineOfSight,adjacent,validTile} from "./grid.js"
import {occupy} from "./campaign.js"

export function reach(s,u,skill) {
  return skill.max+Number(s.land[u.p]==="H" && skill.max>1)
}

// Geometry is independent of allegiance. It drives the painted range even on empty tiles.
export function rangeProblem(state, actor, tile, ability, moved = false) {
  if (!validTile(tile) || !ability || !actor?.hp) return "No valid order"
  if (moved && ability.effect === "steady") return "Undo movement for Deadeye"
  if (ability.effect === "dash") {
    if (actor.pin) return "Pinned · Dash disabled"
    if (state.land[tile] === "~") return "Cannot land in water"
  }
  if (state.land[tile] === "#") return "Stone wall"
  const gap = distance(actor.p, tile)
  const limit = reach(state, actor, ability)
  if (gap < ability.min) return "Too close · minimum " + ability.min
  if (gap > limit) return "Distance " + gap + " · limit " + limit
  return lineOfSight(state, actor.p, tile) ? "" : "Wall blocks sight"
}

export function inRange(...args) {
  return !rangeProblem(...args)
}

export function targetProblem(state, actor, tile, ability, moved = false) {
  const reason = rangeProblem(state, actor, tile, ability, moved)
  if (reason) return reason
  const unit = occupy(state, tile)
  switch (ability.aim) {
    case "ground": return ""
    case "open": return unit ? "Landing tile occupied" : ""
    case "self": return tile === actor.p ? "" : "Target yourself"
    case "friend": return unit?.side === actor.side ? "" : "Choose an ally"
    case "enemy": return unit && unit.side !== actor.side ? "" : "Choose an enemy"
    default: return "Unknown ability"
  }
}

export function canTarget(...args) {
  return targetProblem(...args) === ""
}

export function footprint(s,origin,p,skill) {
  if(skill.effect==="blast") return [p,...adjacent(p).filter(q=>s.land[q]!=="#")]
  if(skill.effect==="line") {
    const stride=Math.abs(direction(origin,p))===1?12:1
    return [p,...adjacent(p).filter(q=>Math.abs(q-p)===stride && s.land[q]!=="#")]
  }
  return [p]
}

export function knockoutChance(hit,rolls,hp) {
  const lethal = rolls.filter(amount => amount >= hp)
  return Math.round(hit * lethal.length / rolls.length)
}

// Only direct damage is rolled here. Terrain applies after a surviving target moves.
export function damagePreview(state,attacker,target,skill) {
  const forest = state.land[target.p] === "F"
  const high = state.land[attacker.p] === "H"
  const approach = direction(target.p,attacker.p)
  const flank = approach !== 0 && approach !== target.face
  const rear = approach === -target.face
  const armor = target.type === "Bulwark" ? 2 : 0
  const ambush = skill.effect === "stab" && (flank || target.pin)
  const power = ambush ? skill.power*2 : skill.power
  const position = rear ? 3 : flank ? 2 : 0
  const min = Math.max(1,power+position-armor)
  const accuracy = 90 + (high ? 10 : 0) + (flank ? 5 : 0)
  const hit = Math.min(100,accuracy - (forest ? 20 : 0))
  const rolls = [min,min+1,min+2]
  const mods = []
  if (high) mods.push("High +10%")
  if (forest) mods.push("Forest −20%")
  if (flank) mods.push(rear ? "Rear +3 / +5%" : "Flank +2 / +5%")
  if (armor) mods.push("Armor −"+armor)
  if (ambush) mods.push("Ambush ×2")
  const ko = knockoutChance(hit,rolls,target.hp)
  return {hit,min,max:min+2,rolls,mods,flank,forest,ko}
}

export function interceptingAlly(s,target) {
  return s.units.find(g=>g.guard && g.hp && g.side===target.side && distance(g.p,target.p)===1)
}
