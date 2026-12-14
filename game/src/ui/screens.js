import {navy,ink,ivory,pale,aqua,red,gold,box,label,line,banner,poly,oval} from "./ink.js"
import {drawChampion} from "./unitSprites.js"
import {chapters,results} from "../rules/campaign.js"

function giltFrame(c,x,y,w,h) {
  const bg=c.createLinearGradient(0,y,0,y+h)
  bg.addColorStop(0,"#223d49")
  bg.addColorStop(0.55,navy)
  bg.addColorStop(1,"#142b34")
  box(c,x,y,w,h,bg,gold,12,2)
  box(c,x+9,y+9,w-18,h-18,null,"#98794f",5)
  for(const left of [x+10,x+w-10]) {
    for(const top of [y+10,y+h-10]) {
      poly(c,ink,gold,left-9,top,left,top-9,left+9,top,left,top+9)
      oval(c,left,top,3,3,gold)
    }
  }
}

function showFieldManual(c,page) {
  giltFrame(c,124,66,1032,668)
  const title=["Field Manual","Squad Tactics","The Red Host"][page]
  banner(c,title,640,127,46,gold,"center")
  if(page===0) showControls(c)
  else showRoster(c,page===2)
  box(c,169,639,184,53,ink,"#7e8e91",6)
  box(c,927,639,184,53,ink,"#7e8e91",6)
  label(c,"‹   Previous",261,664,20,pale,"center")
  label(c,"Next   ›",1019,664,20,pale,"center")
  label(c,"Return to battle    [H]",640,655,21,gold,"center")
  label(c,"←   Page "+(page+1)+" of 3   →",640,687,16,pale,"center")
}

function showControls(c) {
  const controls=[
    ["Click / F","Move or use a selected skill"],
    ["Arrows","Move the cursor"],
    ["Tab / portrait","Inspect a unit and its reach"],
    ["1 / 2 / 3","Attack or choose a skill"],
    ["4 / Space / Enter","Wait and finish this turn"],
    ["Z / right click","Undo movement before acting"],
    ["Esc","Cancel skill or close panel"],
    ["M / L / H","Sound, log, help"],
  ]
  const tactics=[
    "Move once, then act in speed order. Win in 24 turns.",
    "Check enemy plans after moving. Red dashes show",
    "their route. The solid arrow points at their target.",
    "White tips mark facing. Strike from the side for",
    "+2 damage, or from behind for +3. Both add 5% hit.",
    "Forest gives cover (−20%). Heights add 10% hit",
    "and +1 to ranged skills. Walls block sight.",
    "Mud costs 2. Push foes into water for 6 damage.",
    "Fire spreads on grass and fades after three turns.",
    "Entry and end-of-round fire each cost 3 HP.",
    "Use Clear Sky to lift a pin and put out a tile.",
  ]
  label(c,"CONTROLS",171,193,18,aqua)
  label(c,"FIELDCRAFT",642,193,18,aqua)
  line(c,"#50606a",1,613,183,613,588)
  controls.forEach(([key,tip],i)=>{
    const y=241+44*i
    box(c,168,y-17,148,34,ink,"#47565e",4)
    label(c,key,242,y,17,gold,"center",600,140)
    label(c,tip,330,y,18,ivory,"left",500,266)
  })
  tactics.forEach((text,i)=>label(c,text,642,236+i*32,18,ivory,"left",500,469))
}

const squadNotes=[
  ["Ranger","Hold the ridge",
    "Deadeye needs a clear shot from your starting tile. Take high ground a turn early.",
    "Pin Shot stops movement, but your target can still attack. Follow up with Backstab."],
  ["Warden","Control the crossing",
    "Stand next to a foe and push straight into the river. A wall or another unit stops the push.",
    "Choose Oathguard, then click yourself to take the next hit aimed at a neighboring ally."],
  ["Pyre","Shape the battlefield",
    "Aim Fireball at a tile for a cross-shaped blast. Flame Line burns across your line of aim.",
    "Both can hit friends. Set a strip of grass on fire, then drive enemies into it."],
  ["Oracle","Keep the line moving",
    "Mend restores up to 9 HP. Clear Sky removes a pin, douses the tile and grants +2 move.",
    "Cast Clear Sky on yourself to prepare a longer move on your next turn."],
  ["Kestrel","Strike from the side",
    "Backstab doubles base damage on a flank, a rear attack or against a pinned target.",
    "Dash is a second move that spends your action. Avoid landing on fire or an ember pit."]
]
const hostileNotes=[
  ["Reaver","Close pursuit",
    "Watch the dotted route and the red attack arrow. Moving your target can change both.",
    "Force a long approach with a pin or a burning tile. Do not let a Reaver turn your flank."],
  ["Slinger","Minimum range",
    "Volley reaches two to four tiles, plus one on high ground. Walls break line of sight.",
    "Get close with Kestrel. Use a bridge or another unit to leave no room to retreat."],
  ["Bulwark","Heavy armor",
    "Armor absorbs 2 damage from every direct hit. A flank cancels that penalty.",
    "Fire and drowning bypass armor. Look for a push when the Bulwark guards a crossing."],
  ["Shaman","Root hex",
    "A successful hex stops your next move. Keep the Oracle nearby to remove it.",
    "If the Oracle acts too late, use a ranged attack or protect an ally with Oathguard."],
  ["Regent","Crownfire",
    "At 22 HP or less the Regent gains a step, a tile of range and 3 extra attack power.",
    "Full victory only requires the Regent to fall. Save your strongest attacks for phase II."]
]

