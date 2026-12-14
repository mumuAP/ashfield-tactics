import {X,Y,ink,gold,ivory,red,aqua,box,line,label,poly,oval} from "./ink.js"
import {paintValley,drawFlame} from "./landscape.js"
import {drawChampion} from "./unitSprites.js"
import {tiles,adjacent} from "../rules/grid.js"
import {currentUnit,occupy} from "../rules/campaign.js"
import {movementPaths} from "../rules/pathfinding.js"
import {inRange,canTarget,damagePreview,footprint} from "../rules/hitChance.js"

export function inspectAction(s,ui) {
  const u=currentUnit(s)
  const skill=u.skills[ui.slot]
  const p=ui.cursor
  const paths=ui.moved?new Map():movementPaths(s,u)
  const route=p!==u.p && paths.get(p)
  const valid=canTarget(s,u,p,skill,ui.moved)
  const area=valid?footprint(s,u.p,p,skill):[]
  const t=occupy(s,p)
  const forecast=t && valid && ["ground","enemy"].includes(skill.aim)?damagePreview(s,u,t,skill):null
  return {u,skill,p,paths,route,valid,area,t,forecast}
}

function drawRanges(c,s,ui,a) {
  const attack=new Set(tiles.filter(q=>inRange(s,a.u,q,a.skill,ui.moved)))
  for(const q of tiles) {
    const x=X(q),y=Y(q)
    if(a.paths.has(q)) {
      box(c,x-36,y-36,72,72,"#007dff72","#97efff",3,2)
      oval(c,x,y,4,4,"#a6f6ff")
    }
    if(attack.has(q)) {
      if(!a.paths.has(q)) box(c,x-37,y-37,74,74,"#ff342e35")
      for(const d of [6,13,20]) line(c,"#ff7461",3,x+34-d,y-34,x+34,y-34+d)
      for(const d of [-1,1,-12,12]) {
        if(adjacent(q).includes(q+d) && attack.has(q+d)) continue
        const dx=Math.sign(d)*(Math.abs(d)===1?35:0)
        const dy=Math.sign(d)*(Math.abs(d)===12?35:0)
        line(c,"#ff5e53",3,x+dx-dy,y+dy-dx,x+dx+dy,y+dy+dx)
      }
    }
    if(a.area.includes(q)) box(c,x-36,y-36,72,72,"#ff603964",gold,4,2)
    if(s.fire[q]) {
      drawFlame(c,x-16,y+21,0.8)
      drawFlame(c,x+10,y+20,1.3)
    }
  }
  if(a.route && !a.valid) {
    const points=a.route.path.flatMap(q=>[X(q),Y(q)])
    line(c,ink,7,...points)
    line(c,ivory,3,...points)
  }
  for(const q of [a.u.p,a.p]) {
    const color=q===a.u.p?gold:ivory
    box(c,X(q)-35,Y(q)-35,70,70,null,ink,5,6)
    box(c,X(q)-35,Y(q)-35,70,70,null,color,5,4)
  }
}

function drawCounter(c,u,damage) {
  const x=X(u.p),y=Y(u.p)
  const color=u.side?"#ff6259":"#53deff"
  oval(c,x,y+16,30,11,"#17232c90")
  if(u.side) poly(c,"#5f202b",color,x-30,y+13,x,y+2,x+30,y+13,x,y+27)
  else oval(c,x,y+14,27,10,"#14466e",color,3)
  drawChampion(c,u,x,y-3)
  c.save()
  c.translate(x,y)
  c.rotate(Math.sign(u.face)*(Math.abs(u.face)===1?0:Math.PI/2)+(u.face===-1?Math.PI:0))
  poly(c,ivory,ink,36,0,29,-5,29,5)
  c.restore()
  box(c,x-28,y+24,56,10,ink,null,4)
  const w=52*u.hp/u.max
  box(c,x-26,y+26,w,6,color,null,2)
  if(damage) {
    const lost=Math.min(w,52*damage/u.max)
    box(c,x-26+w-lost,y+26,lost,6,ivory)
  }
  if(u.pin || u.guard || u.haste) {
    box(c,x-33,y-32,34,18,ink,gold,4)
    label(c,u.pin?"PIN":u.guard?"DEF":"+2",x-16,y-23,13,gold,"center")
  }
}

let cached,land
export function renderBoard(c,s,ui,a) {
  if(!cached || land!==s.land) {
    cached=document.createElement("canvas")
    cached.width=940
    cached.height=740
    paintValley(cached.getContext("2d"),s)
    land=s.land
  }
  c.drawImage(cached,0,0)
  box(c,14,121,916,612,null,"#cfa467",2,2)
  if(!s.result && !a.u.side) drawRanges(c,s,ui,a)
  for(const u of s.units) {
    if(u.hp) drawCounter(c,u,a?.t===u?a.forecast?.min:0)
  }
  if(!a || a.u.side || !a.forecast) return
  const x=Math.max(165,Math.min(780,X(a.p)))
  const y=Y(a.p)+(Y(a.p)>235?-72:72)
  box(c,x-144,y-27,288,54,ink,gold,6,2)
  label(c,"Damage "+a.forecast.min+"–"+a.forecast.max+"   •   Hit "+a.forecast.hit+"%",x,y-9,21,ivory,"center")
  label(c,a.forecast.mods.join("  ·  ") || "Clear shot",x,y+13,16,gold,"center",600,278)
}
