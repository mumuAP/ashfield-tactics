import {currentUnit,occupy} from "./campaign.js"
import {adjacent, tiles, distance} from "./grid.js"
import {damagePreview,canTarget,footprint,inRange,interceptingAlly,knockoutChance} from "./hitChance.js"
import {entryDamage, movementPaths} from "./pathfinding.js"

// Suggest a follow-up, without spending a move or consuming a random roll.
export function attacksAfterMove(state, destination, slot) {
  const actor = { ...currentUnit(state), p: destination }
  const moved = {...state,units:state.units.with(actor.id,actor)}
  const ability = actor.skills[slot]
  if (ability?.aim !== "enemy") return []
  const options = []
  for (const target of state.units) {
    if (!target.hp || target.side === actor.side) continue
    if (!canTarget(moved, actor, target.p, ability, true)) continue
    const prediction = predictStrike(moved, actor, target, ability)
    options.push({ target, ...prediction })
  }
  return options.sort((a, b) => b.ko - a.ko || b.hit * b.min - a.hit * a.min)
}

export function predictStrike(state, actor, target, ability) {
  const base = damagePreview(state, actor, target, ability)
  const guard = interceptingAlly(state, target)
  const recipient = guard ?? target
  const pushing = ability.effect === "push" && !guard
  const landing = pushing && base.min < target.hp ? pushLanding(state, actor, target) : null
  const hazard = landing?.loss ?? 0
  const rolls = base.rolls.map(value => value < recipient.hp ? value+hazard : value)
  const min = Math.min(...rolls)
  const max = Math.max(...rolls)
  const ko = knockoutChance(base.hit,rolls,recipient.hp)
  const mods = [...base.mods]
  if (hazard) mods.push(state.land[landing.p] === "~" ? "Water +6" : "Burn +3")
  const effects = []
  if (guard) effects.push("Intercepted by " + guard.type)
  if (pushing && !landing && base.min < target.hp) effects.push("Push blocked")
  if (landing) {
    const conditional = base.max >= target.hp
    effects.push(conditional ? "Push if alive" : hazard ? "Includes " + hazard + " terrain" : "Push 1 tile")
  }
  if (ability.effect === "pin" && !guard) effects.push("Pins movement")
  if (ko) effects.push(ko + "% KO")
  return { ...base, rolls, min, max, ko, landing, recipient, effects, mods }
}

// Each source counts once per destination even when it has several firing positions.
// This map is a worst-case envelope. The arrow still shows the actual AI decision.
export function dangerMap(state, only = null) {
  const danger = new Map()
  const enemies = state.units.filter(unit => unit.side && unit.hp && (!only || only.id === unit.id))
  for (const enemy of enemies) {
    const covered = new Set()
    const attack = enemy.skills[0]
    for (const origin of movementPaths(state, enemy).keys()) {
      const mobile = { ...enemy, p: origin }
      for (const tile of tiles) {
        if (covered.has(tile) || distance(tile, origin) > attack.max + 1) continue
        if (!inRange(state, mobile, tile, attack)) continue
        covered.add(tile)
        const sources = danger.get(tile) ?? []
        sources.push(enemy)
        danger.set(tile, sources)
      }
    }
  }
  return danger
}

export function pushLanding(s,attacker,victim) {
  const q=victim.p*2-attacker.p
  if(!adjacent(victim.p).includes(q) || occupy(s,q) || s.land[q]==="#") return null
  return {p:q,loss:entryDamage(s,q)}
}

export function forecastArea(state, actor, center, ability) {
  const losses = new Map()
  const contacts = []
  const allies = []
  const ignite = []
  // White HP segments depict the minimum roll on each hit. A guard can only intercept once.
  const draft = {...state,units:state.units.slice()}
  for (const tile of footprint(state, actor.p, center, ability)) {
    if (ability.aim === "ground" && state.land[tile] === ".") ignite.push(tile)
    const target = occupy(draft, tile)
    if (!target) continue
    const hit = predictStrike(draft, actor, target, ability)
    const unit = hit.recipient
    draft.units[unit.id] = {
      ...unit, hp:Math.max(0,unit.hp-hit.min),
      guard:unit.id === target.id && unit.guard
    }
    const key = hit.recipient.p
    losses.set(key, (losses.get(key) ?? 0) + hit.min)
    contacts.push({ tile, target, ...hit })
    if (actor.side === target.side) allies.push(target)
  }
  return { losses, contacts, allies, ignite, friendly: allies.length > 0 }
}
