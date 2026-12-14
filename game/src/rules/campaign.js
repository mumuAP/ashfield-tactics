import {deployUnit} from "./unitClasses.js"

export const chapters = [{
  title:"Willow Ford", land:[
    "FF..H.~~..FF",
    "F.H...~..HF.",
    "..F...~.M..H",
    "......=...#.",
    ".H....=..F..",
    "..M...~..H.F",
    "F..#..~~.M..",
    "FF..H..~..FF"
  ],
  team:[["Ranger",3,3],["Warden",4,4],["Pyre",2,5],["Oracle",1,2]],
  foes:[["Reaver",7,3],["Reaver",5,5],["Bulwark",9,4],["Slinger",8,1],["Slinger",10,6]]
}]

export function beginChapter(seed=1,level=0,record=[]) {
  const map=chapters[level]
  const units=[...map.team,...map.foes].map((a,i)=>deployUnit(a,i,Number(i>=map.team.length)))
  const order=units.toSorted((a,b)=>b.speed-a.speed).map(u=>u.id)
  return {seed,rng:(seed+level)>>>0,level,record,units,order,queue:order.slice(),
    round:1,land:map.land.join(""),fire:{},log:["Hold the ford. Leave no raiders."],
    result:null,steps:0}
}

export function currentUnit(s) {
  return s.units[s.queue[0]]
}

export function turnOrder(s) {
  const ids=s.order.filter(id=>s.units[id].hp>0)
  const row=s.queue.slice()
  while(row.length<8 && ids.length) row.push(...ids)
  return row.slice(0,8).map(id=>s.units[id])
}

export function occupy(s,p) {
  return s.units.find(u=>u.p===p && u.hp>0)
}

export function results(s) {
  const kills=s.units.filter(u=>u.side && !u.hp).length
  const alive=s.units.filter(u=>!u.side && u.hp).length
  return {kills,alive,turns:s.round,title:chapters[s.level].title,
    grade:s.result==="loss"?"D":alive===chapters[s.level].team.length && s.round<=6?"S":alive>=3?"A":"B"}
}
