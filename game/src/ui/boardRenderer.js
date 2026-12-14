import {X,Y,ink,gold,ivory,red,aqua,box,line,label,poly,oval} from "./ink.js"
import {paintValley,drawFlame} from "./landscape.js"
import {drawChampion} from "./unitSprites.js"
import {tiles,adjacent} from "../rules/grid.js"
import {currentUnit,occupy} from "../rules/campaign.js"
import {movementPaths,entryDamage} from "../rules/pathfinding.js"
import {fireFront} from "../rules/statusEffects.js"
import {inRange,targetProblem,footprint} from "../rules/hitChance.js"
import {plotThreat,showDanger,previewAnchor} from "./intentOverlay.js"
import {walkFrame} from "./battleMotion.js"
import {attacksAfterMove,forecastArea,dangerMap} from "../rules/tacticalPreview.js"

const zones = new WeakMap()
function threats(state) {
  if (!zones.has(state)) zones.set(state, dangerMap(state))
  return zones.get(state)
}

export function inspectAction(state, ui) {
  const actor = currentUnit(state)
  const ability = actor.skills[ui.slot]
  const tile = ui.cursor
  const target = occupy(state,tile)
  const issue = targetProblem(state,actor,tile,ability,ui.moved)
  const valid = !issue
  const paths = ui.moved ? new Map() : movementPaths(state,actor)
  const route = !valid && actor.p !== tile ? paths.get(tile) : null
  const hostile = ability.aim === "enemy" || ability.aim === "ground"
  const impact = valid && hostile
    ? forecastArea(state,actor,tile,ability)
    : {contacts:[], losses:new Map(), allies:[], ignite:[], friendly:false}
  const forecast = impact.contacts.find(hit => hit.tile === tile)
  const spread = ui.danger ? fireFront(state).next : {}
  const hazard = entryDamage(state,tile)
  const lethal = valid && ability.effect === "dash" && hazard >= actor.hp
  return {
    ...impact, issue, valid, forecast, paths, route,
    p:tile, u:actor, t:target, skill:ability,
    landing:forecast?.landing,
    hazard, spread, lethal,
    exposed:ui.danger ? threats(state).get(tile) ?? [] : [],
    area:valid ? footprint(state,actor.p,tile,ability) : [],
    options:route ? attacksAfterMove(state,tile,ui.slot) : []
  }
}

function riskBadge(c,tile,count) {
  const x = X(tile)-24, y = Y(tile)+13
  box(c,x-10,y-10,20,19,"#822637","#ffbd98",4)
  label(c,count,x,y,15,ivory,"center")
}

function showExposure(c,state,spread) {
  for (const [tile,sources] of threats(state)) {
    const x = X(tile), y = Y(tile)
    const count = sources.length
    box(c,x-36,y-36,72,72,count > 1 ? "#d32c3952" : "#ff70252a")
    if (!occupy(state,tile)) riskBadge(c,tile,count)
  }
  for (const key of Object.keys(spread)) {
    if (state.fire[key]) continue
    const x = X(Number(key))+23, y = Y(Number(key))-20
    oval(c,x,y,11,11,ink,gold,2)
    drawFlame(c,x,y+6,0.32)
  }
}

function tileFrame(c,tile,color) {
  box(c,X(tile)-35,Y(tile)-35,70,70,null,ink,6,6)
  box(c,X(tile)-35,Y(tile)-35,70,70,null,color,6,3)
}

function showRoute(c, state, action) {
  const path = action.route.path
  const points = path.flatMap(tile => [X(tile),Y(tile)])
  line(c,ink,7,...points)
  line(c,ivory,3,...points)
  for (const tile of path.slice(1)) {
    const hazard = entryDamage(state,tile)
    const mud = state.land[tile] === "M"
    if (hazard || mud) {
      box(c,X(tile)-16,Y(tile)-11,32,22,ink,hazard ? red : gold,5)
      label(c,hazard ? "−"+hazard : "2",X(tile),Y(tile),16,hazard ? red : gold,"center")
    } else {
      const radius = tile === action.p ? 6 : 3
      oval(c,X(tile),Y(tile),radius,radius,ivory,ink)
    }
  }
  for (const {target} of action.options) {
    const x = X(target.p), y = Y(target.p)
    for (const dx of [-1,1]) {
      for (const dy of [-1,1]) {
        const bracket = [x+dx*18,y+dy*32,x+dx*32,y+dy*32,x+dx*32,y+dy*18]
        line(c,"#682432",7,...bracket)
        line(c,gold,4,...bracket)
      }
    }
  }
}

