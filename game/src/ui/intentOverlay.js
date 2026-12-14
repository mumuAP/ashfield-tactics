import {X,Y,red,gold,ivory,box,poly,line,label,oval} from "./ink.js"
import {nextThreat} from "../rules/enemyAi.js"
import {coordinate} from "../rules/grid.js"

// Forecast the first hostile turn against the current provisional formation.
const predictions=new WeakMap()
export function readThreat(s) {
  if(!predictions.has(s)) predictions.set(s,nextThreat(s))
  return predictions.get(s)
}

export function plotThreat(c,state) {
  const plan = readThreat(state)
  if (!plan) return
  const {to,path,target,hit} = plan
  c.save()
  c.lineJoin = "round"
  if (path.length > 1) {
    const points = path.flatMap(tile => [X(tile),Y(tile)])
    c.setLineDash([8,6])
    line(c,"#5c1f32",6,...points)
    line(c,"#ff9371",3,...points)
    c.setLineDash([])
    oval(c,X(to),Y(to),10,10,"#762339",red,3)
  }
  if (hit) {
    if (hit.recipient.p !== target) {
      const link = [X(target),Y(target),X(hit.recipient.p),Y(hit.recipient.p)]
      line(c,"#4e3228",7,...link)
      line(c,gold,4,...link)
    }
    const dx = X(target) - X(to), dy = Y(target) - Y(to)
    const head = Math.hypot(dx,dy) - 29
    const tail = path.length === 1 ? 19 : 2
    c.translate(X(to),Y(to))
    c.rotate(Math.atan2(dy,dx))
    line(c,"#5f1525",9,tail,0,head-9,0)
    line(c,"#ff563f",5,tail,0,head-9,0)
    poly(c,"#ff684c","#66192c",head,0,head-16,-10,head-13,0,head-16,10)
  }
  c.restore()
}

export function showDanger(c,state) {
  const plan = readThreat(state)
  if (!plan) return
  const {foe,hit,round} = plan
  const x = X(foe.p), y = Y(foe.p)
  const future = round !== state.round
  box(c,x+14,y-34,21,21,"#a32137",future ? gold : ivory,5,2)
  label(c,future ? "›" : "!",x+24,y-24,19,ivory,"center")
  if (!hit) return
  const victim = hit.recipient
  const left = X(victim.p)-35, top = Y(victim.p)-35
  const guarded = victim.p !== plan.target
  const edge = guarded ? gold : "#a12932"
  box(c,left,top,70,70,null,edge,6,3)
  const chip = victim.pin || victim.guard || victim.haste ? left+37 : left
  box(c,chip,top,34,19,"#971d31",ivory,4)
  label(c,"−"+hit.min,chip+17,top+10,16,ivory,"center",700,32)
}

export function threatCaption(state) {
  const plan = readThreat(state)
  if (!plan) return "No hostile action"
  const {foe,round,hit,path,to} = plan
  const prefix = round > state.round ? "T"+round+"  " : ""
  const name = prefix + foe.type
  if (!hit) return name + (path.length > 1 ? " advances to " + coordinate(to) : " holds")
  const victim = hit.recipient.type
  return name + " → " + victim + "   −" + hit.min + "–" + hit.max + "   " + hit.hit + "%"
}

// Keep the popup off actors and selected tiles. The sidebar remains usable on crowded maps.
export function previewAnchor(state,tile,reserved = []) {
  const path = readThreat(state)?.path ?? []
  const protect = [tile,...reserved,...state.units.filter(u => u.hp).map(u => u.p)]
  let best = null
  for (const dy of [-76,76,0,-152,152]) {
    const y = Y(tile) + dy
    if (y < 151 || y > 703) continue
    for (const dx of [0,-76,76,-152,152,-228,228]) {
      const x = Math.max(164,Math.min(780,X(tile)+dx))
      const covers = q => Math.abs(X(q)-x) < 180 && Math.abs(Y(q)-y) < 64
      if (protect.some(covers)) continue
      const distance = Math.hypot(x-X(tile),dy)
      const penalty = distance + 90*path.filter(covers).length
      if (!best || penalty < best.penalty) best = {x,y,penalty}
    }
  }
  return best
}
