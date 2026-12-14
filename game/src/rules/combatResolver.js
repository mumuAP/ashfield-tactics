import {currentUnit,occupy,enemyDefeated} from "./campaign.js"
import {direction} from "./grid.js"
import {movementPaths,entryDamage} from "./pathfinding.js"
import {canTarget,damagePreview,footprint,interceptingAlly} from "./hitChance.js"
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
  s.events=[]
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
    const text="Miss · "+(f.forest?"Forest −20%":"Accuracy")+" · "+die+" vs "+f.hit
    s.log.unshift(text)
    s.events.push({p:target.p,text})
    return
  }
  const guard=interceptingAlly(s,target)
  const t=guard || target
  if(guard) guard.guard=false
  wound(s,t,f.min+roll(s,3)-1,guard?"Intercept":skill.name)
  if(!t.hp || guard) return
  if(skill.effect==="pin") t.pin=true
  if(skill.effect==="push") knockBack(s,u,t)
}

function cast(s,u,p,skill) {
  if(u.p!==p) u.face=direction(u.p,p)
  if(skill.effect==="dash") {
    u.p=p
    s.log.unshift("Kestrel · Dash")
    if(entryDamage(s,p)) wound(s,u,entryDamage(s,p),"Burn")
    return
  }
  if(["self","friend"].includes(skill.aim)) {
    const t=occupy(s,p)
    const before=t.hp
    if(skill.effect==="heal") t.hp=Math.min(t.max,t.hp+skill.power)
    s.events.push({p:t.p,text:skill.effect==="heal"?"+"+(t.hp-before)+" HP":skill.name})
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
  if(!s.queue.length && living(0) && !enemyDefeated(s)) {
    spreadFire(s)
    if(living(0) && !enemyDefeated(s)) {
      if(s.round===24) s.result="loss"
      else s.round++
    }
    s.queue=s.order.filter(id=>s.units[id].hp)
  }
  if(!living(0)) s.result="loss"
  else if(enemyDefeated(s)) s.result="win"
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
  const wasHasty=u.haste
  if(slot===3) s.log.unshift(u.type+" held position")
  else {
    const skill=u.skills[slot]
    if(!canTarget(s,u,target,skill,route.cost>0)) return null
    cast(s,u,target,skill)
  }
  if(wasHasty && !(u.skills[slot]?.effect==="haste" && target===u.p)) u.haste=false
  u.pin=false
  return finishTurn(s)
}