function showRoster(c,hostile) {
  const rows=hostile?hostileNotes:squadNotes
  for(const [i,[type,caption,line1,line2]] of rows.entries()) {
    const y=212+i*91
    box(c,162,y-42,956,85,i%2?"#15313d":"#122431",null,5)
    oval(c,213,y,36,36,ink,hostile?red:aqua)
    drawChampion(c,{type,side:Number(hostile)},213,y+3,1.02)
    label(c,type,270,y-23,21,hostile?red:aqua)
    label(c,caption,406,y-23,18,gold)
    label(c,line1,270,y+4,18,ivory,"left",500,828)
    label(c,line2,270,y+27,18,pale,"left",500,828)
  }
}

function showLog(c,s) {
  giltFrame(c,285,69,710,662)
  banner(c,"Battle Log",640,130,42,gold,"center")
  label(c,chapters[s.level].title+"   •   Turn "+s.round+"   •   Newest first",640,182,19,pale,"center")
  for(const [i,v] of s.log.slice(0,12).entries()) {
    const y=227+35*i
    if(i%2===0) box(c,338,y-17,604,34,"#10202e")
    label(c,v,361,y,19,v.includes("Miss")?red:v.includes("KO")?gold:ivory)
  }
  label(c,"Return    [L]",640,678,20,aqua,"center")
}

function laurel(c,x,y,sign) {
  c.save()
  c.translate(x,y)
  c.scale(sign,1)
  for(let i=0;i<9;i++) {
    c.save()
    c.rotate(0.32+i*0.26)
    line(c,"#d69f4e",2,0,61,15,59)
    poly(c,i%2?gold:"#d8ad68",null,0,61,4,51,16,45,12,55)
    poly(c,i%2?"#ac7448":"#e7c379",null,0,61,7,71,20,72,12,64)
    c.restore()
  }
  c.restore()
}

function drawResults(c,s) {
  const r=results(s)
  const won=s.result==="win",final=won && s.level===chapters.length-1
  const record=final?[...s.record,r]:[r]
  const sum=key=>record.reduce((n,v)=>n+v[key],0)
  const color=won?gold:red
  giltFrame(c,219,100,842,585)
  for(const sign of [-1,1]) laurel(c,640+sign*365,207,sign)
  banner(c,final?"CAMPAIGN COMPLETE":won?"VICTORY":"DEFEAT",640,182,final?43:56,color,"center")
  const message=final?"The Regent has fallen. The ford is free.":
    won?"The road to "+chapters[s.level+1].title+" lies open.":
    r.alive?"Night fell before the objective was secured.":"The patrol was lost. Try guarding a nearby ally."
  label(c,message,640,236,21,ivory,"center")
  const cast=s.units.filter(u=>!u.side)
  cast.forEach((u,i)=>{
    const x=640+(i-(cast.length-1)/2)*103
    oval(c,x,301,40,40,ink,final || u.hp?gold:"#51616c",2)
    c.save()
    if(!final && !u.hp) c.globalAlpha=0.42
    drawChampion(c,u,x,305,1.04)
    c.restore()
  })
  const y0=final?380:416
  for(const [i,row] of record.entries()) {
    const y=y0+i*43
    box(c,312,y-19,656,39,ink,null,4)
    label(c,row.title,335,y,20,ivory)
    label(c,row.kills+" kills",525,y,18,pale)
    label(c,row.turns+" turns",627,y,18,pale)
    label(c,row.alive+" survived",738,y,18,pale)
    label(c,"Rank "+row.grade,944,y,19,color,"right")
  }
  const score=sum("kills")+" enemies defeated     •     "+sum("turns")+" turns"
  label(c,score,640,528,25,color,"center")
  box(c,437,567,406,60,gold,ivory,6)
  const action=final?"New campaign":won?"Next chapter":"Retry chapter"
  label(c,action+"   [Enter]",640,597,22,ink,"center")
}

export function drawCurtain(c,s,ui) {
  if(!ui.help && !ui.history && !s.result) return
  box(c,0,0,1280,800,"#061523b8")
  if(ui.help) showFieldManual(c,ui.page)
  else if(ui.history) showLog(c,s)
  else drawResults(c,s)
}
