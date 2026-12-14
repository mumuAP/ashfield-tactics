import {adjacent} from "./grid.js"

export function entryDamage(s,p) {
  if(s.land[p]==="~") return 6
  if(s.land[p]==="X" || s.fire[p]) return 3
  return 0
}

function dominates(a,b) {
  return a.loss <= b.loss && a.cost <= b.cost
}

export function movementPaths(state, actor) {
  const destinations = new Map()
  if (!actor?.hp || state.result) return destinations
  const budget = moveAllowance(actor)
  const start = {cost:0,path:[actor.p],loss:0}
  destinations.set(actor.p,start)
  if (!budget) return destinations

  const blocked = new Set(state.units.filter(unit => unit.hp).map(unit => unit.p))
  const pending = [start]
  const alternatives = new Map([[actor.p,[start]]])
  for (const route of pending) {
    const tile = route.path.at(-1)
    if (route.cost === budget || !alternatives.get(tile).includes(route)) continue
    for (const dest of adjacent(tile)) {
      const ground = state.land[dest]
      if (ground === "#" || ground === "~" || blocked.has(dest)) continue
      const cost = route.cost + (ground === "M" ? 2 : 1)
      const loss = route.loss + entryDamage(state,dest)
      if (cost > budget || loss >= actor.hp) continue
      const frontier = alternatives.get(dest) ?? []
      if (frontier.some(other => dominates(other,{loss,cost}))) continue
      // The safest path to this tile may use too many points to reach the next tile.
      const step = {cost,loss,path:[...route.path,dest]}
      const survivors = frontier.filter(other => !dominates(step,other))
      survivors.push(step)
      alternatives.set(dest,survivors)
      pending.push(step)
      const best = destinations.get(dest)
      if (!best || loss < best.loss || loss === best.loss && cost < best.cost) {
        destinations.set(dest,step)
      }
    }
  }
  return destinations
}

export function moveAllowance(u) {
  return u.pin?0:u.move+(u.haste?2:0)
}
