import {deployUnit} from "./unitClasses.js"

export const chapters = [{
  title:"Willow Ford", intro:"Hold the ford. Leave no raiders.",land:[
    "FF..H.~~..FF",
    "F.H...~..HF.",
    "..F...~.M..H",
    "......=...#.",
    ".H....=..F..",
    "..M...~..H.F",
    "F..#..~~.M..",
    "FF..H..~..FF"
  ],
  team:[["Ranger",3,3],["Warden",4,4],["Pyre",2,5],["Oracle",1,2],["Kestrel",3,1]],
  foes:[["Reaver",5,5],["Reaver",7,3],["Bulwark",9,4],["Slinger",8,1],["Slinger",10,6]]
},{
  title:"Copperwood", intro:"Cross the ridge. Break the hex.",land:[
    "FF..HH..FF.F",
    "F.H..F..H..F",
    "...F.#.FF...",
    "F..M...#..H.",
    ".F..#H...M.F",
    "..H.F.F..#..",
    "F..M..HH...F",
    "FF..FF..F.HH"
  ],
  team:[["Ranger",1,3],["Warden",3,4],["Pyre",2,2],["Oracle",1,5],["Kestrel",2,6]],
  foes:[["Reaver",6,3],["Reaver",7,6],["Shaman",8,2],["Bulwark",8,5],
    ["Slinger",10,3],["Slinger",9,1],["Bulwark",6,1]]
},{
  title:"Cinder Keep", intro:"Slay the Regent. Bypass the guard.",land:[
    "##.H.X..#H##",
    "#...#X..X..#",
    ".H...X.#....",
    "....X....H.#",
    ".F.#...X...#",
    "....X#...#.H",
    "#.H..X.H..X#",
    "##..XX..H.##"
  ],
  team:[["Ranger",2,2],["Warden",3,3],["Pyre",2,5],["Oracle",1,4],["Kestrel",3,6]],
  foes:[["Regent",9,3],["Reaver",6,2],["Shaman",9,4],["Bulwark",6,4],
    ["Slinger",7,6],["Reaver",8,5]]
}]

export function beginChapter(seed=1,level=0,record=[]) {
  const map=chapters[level]
  const units=[...map.team,...map.foes].map((a,i)=>deployUnit(a,i,Number(i>=map.team.length)))
  const order=units.toSorted((a,b)=>b.speed-a.speed).map(u=>u.id)
  return {seed,rng:(seed+level)>>>0,level,record,units,order,queue:order.slice(),
    round:1,land:map.land.join(""),fire:{},log:[map.intro],
    result:null,steps:0,events:[],defeatReason:"",
    totals:{attempts:0,hits:0,restored:0,intercepts:0,pushes:0,flanks:0}}
}

export function continueCampaign(s) {
  if(s.result==="loss") return beginChapter(s.seed,s.level,s.record)
  if(!s.result) return s
  if(s.level+1===chapters.length) return beginChapter(s.seed)
  return beginChapter(s.seed,s.level+1,[...s.record,results(s)])
}

export function enemyDefeated(s) {
  const boss=s.units.find(u=>u.type==="Regent")
  return boss?!boss.hp:!s.units.some(u=>u.hp && u.side)
}

export function currentUnit(s) {
  return s.units[s.queue[0]]
}

export function timeline(state) {
  const entries = []
  if (state.result) return entries
  for (let round = state.round; round <= 24; round++) {
    const order = round === state.round ? state.queue : state.order
    for (const id of order) {
      const actor = state.units[id]
      if (actor.hp) entries.push({actor, round})
      if (entries.length === 8) return entries
    }
  }
  return entries
}

export function turnOrder(state) {
  return timeline(state).map(entry => entry.actor)
}

export function occupy(s,p) {
  return s.units.find(u=>u.p===p && u.hp>0)
}

export function results(s) {
  const kills=s.units.filter(u=>u.side && !u.hp).length
  const alive=s.units.filter(u=>!u.side && u.hp).length
  return {kills,alive,turns:s.round,title:chapters[s.level].title,totals:{...s.totals},
    grade:s.result==="loss"?"D":alive===chapters[s.level].team.length && s.round<=6?"S":alive>=3?"A":"B"}
}
