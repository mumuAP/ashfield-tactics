import {navy,ink,ivory,pale,aqua,red,gold,box,label,line,banner,poly,oval} from "./ink.js"
import {drawChampion} from "./unitSprites.js"
import {chapters,results} from "../rules/campaign.js"
import {roster} from "../rules/unitClasses.js"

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

function pageBar(c, page, count, key) {
  if (count > 1) {
    for (const [x,caption] of [[169,"‹   Previous"],[927,"Next   ›"]]) {
      box(c,x,639,184,53,ink,"#7e8e91",6)
      label(c,caption,x+92,665,20,pale,"center")
    }
    label(c,"←   Page "+(page+1)+" of "+count+"   →",640,688,16,pale,"center")
  }
  label(c,"Back to battle   ["+key+"]",640,657,21,gold,"center")
}

const controls = [
  ["Click / F","Walk or confirm the order"],
  ["Arrows / N","Explore / cycle targets"],
  ["1 – 3","Pick an attack or skill"],
  ["Space / 4 / Enter","Wait, keeping your facing"],
  ["R","Rotate before waiting"],
  ["Z / right click","Undo walk and rotation"],
  ["Tab / portrait","Inspect stats and reach"],
  ["T","Map enemy reach after moving"],
  ["M / L / H","Sound / log / manual"],
  ["Esc","Cancel aim or close a panel"]
]

const lessons = [
  ["Read the initiative strip",
    "Move once, then act. Gold dividers start a new round.",
    "Win within 24 rounds. Each chapter restores the squad."],
  ["Watch the exposed flank",
    "Triangles show facing. Side hits add 2 damage, rear hits 3.",
    "Both add 5% hit. Attacks turn you toward the target."],
  ["Check the red route",
    "Dashes predict a move. An arrow predicts the attack.",
    "T counts possible attackers. Gold rings mark fire spread."],
  ["Use the ground",
    "Forest cuts hit by 20%. Heights add 10% and 1 ranged tile.",
    "Mud costs 2. Walls stop shots. Push into water for 6."],
  ["Keep clear of the flames",
    "Fire spreads for up to 3 rounds. Entry and round end cost 3.",
    "Ember pits cost 3 on entry. Confirm an allied blast twice."]
]

const headings = ["Field Manual","Squad Tactics","The Red Host"]

export function spokenManual(page) {
  const rows = page === 0 ? [...controls,...lessons] : page === 1 ? squadNotes : hostileNotes
  return [headings[page],"Left and right change pages. H closes.",...rows.flat()].join(". ")
}

