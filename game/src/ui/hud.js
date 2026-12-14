import {ink,ivory,pale,aqua,red,gold,box,label,line,banner,poly,oval} from "./ink.js"
import {drawChampion} from "./unitSprites.js"
import {chapters,currentUnit,timeline} from "../rules/campaign.js"
import {threatCaption,readThreat} from "./intentOverlay.js"
import {moveAllowance} from "../rules/pathfinding.js"
import {terrain, coordinate, facingName, distance} from "../rules/grid.js"
import {reach} from "../rules/hitChance.js"

function initiativeBar(c,s,ui) {
  box(c,0,0,1280,80,"#152936")
  poly(c,"#d07a3c",gold,18,48,27,23,31,35,42,9,56,42,39,66)
  poly(c,ivory,null,31,50,41,29,47,47,39,61)
  banner(c,"ASHFIELD",66,32,30,gold)
  label(c,"THE CINDER MARCH",68,58,15,pale)
  label(c,"TURN",281,24,16,pale,"center")
  banner(c,String(s.round).padStart(2,"0"),281,53,32,ivory,"center")
  const upcoming = timeline(s)
  upcoming.forEach(({actor, round}, i) => {
    const left = 330 + 77 * i
    const side = actor.side ? red : aqua
    const focus = actor.id === ui.inspect?.id
    const border = focus ? ivory : i === 0 ? gold : side
    const newRound = i && round !== upcoming[i-1].round
    box(c,left,8,66,64,actor.side ? "#532d36" : "#20455b",border,6,focus || !i ? 3 : 1)
    if (newRound) line(c,gold,3,left-5,14,left-5,66)
    drawChampion(c,actor,left+33,42,0.86)
    box(c,left+2,10,18,18,ink,null,4)
    label(c,i+1,left+11,19,14,border,"center")
    box(c,left+7,64,52,5,ink,null,2)
    box(c,left+7,64,52*actor.hp/actor.max,5,side,null,2)
  })
  label(c,"CHAPTER "+(s.level+1)+" / "+chapters.length,960,25,17,gold)
  banner(c,chapters[s.level].title,959,54,27,ivory)
  box(c,1210,17,48,45,ink,"#647581",5)
  label(c,"H",1234,33,21,ivory,"center")
  label(c,"HELP",1234,52,12,pale,"center")
  line(c,"#476170",0.8,0,80,1280,80)
  const n=s.units.filter(u=>u.side && u.hp).length
  const boss=s.units.find(u=>u.type==="Regent")
  if(boss) {
    label(c,"◆  Slay the Regent",17,100,20,gold)
    label(c,boss.enraged?"PHASE II":"PHASE I",213,100,18,red)
    box(c,307,89,313,22,"#512435","#b76a64",5)
    box(c,309,91,309*boss.hp/boss.max,18,"#c83b3f",null,4)
    label(c,"REGENT   "+boss.hp+" / "+boss.max,465,100,16,ivory,"center")
  } else {
    label(c,"◆  Defeat all enemies",17,100,20,gold)
    label(c,n+" remaining",238,100,18,red)
    label(c,"TURN ORDER   ›",493,100,18,pale,"center")
  }
  const enemy = currentUnit(s)?.side
  if (!s.result && !enemy) {
    box(c,636,85,142,30,ui.danger?"#832c37":"#253946",ui.danger?red:"#526777",5)
    label(c,ui.danger?"T   Hide risk":"T   Danger",707,100,17,ui.danger?ivory:pale,"center")
  }
  const phase = s.result ? "COMPLETE" : enemy ? "ENEMY ACTS" : ui.inspect ? "INSPECT" : "YOUR TURN"
  label(c,phase,925,100,18,enemy?red:aqua,"right")
}

