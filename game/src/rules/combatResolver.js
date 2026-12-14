import {currentUnit,occupy} from "./campaign.js"
import {distance,direction} from "./grid.js"
import {movementPaths} from "./pathfinding.js"
import {canTarget,damagePreview,footprint} from "./hitChance.js"
import {wound,knockBack,spreadFire} from "./statusEffects.js"

function roll(s,sides) {
  s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0
  return 1+Math.floor(s.rng/4294967296*sides)
}

export function planMove(state,to) {
  if(state.result) return null
  const route=movementPaths(state,currentUnit(state)).get(to)
  if(!route) return null
  const s=structuredClone(state)
  const u=currentUnit(s)
  if(to!==u.p) {
    u.face=direction(route.path.at(-2),to)
    u.p=to
    if(route.loss) wound(s,u,route.loss,"Burn")
  }
  return {s,route}
}

function strike(s,u,target,skill) {
  const f=damagePreview(s,u,target,skill)
  const die=roll(s,100)
  if(die>f.hit) {
    s.log.unshift("Miss · "+(f.forest?"Forest −20%":"Accuracy")+" · "+die+" vs "+f.hit)
    return
  }
  const guard=s.units.find(g=>g.guard && g.hp && g.side===target.side && distance(g.p,target.p)===1)
  const t=guard || target
  if(guard) guard.guard=false
  wound(s,t,f.min+roll(s,3)-1,guard?"Intercept":skill.name)
  if(!t.hp || guard) return
  if(skill.effect==="pin") t.pin=true
  if(skill.effect==="push") knockBack(s,u,t)
}

function cast(s,u,p,skill) {
  if(u.p!==p) u.face=direction(u.p,p)
  if(["self","friend"].includes(skill.aim)) {
    const t=occupy(s,p)
    if(skill.effect==="heal") t.hp=Math.min(t.max,t.hp+skill.power)
    if(skill.effect==="guard") t.guard=true
    if(skill.effect==="haste") {
      t.pin=false
      t.haste=true
      delete s.fire[p]
    }
    s.log.unshift(t.type+" · "+skill.name)
    return
  }
  for(const q of footprint(s,u.p,p,skill)) {
    if(skill.aim==="ground" && s.land[q]===".") s.fire[q]=3
    const t=occupy(s,q)
    if(t) strike(s,u,t,skill)
  }
}

function finishTurn(s) {
  s.steps++
  s.queue=s.queue.slice(1).filter(id=>s.units[id].hp)
  const living=side=>s.units.some(t=>t.hp && t.side===side)
  if(!s.queue.length && living(0) && living(1)) {
    spreadFire(s)
    s.round++
    s.queue=s.order.filter(id=>s.units[id].hp)
  }
  if(!living(0) || s.round>24) s.result="loss"
  else if(!living(1)) s.result="win"
  if(!s.result) currentUnit(s).guard=false
  s.log=s.log.slice(0,50)
  return s
}

// A move is provisional until a valid skill or wait commits the turn.
export function resolveTurn(state,{to,slot,target}) {
  const plan=planMove(state,to)
  if(!plan) return null
  const {s,route}=plan
  const u=currentUnit(s)
  u.haste=false
  u.pin=false
  if(slot===3) s.log.unshift(u.type+" held position")
  else {
    const skill=u.skills[slot]
    if(!canTarget(s,u,target,skill,route.cost>0)) return null
    cast(s,u,target,skill)
  }
  return finishTurn(s)
}
