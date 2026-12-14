import {navy,ink,ivory,pale,aqua,red,gold,box,label,line,banner,poly} from "./ink.js"
import {drawChampion} from "./unitSprites.js"
import {chapters,currentUnit,turnOrder,results} from "../rules/campaign.js"
import {terrain} from "../rules/grid.js"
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
  label(c,"H",1234,39,23,ivory,"center")
  line(c,"#476170",0.8,0,80,1280,80)
  const n=s.units.filter(u=>u.side && u.hp).length
  label(c,"◆  Defeat all enemies",17,100,20,gold)
  label(c,n+" remaining",238,100,18,red)
  label(c,"TURN ORDER   ›",493,100,16,pale,"center")
  label(c,currentUnit(s)?.side?"ENEMY PHASE":"YOUR TURN",922,100,19,currentUnit(s)?.side?red:aqua,"right")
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
  label(c,"Move "+(u.pin?0:u.move+(u.haste?2:0))+"     Speed "+u.speed+"     Range "+skill.min+"–"+reach(s,u,skill),961,210,18,pale,"left",600,285)
  for(const [i,k] of [...u.skills.entries(),[3,{name:"Wait"}]]) {
    const y=236+i*57,active=i===ui.slot
    box(c,959,y,290,49,active?"#644c2e":"#233e4d",active?gold:"#416272",5,active?2:1)
    box(c,969,y+9,31,31,active?gold:ink,null,5)
    label(c,i+1,984,y+24,19,active?ink:pale,"center")
    label(c,k.name,1014,y+24,21,active?gold:ivory)
    label(c,i===3?"END":k.min+"–"+reach(s,u,k),1234,y+24,17,pale,"right")
  }
  label(c,skill.info,960,483,18,gold,"left",500,292)
  const [name,effect]=terrain[s.land[p]]
  box(c,959,506,290,100,ink,"#385161",6)
  label(c,t?t.type+"  ·  "+t.hp+" HP":name,973,527,20,t?.side?red:ivory)
  label(c,forecast?"DMG "+forecast.min+"–"+forecast.max+"     HIT "+forecast.hit+"%":route?"Move cost "+route.cost+"   HP −"+route.loss:effect,973,556,20,forecast?gold:aqua)
  label(c,forecast?forecast.mods.join("  ") || name:ui.moved?"Z   Undo move":t?name:"Click a blue tile to move",973,584,17,pale,"left",500,262)
  label(c,"BATTLE LOG",960,632,16,gold)
  for(const [i,v] of s.log.slice(0,3).entries()) label(c,v,960,659+i*26,17,i?pale:ivory,"left",500,289)
}

export function drawHud(c,s,ui,a) {
  initiativeBar(c,s)
  if(a) commands(c,s,ui,a)
  for(const [x,col,name] of [[19,aqua,"Move"],[138,red,"Attack"],[267,gold,"Active"]]) {
    box(c,x,757,22,22,col+"40",col,3,2)
    label(c,name,x+34,768,19,ivory)
  }
  label(c,"Z  Undo      Space  Wait      H  Help",403,768,18,pale)
  label(c,"Seed  "+s.seed,923,768,17,pale,"right")
  box(c,946,746,317,43,"#284858","#507682",5)
  label(c,ui.moved?"Undo move    [Z]":"End turn    [Space]",1104,768,19,ivory,"center")
}

export function drawCurtain(c,s,ui) {
  if(!ui.help && !s.result) return
  box(c,0,0,1280,800,"#061523ad")
  box(c,278,165,724,470,navy,gold,12,3)
  const r=results(s)
  const win=s.result==="win"
  banner(c,ui.help?"Field manual":win?"Victory":"Defeat",640,235,56,gold,"center")
  const lines=ui.help?[
    "Act in timeline order. Move once, then use one skill.",
    "Click a blue tile to walk. Z or right-click undoes it.",
    "1–3  Skill    •    4 / Space / Enter  Wait    •    Esc  Cancel",
    "Arrows  Aim    •    F  Confirm    •    Tab  Inspect units",
    "Win within 24 turns. Forest cover lowers hit by 20%.",
    "Fire hurts both sides. Push foes into water for 6 damage."
  ]:[r.title,"","Enemies felled     "+r.kills+"       Turns     "+r.turns,
    "Survivors     "+r.alive+"       Rank     "+r.grade]
  lines.forEach((v,i)=>label(c,v,640,302+i*39,21,ivory,"center"))
  box(c,437,555,406,53,gold,null,6)
  label(c,ui.help?"Back to battle   [H]":win?"Play again   [Enter]":"Retry chapter   [Enter]",640,582,22,ink,"center")
}