function drawSkillMark(c,k,x,y,tint) {
  c.save()
  c.translate(x,y)
  c.lineJoin="round"
  c.lineCap="round"
  const type=k.effect
  if(k.name==="Wait") {
    line(c,tint,2,-8,-10,8,-10,-6,8,6,8,-8,-10)
    line(c,tint,2,-9,10,9,10)
  } else if(type==="guard" || type==="push") {
    poly(c,ink,tint,-10,-7,0,-11,10,-7,8,4,0,11,-8,4)
    if(type==="guard") line(c,tint,3,0,-6,0,6)
    else line(c,tint,3,-3,-5,3,0,-3,5)
  } else if(type==="heal") {
    line(c,tint,6,0,-9,0,9)
    line(c,tint,6,-9,0,9,0)
  } else if(type==="dash" || type==="haste") {
    for(const a of [-8,1]) line(c,tint,3,a,-8,a+7,0,a,8)
  } else if(type==="stab") {
    for(const a of [-5,5]) poly(c,ink,tint,a-9,9,a,3,a+8,-10,a,-3)
  } else if(type==="pin" || type==="steady" || k.name==="Longbow") {
    oval(c,0,0,8,8,null,tint,2)
    oval(c,0,0,3,3,tint)
    for(const a of [-1,1]) {
      line(c,tint,2,0,a*6,0,a*12)
      line(c,tint,2,a*6,0,a*12,0)
    }
  } else if(["blast","line"].includes(type) || k.name==="Cinder") {
    poly(c,"#9e422b",tint,-7,6,-9,-2,-5,0,0,-12,4,-2,7,-5,9,5,1,11)
    poly(c,gold,null,-3,5,1,-2,4,5,0,9)
  } else {
    poly(c,tint,ink,-9,6,4,-9,12,-12,9,-4,-5,9)
    line(c,tint,3,-11,1,0,11)
  }
  c.restore()
}

function conditions(unit) {
  const marks = []
  if (unit.pin) marks.push("Pinned")
  if (unit.guard) marks.push("Guarding")
  if (unit.haste) marks.push("Haste")
  if (unit.enraged) marks.push("Enraged")
  if (unit.type === "Bulwark") marks.push("Armor 2")
  return marks.join(" · ") || "Ready"
}

function unitCard(c,state,unit) {
  const tint = unit.side ? red : aqua
  const title = unit.side ? "ENEMY" : "ALLY"
  const tile = coordinate(unit.p)
  const order = state.queue.indexOf(unit.id)
  const next = order < 0 ? "Acted" : order === 0 ? "Acting" : "Acts in " + order
  const [ground, trait] = terrain[state.land[unit.p]]
  box(c,958,107,292,499,ink,tint,7)
  label(c,title+"   /   "+tile+"   /   "+next,1104,137,18,tint,"center")
  drawChampion(c,unit,1104,193,1.35)
  banner(c,unit.type+"   "+unit.hp+"/"+unit.max,1104,252,25,ivory,"center")
  label(c,conditions(unit)+" · Faces "+facingName(unit.face),1104,284,18,gold,"center",600,271)
  label(c,"Move "+moveAllowance(unit)+"    Speed "+unit.speed,1104,312,17,pale,"center")
  unit.skills.forEach((skill, i) => {
    const y = 353 + 40*i
    drawSkillMark(c,skill,988,y,gold)
    label(c,skill.name,1012,y,18,ivory)
    label(c,skill.min+"–"+reach(state,unit,skill),1231,y,18,tint,"right")
  })
  const surface = state.fire[unit.p] ? "Fire · −3 HP at turn end" : ground+" · "+trait
  label(c,surface,1104,482,17,ivory,"center",600,264)
  label(c,"Dots move · Stripes attack",1104,520,17,pale,"center")
  label(c,"Esc   Return to orders",1104,572,18,gold,"center")
}