function showFieldManual(c,page) {
  giltFrame(c,124,66,1032,668)
  banner(c,headings[page],640,125,44,gold,"center")
  if (page > 0) showRoster(c,page === 2)
  else {
    controls.forEach(([key,tip],index) => {
      const y = 198 + 43*index
      box(c,164,y-16,144,33,ink,"#485d68",5)
      label(c,key,236,y,17,gold,"center",600,135)
      label(c,tip,321,y,17,ivory,"left",500,261)
    })
    line(c,"#577181",1,596,170,596,612)
    lessons.forEach(([heading,first,second],index) => {
      const y = 187 + 90*index
      label(c,heading,619,y,19,aqua)
      label(c,first,619,y+26,17,ivory,"left",500,496)
      label(c,second,619,y+49,17,pale,"left",500,496)
    })
  }
  pageBar(c,page,headings.length,"H")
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

function showRoster(c, hostile) {
  const tint = hostile ? red : aqua
  const rows = hostile ? hostileNotes : squadNotes
  rows.forEach(([type, title, tactic, combo],i) => {
    const y = 212 + i*91
    const [hp,speed,move,basic] = roster[type]
    const stats = [hp+" HP","SPD "+speed,"MOV "+move,"RNG "+basic.min+"–"+basic.max]
    box(c,162,y-42,956,85,i%2 ? "#15313d" : "#122431",null,5)
    oval(c,213,y,36,36,ink,tint)
    drawChampion(c,{type,side:hostile},213,y+3,1.02)
    label(c,type,270,y-23,21,tint)
    label(c,title,406,y-23,18,gold)
    label(c,stats.join("    "),1092,y-23,16,pale,"right")
    label(c,tactic,270,y+4,18,ivory,"left",500,824)
    label(c,combo,270,y+27,18,pale,"left",500,824)
  })
}

function showLog(c,state,page) {
  giltFrame(c,124,66,1032,668)
  banner(c,"Battle Log",640,126,43,gold,"center")
  const start = page * 10
  const chapter = chapters[state.level].title
  label(c,chapter+"   /   Turn "+state.round+"   /   Newest first",640,175,18,pale,"center")
  state.log.slice(start,start+10).forEach((event,i) => {
    const y = 225 + i*41
    const knockout = event.includes("KO")
    const miss = event.startsWith("Miss")
    const color = knockout ? gold : miss ? red : ivory
    box(c,182,y-18,914,37,i%2 ? "#17303d" : ink,null,4)
    label(c,String(start+i+1).padStart(2,"0"),210,y,16,pale)
    label(c,event,264,y,19,color,"left",600,660)
    if (knockout || miss) label(c,knockout ? "FALLEN" : "MISS",1067,y,16,color,"right")
  })
  pageBar(c,page,Math.ceil(state.log.length/10),"L")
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

function countLabel(count,singular,plural = singular+"s") {
  return count + " " + (count === 1 ? singular : plural)
}

export function battleSummary(state) {
  const win = state.result === "win"
  const finale = win && state.level === chapters.length-1
  const current = results(state)
  const rows = finale ? state.record.concat(current) : [current]
  const counts = {}
  for (const key of Object.keys(state.totals)) {
    counts[key] = rows.reduce((total,row) => total + row.totals[key],0)
  }
  const kills = rows.reduce((total,row) => total + row.kills,0)
  const rounds = rows.reduce((total,row) => total + row.turns,0)
  const title = finale ? "CAMPAIGN COMPLETE" : win ? "VICTORY" : "DEFEAT"
  const button = finale ? "New campaign" : win ? "Next chapter" : "Retry chapter"
  const message = finale ? "The Regent has fallen. The ford is free."
    : win ? "Squad restored for " + chapters[state.level+1].title + "."
    : state.defeatReason === "Nightfall" ? "Nightfall. Secure the objective by turn 24."
    : "The patrol fell. Check enemy reach with T before moving."
  const stats = [
    "Hits "+counts.hits+"/"+counts.attempts, countLabel(counts.flanks,"flank"),
    counts.restored+" HP healed", counts.intercepts+" intercepted", countLabel(counts.pushes,"push","pushes")
  ]
  const outcome = countLabel(kills,"enemy","enemies")+" defeated    •    "+countLabel(rounds,"turn")
  return {title,button,message,rows,stats,outcome,kills,rounds,win,finale}
}

function drawResults(c,state) {
  const report = battleSummary(state)
  const tint = report.win ? gold : red
  giltFrame(c,214,86,852,625)
  for (const sign of [-1,1]) laurel(c,640+sign*366,191,sign)
  banner(c,report.title,640,158,report.finale?43:55,tint,"center")
  label(c,report.message,640,209,21,ivory,"center")
  const cast = state.units.filter(unit => !unit.side)
  cast.forEach((member,index) => {
    const x = 640 + 103*(index-(cast.length-1)/2)
    const alive = member.hp || report.finale
    oval(c,x,268,37,37,ink,alive ? gold : "#51616c",2)
    c.save()
    if (!alive) c.globalAlpha = 0.42
    drawChampion(c,member,x,272,1)
    c.restore()
  })
  const start = report.finale ? 343 : 376
  report.rows.forEach((row,i) => {
    const y = start + 42*i
    box(c,302,y-18,676,37,ink,null,5)
    label(c,row.title,321,y,19,ivory)
    label(c,countLabel(row.kills,"kill"),516,y,18,pale)
    label(c,countLabel(row.turns,"turn"),613,y,18,pale)
    label(c,row.alive+" survived",723,y,18,pale)
    label(c,"Rank "+row.grade,957,y,19,tint,"right")
  })
  label(c,report.outcome,640,484,25,tint,"center")
  label(c,report.stats.join("   ·   "),640,528,18,pale,"center",600,764)
  box(c,437,567,406,60,gold,ivory,6)
  label(c,report.button+"   [Enter]",640,597,22,ink,"center")
  label(c,"L   Review the battle log",640,658,17,pale,"center")
}

export function drawCurtain(c,s,ui) {
  if(!ui.help && !ui.history && !s.result) return
  box(c,0,0,1280,800,"#061523b8")
  if(ui.help) showFieldManual(c,ui.page)
  else if(ui.history) showLog(c,s,ui.page)
  else drawResults(c,s)
}