function drawRanges(c,s,ui,a) {
  const actor = ui.inspect ?? a.u
  const skill = ui.inspect ? actor.skills[0] : a.skill
  const spent = ui.moved && actor.id === a.u.id
  const paths = actor.id === a.u.id ? a.paths : movementPaths(s,actor)
  const support = ["self","friend","open"].includes(skill.aim)
  const edge = support ? "#acffd4" : "#ff604e"
  const range = new Set(tiles.filter(p => inRange(s,actor,p,skill,spent)))
  for (const p of tiles) {
    const x = X(p), y = Y(p)
    // A click in the overlap casts a ground spell instead of walking.
    const castHere = range.has(p) && ["open","ground"].includes(skill.aim)
    const move = paths.has(p) && !castHere
    if (move) {
      const rim = actor.side ? red : aqua
      box(c,x-36,y-36,72,72,actor.side?"#aa253964":"#007dff72",rim,3,2)
      oval(c,x,y,4,4,rim)
    }
    if (!range.has(p)) continue
    if (!move) box(c,x-37,y-37,74,74,support?"#42ff8b35":"#ff342e44")
    for (const inset of [6,13,20]) line(c,edge,3,x+34-inset,y-34,x+34,y-34+inset)
    const neighbors = adjacent(p)
    for (const [dir,dx,dy] of [[1,35,0],[-1,-35,0],[12,0,35],[-12,0,-35]]) {
      if (neighbors.includes(p+dir) && range.has(p+dir)) continue
      line(c,edge,3,x+dx-dy,y+dy-dx,x+dx+dy,y+dy+dx)
    }
  }
  tileFrame(c,actor.p,gold)
  if (ui.inspect) return
  for (const p of a.area) {
    const fill = support ? "#71ffa050" : "#ff603964"
    box(c,X(p)-34,Y(p)-34,68,68,fill,gold,5,2)
  }
  if (a.route) showRoute(c,s,a)
  if(a.landing) {
    const x=X(a.landing.p),y=Y(a.landing.p)
    box(c,x-33,y-33,66,66,"#f28c4955",gold,6,3)
    box(c,x-31,y-13,62,26,ink,null,3)
    label(c,a.landing.loss?"−"+a.landing.loss:"Push",x,y,19,gold,"center")
  }
  if (a.p !== actor.p) tileFrame(c,a.p,a.lethal ? red : ivory)
  for (const ally of a.allies) tileFrame(c,ally.p,red)
}

function vitality(c, unit, color, loss, gain) {
  const pixels = 52 / unit.max
  const width = unit.hp * pixels
  box(c,-28,24,56,10,ink,null,4)
  box(c,-26,26,width,6,color,null,2)
  if (loss) {
    const spent = Math.min(width, loss*pixels)
    box(c,-26+width-spent,26,spent,6,ivory)
  }
  if (gain) {
    const restored = Math.min(52-width, gain*pixels)
    box(c,-26+width,26,restored,6,"#7dffad")
  }
  for (let hp=5; hp<unit.max; hp+=5) {
    box(c,-26+pixels*hp,26,1,6,"#13263d88")
  }
}

function drawCounter(c, unit, preview, ui) {
  const stamp = performance.now()
  const location = walkFrame(ui.walk,unit.id,stamp)
  const color = unit.side ? "#ff6259" : "#53deff"
  c.save()
  c.translate(location?.x ?? X(unit.p), location?.y ?? Y(unit.p))
  oval(c,0,16,30,11,"#17232c90")
  if (unit.side) poly(c,"#5f202b",color,-30,13,0,2,30,13,0,27)
  else oval(c,0,14,27,10,"#14466e",color,3)
  c.save()
  if (!ui.reduced && ui.effects.some(e => e.id === unit.id && stamp-e.start < 130)) {
    c.filter = "brightness(5)"
  }
  drawChampion(c,unit,0,-3,1,true)
  c.restore()
  const healing = preview?.valid && preview.skill.effect === "heal" && preview.t === unit
  vitality(c,unit,color,preview?.losses.get(unit.p),healing ? preview.skill.power : 0)
  const marks = [unit.pin && "PIN",unit.guard && "DEF",unit.haste && "+2"].filter(Boolean)
  if (marks.length) {
    const width = Math.min(62, 9 + marks.join(" ").length*7)
    box(c,-33,-32,width,18,ink,gold,4)
    label(c,marks.join(" "),-33+width/2,-23,13,gold,"center",700,width-4)
  }
  const rotation = {1:0,12:1,"-1":2,"-12":3}[unit.face]
  c.rotate(rotation*Math.PI/2)
  poly(c,preview?.u === unit ? gold : ivory,ink,37,0,29,-6,29,6)
  c.restore()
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
  if (a && !a.u.side) {
    drawRanges(c,s,ui,a)
    if (ui.danger && !ui.inspect) showExposure(c,s,a.spread)
  }
  for(const key in s.fire) {
    const q=Number(key)
    drawFlame(c,X(q)-16,Y(q)+21,0.8)
    drawFlame(c,X(q)+10,Y(q)+20,1.3)
  }
  if(a) plotThreat(c,s)
  for (const unit of s.units) {
    if (!unit.hp) continue
    drawCounter(c,unit,ui.inspect ? null : a,ui)
    if (!a || !ui.danger || ui.inspect || unit.side || ui.walk?.id === unit.id) continue
    const count = threats(s).get(unit.p)?.length
    if (count) riskBadge(c,unit.p,count)
  }
  if(a) showDanger(c,s)
  if(!a || a.u.side || !a.forecast || ui.inspect) return
  const anchor = previewAnchor(s,a.p,a.landing ? [...a.area,a.landing.p] : a.area)
  if (!anchor) return
  const {x,y} = anchor
  box(c,x-144,y-27,288,54,ink,gold,6,2)
  label(c,"Damage "+a.forecast.min+"–"+a.forecast.max+"   •   Hit "+a.forecast.hit+"%",x,y-9,21,ivory,"center")
  label(c,a.friendly?"Friendly fire":a.forecast.mods.join("  ·  ") || "Clear shot",x,y+13,18,gold,"center",600,278)
}