function enemyOrders(c,s) {
  const plan=readThreat(s)
  const {foe,target,path}=plan
  const skill=plan.skill ?? foe.skills[0]
  box(c,959,236,290,247,"#302330","#8a4250",6)
  label(c,"HOSTILE ACTION",1104,266,17,red,"center")
  drawSkillMark(c,skill,1104,308,gold)
  banner(c,target===undefined?"Reposition":skill.name,1104,352,26,ivory,"center")
  label(c,threatCaption(s),1104,392,19,pale,"center",600,266)
  const steps=path.length-1
  const note=steps?steps+" tile"+(steps===1?"":"s")+" of movement":foe.pin?"Pinned in place":"Holding ground"
  label(c,note,1104,438,17,gold,"center")
}

function damageText(hit) {
  return hit.min + "–" + hit.max + " DMG   ·   " + hit.hit + "% hit"
}

export function orderDetails(state, ui, action) {
  const {u, t, p, skill, route, forecast, contacts, allies, ignite} = action
  const [ground, property] = terrain[state.land[p]]
  const ticks = state.fire[p]
  const spreading = action.spread[p] && !ticks
  const terrainLine = ticks ? "Fire −3 HP · " + ticks + (ticks === 1 ? " turn" : " turns")
    : spreading ? "Ignites next round" : property
  const danger = action.exposed.length
  const risk = danger ? danger + (danger === 1 ? " possible attacker" : " possible attackers") : "Outside hostile reach"
  if (u.side) return [skill.name, skill.info]
  if (ui.warning) return ["Check your order", ui.warning]
  if (route) {
    const price = "Move " + route.cost + " / " + moveAllowance(u)
    const cost = route.loss ? price + "   −" + route.loss + " HP" : price
    const best = action.options[0]
    const follow = best ? best.target.type + "   " + damageText(best) : terrainLine
    const warning = ticks ? " · End −3 HP" : spreading ? " · Ignites" : ""
    return [cost, ui.danger ? risk + warning : follow]
  }
  if (action.friendly || action.lethal) {
    const atRisk = allies.map(unit => unit.type).join(", ")
    const warning = action.lethal ? "Dash will KO " + u.type : "Friendly fire · " + atRisk
    const cost = action.lethal ? "Landing costs " + action.hazard + " HP" : "Allies inside the blast"
    return [warning, ui.armed ? "Repeat to commit · Esc cancels" : cost]
  }
  if (forecast) {
    const effects = forecast.effects.join(" · ")
    return [damageText(forecast), effects || forecast.mods.join(" · ") || terrainLine]
  }
  if (action.valid) {
    switch (skill.effect) {
      case "heal": {
        const gain = Math.min(t.max - t.hp, skill.power)
        return ["Heal " + gain + " HP", gain ? "After Mend · " + (t.hp+gain) + "/" + t.max : "Already at full health"]
      }
      case "guard": {
        const protectedUnits = state.units.filter(v => v.hp && !v.side && distance(v.p,p) === 1)
        return ["Intercept one hit", protectedUnits.map(v => v.type).join(", ") || "No adjacent allies"]
      }
      case "haste": return ["+2 movement", [t.pin && "Remove pin", state.fire[p] && "Douse tile"].filter(Boolean).join(" · ") || "Until next action"]
      case "dash": return ["Dash · ends turn", action.hazard ? "Landing costs 3 HP" : spreading ? terrainLine : "Clear landing"]
      default: return [contacts.length + " targets", ignite.length + " grass tiles ignite"]
    }
  }
  if (t === u) {
    const hint = ui.moved ? "Z undoes movement" : "N finds a target"
    if (ui.danger) return [risk, terrainLine]
    return [u.pin ? "Pinned · act in place" : ground + " · " + terrainLine, hint]
  }
  if (ui.danger) return [risk, ticks || spreading ? terrainLine : action.exposed.map(v => v.type).join(" · ") || terrainLine]
  return [t ? conditions(t) : terrainLine, action.issue]
}

