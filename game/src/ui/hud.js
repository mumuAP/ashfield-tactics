import {ink,ivory,pale,aqua,red,gold,box,label,line,banner,poly,oval} from "./ink.js"
import {drawChampion} from "./unitSprites.js"
import {chapters,currentUnit,turnOrder} from "../rules/campaign.js"
import {threatCaption,readThreat} from "./intentOverlay.js"
import {moveAllowance} from "../rules/pathfinding.js"
import {terrain} from "../rules/grid.js"
import {describeTarget} from "../rules/tacticalPreview.js"
import {reach} from "../rules/hitChance.js"

function initiativeBar(c,s) {
  box(c,0,0,1280,80,"#152936")
  poly(c,"#d07a3c",gold,18,48,27,23,31,35,42,9,56,42,39,66)
  poly(c,ivory,null,31,50,41,29,47,47,39,61)
  banner(c,"ASHFIELD",66,32,30,gold)
  label(c,"THE CINDER MARCH",68,58,15,pale)
  label(c,"TURN",281,24,16,pale,"center")
  banner(c,String(s.round).padStart(2,"0"),281,53,32,ivory,"center")
  for(const [i,u] of turnOrder(s).entries()) {
    const x=330+i*77
    const color=u.side?red:aqua
    box(c,x,8,66,64,u.side?"#532d36":"#20455b",i?color:gold,6,i?1:3)
    drawChampion(c,u,x+33,44,0.94)
    box(c,x+1,9,16,18,ink,null,4)
    label(c,i+1,x+9,18,14,i?color:gold,"center")
  }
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
  const enemy=currentUnit(s)?.side
  label(c,s.result?"BATTLE OVER":enemy?"ENEMY PHASE":"YOUR TURN",922,100,19,enemy?red:aqua,"right")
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

function unitCard(c,s,unit) {
  const x=958
  box(c,x,108,292,497,ink,"#43616e",6)
  const color=unit.side?red:aqua
  const status=unit.pin?"Pinned":unit.guard?"Guarding":unit.haste?"Haste":unit.enraged?"Enraged":"Ready"
  label(c,unit.side?"ENEMY INTEL":"ALLY INTEL",x+146,135,18,color,"center")
  drawChampion(c,unit,x+146,204,1.75)
  banner(c,unit.type,x+146,274,28,ivory,"center")
  label(c,status+"   ·   "+unit.hp+" / "+unit.max+" HP",x+146,308,19,color,"center")
  label(c,"Move "+moveAllowance(unit)+"    Speed "+unit.speed,x+146,340,18,pale,"center")
  for(const [i,k] of unit.skills.entries()) {
    drawSkillMark(c,k,x+32,386+42*i,gold)
    label(c,k.name,x+59,386+42*i,18,ivory)
    label(c,k.min+"–"+reach(s,unit,k),x+265,386+42*i,18,gold,"right")
  }
  label(c,"Dots show movement",x+146,513,17,pale,"center")
  label(c,"Stripes show basic attack",x+146,539,17,pale,"center")
  label(c,"Esc   Return to orders",x+146,579,18,gold,"center")
}

function enemyOrders(c,s) {
  const plan=readThreat(s)
  const {foe,target,path}=plan
  const skill=foe.skills[0]
  box(c,959,236,290,247,"#302330","#8a4250",6)
  label(c,"HOSTILE ACTION",1104,266,17,red,"center")
  drawSkillMark(c,skill,1104,308,gold)
  banner(c,target===undefined?"Reposition":skill.name,1104,352,26,ivory,"center")
  label(c,threatCaption(s),1104,392,19,pale,"center",600,266)
  const steps=path.length-1
  const note=steps?steps+" tile"+(steps===1?"":"s")+" of movement":foe.pin?"Pinned in place":"Holding ground"
  label(c,note,1104,438,17,gold,"center")
}

function commands(c,s,ui,a) {
  const {u,skill,route,t,p,forecast}=a
  box(c,944,93,320,640,"#192f3c","#46616a",8)
  box(c,959,108,75,75,"#183f57","#538799",6)
  drawChampion(c,u,997,151,1.14)
  banner(c,u.type,1049,126,29,u.side?red:ivory)
  label(c,u.hp+" / "+u.max+" HP",1050,156,18,aqua)
  box(c,1050,173,193,8,ink,null,4)
  box(c,1050,173,193*u.hp/u.max,8,aqua,null,4)
  label(c,"Move "+moveAllowance(u)+"     Speed "+u.speed+"     Range "+skill.min+"–"+reach(s,u,skill),961,210,18,pale,"left",600,285)
  if(u.side) enemyOrders(c,s)
  else for(const [i,k] of [...u.skills.entries(),[3,{name:"Wait"}]]) {
    const y=236+i*57,active=i===ui.slot
    box(c,959,y,290,49,active?"#644c2e":"#233e4d",active?gold:"#416272",5,active?2:1)
    box(c,969,y+9,31,31,active?gold:ink,null,5)
    label(c,i+1,984,y+24,19,active?ink:pale,"center")
    drawSkillMark(c,k,1026,y+24,active?gold:pale)
    label(c,k.name,1051,y+24,20,active?gold:ivory,"left",650,142)
    label(c,i===3?"END":k.min+"–"+reach(s,u,k),1234,y+24,17,pale,"right")
  }
  const locked=ui.moved && skill.effect==="steady"
  const instruction=u.pin?"Pinned · act without moving":locked?"Undo movement to use Deadeye":skill.info
  if(!u.side) label(c,instruction,960,483,18,gold,"left",500,292)
  const [name,effect]=terrain[s.land[p]]
  box(c,959,506,290,100,ink,"#385161",6)
  label(c,t?t.type+"  ·  "+t.hp+" HP":name,973,527,20,t?.side?red:ivory)
  let main=effect
  let hint=ui.moved?"Z   Undo move":t?name:"Click a blue tile to move"
  if(t && t!==u) {
    const k=t.skills[0]
    main="Move "+moveAllowance(t)+"   Speed "+t.speed+"   Range "+k.min+"–"+reach(s,t,k)
    if(!a.valid) hint=describeTarget(s,u,t,skill,ui.moved) || name
  }
  if(route) {
    main="Move cost "+route.cost+(route.loss?"   HP −"+route.loss:"")
    const opt=a.options[0]
    hint=opt?opt.target.type+"   "+opt.min+"–"+opt.max+" DMG   "+opt.hit+"%":effect
  } else if(forecast) {
    main="DMG "+forecast.min+"–"+forecast.max+"     HIT "+forecast.hit+"%"
    hint=forecast.mods.join("  ") || name
  } else if(a.valid && skill.effect==="heal") {
    main="Restore "+Math.min(t.max-t.hp,skill.power)+" HP"
  } else if(a.valid && skill.aim==="ground") {
    main=a.losses.size+" in blast area"
    hint=a.friendly?"Warning · Friendly fire":"Ignites grass for 3 turns"
  }
  if(s.fire[p] && !forecast) hint="Burning · "+s.fire[p]+" turns left"
  if(a.valid && skill.effect==="dash") {
    main="Dash · ends turn"
    hint=s.fire[p] || s.land[p]==="X"?"Warning · 3 damage":"Safe landing"
  }
  if(a.valid && skill.effect==="guard") {
    main="Intercept one attack"
    hint="Click self to confirm"
  }
  if(a.valid && skill.effect==="haste") {
    main="Cleanse · +2 move"
    hint="Also extinguishes this tile"
  }
  if(t===u && skill.aim==="enemy" && !u.side && !u.pin) {
    main=ui.moved?"Choose a target":"Move or attack"
    hint=ui.moved?"Z   Undo move":name+"  ·  "+effect
  }
  if(u.side) {
    main=skill.info
    const ally=turnOrder(s).find(v=>!v.side)
    hint=ally?"Next ally  ·  "+ally.type:"Watch the turn order"
  }
  label(c,main,973,556,20,forecast?gold:aqua,"left",650,262)
  label(c,hint,973,584,18,pale,"left",500,262)
  if(ui.inspect) unitCard(c,s,ui.inspect)
  label(c,"BATTLE LOG    [L]",960,632,18,gold)
  for(const [i,v] of s.log.slice(0,3).entries()) label(c,v,960,659+i*26,18,i?pale:ivory,"left",500,289)
}

export function drawHud(c,s,ui,a) {
  initiativeBar(c,s)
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
  const button=a?.u.side?"Enemy acting…":ui.moved?"Undo move    [Z]":"End turn    [Space]"
  label(c,s.result?"Battle over":button,1104,768,19,ivory,"center")
}