function skillButtons(c,state,ui,actor) {
  const actions = actor.skills.concat({name:"Wait"})
  actions.forEach((ability,index) => {
    const selected = index === ui.slot
    const top = 236 + 57 * index
    const blocked = ability.effect === "steady" && ui.moved || ability.effect === "dash" && actor.pin
    const tint = blocked ? "#94a5ab" : selected ? gold : ivory
    const range = index === 3 ? "END" : ability.min + "–" + reach(state,actor,ability)
    box(c,959,top,290,49,selected ? "#614829" : "#233e4d",selected ? gold : "#476575",6,selected?2:1)
    box(c,969,top+9,31,31,selected ? gold : ink,null,5)
    label(c,index+1,984,top+24,19,selected ? ink : pale,"center")
    drawSkillMark(c,ability,1026,top+24,tint)
    label(c,ability.name,1050,top+24,20,tint,"left",650,133)
    label(c,blocked?"LOCK":range,1237,top+24,17,blocked?red:pale,"right")
  })
}

function commands(c,state,ui,a) {
  const {u,skill,t,p} = a
  const tint = u.side ? red : aqua
  box(c,944,93,320,640,"#192f3c","#46616a",9)
  if (ui.inspect) {
    unitCard(c,state,ui.inspect)
  } else {
    box(c,959,108,75,75,"#142634",tint,8)
    drawChampion(c,u,997,151,1.13)
    banner(c,u.type,1048,125,28,ivory)
    label(c,u.hp+" / "+u.max+" HP",1049,154,18,tint)
    box(c,1049,172,195,9,ink,null,4)
    box(c,1049,172,195*u.hp/u.max,9,tint,null,4)
    const facing = (u.side ? "" : "R  ") + facingName(u.face)
    label(c,facing,1243,154,15,gold,"right")
    const stats = ["Move "+(ui.moved ? 0 : moveAllowance(u)), "Speed "+u.speed, "Range "+skill.min+"–"+reach(state,u,skill)]
    label(c,stats.join("     "),1104,210,18,pale,"center",600,290)
    if (u.side) enemyOrders(c,state)
    else {
      skillButtons(c,state,ui,u)
      const tip = ui.danger ? "Count = foes · Ring = fire spread" : skill.info
      label(c,tip,1104,483,18,gold,"center",500,292)
    }
    const alert = a.friendly || a.lethal || ui.warning
    const [summary, note] = orderDetails(state,ui,a)
    const name = t ? t.type+"  ·  "+t.hp+" HP" : terrain[state.land[p]][0]
    box(c,959,505,290,102,ink,alert ? red : "#476575",7)
    label(c,name,972,527,19,t?.side ? red : ivory,"left",650,211)
    label(c,coordinate(p),1234,527,17,pale,"right")
    label(c,summary,972,556,20,alert ? red : a.forecast ? gold : aqua,"left",650,264)
    label(c,note,972,584,17,ivory,"left",500,264)
  }
  label(c,"BATTLE LOG    [L]",960,632,17,gold)
  state.log.slice(0,3).forEach((message,index) => {
    const color = message.startsWith("Miss") ? red : index ? pale : ivory
    label(c,message,960,659+index*26,18,color,"left",500,288)
  })
}

export function drawHud(c,s,ui,a) {
  initiativeBar(c,s,ui)
  if(a) commands(c,s,ui,a)
  for(const [x,col,name] of [[19,aqua,"Move"],[138,red,"Attack"],[267,gold,"Active"]]) {
    box(c,x,757,22,22,col+"40",col,3,2)
    label(c,name,x+34,768,19,ivory)
  }
  box(c,377,746,349,43,"#3e2633","#894251",6)
  label(c,"NEXT",392,768,16,red)
  label(c,s.result?"—":threatCaption(s),456,768,18,ivory,"left",600,257)
  label(c,ui.muted?"M  Off":"M  On",780,768,17,pale,"center")
  label(c,"Seed  "+s.seed,923,768,17,pale,"right",600,99)
  box(c,946,746,317,43,"#284858","#507682",5)
  const button=a?.u.side?"Enemy acting…":ui.moved || ui.rotated?"Undo plan    [Z]":"End turn    [Space]"
  label(c,s.result?"Battle over":button,1104,768,19,ivory,"center")
}
