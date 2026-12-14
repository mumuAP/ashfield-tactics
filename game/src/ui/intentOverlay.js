import {X,Y,ink,red,ivory,box,poly,line,label,oval} from "./ink.js"
import {nextThreat} from "../rules/enemyAi.js"
import {occupy} from "../rules/campaign.js"
import {interceptingAlly} from "../rules/hitChance.js"

// Forecast the first hostile turn against the current provisional formation.
const predictions=new WeakMap()
export function readThreat(s) {
  if(!predictions.has(s)) predictions.set(s,nextThreat(s))
  return predictions.get(s)
}

export function plotThreat(c,s) {
  const plan=readThreat(s)
  if(!plan) return
  const {to,path,target}=plan
  c.save()
  c.lineJoin="round"
  const route=path.flatMap(q=>[X(q),Y(q)])
  if(path.length>1) {
    c.setLineDash([8,6])
    line(c,"#5c1f32",6,...route)
    line(c,"#ff9371",3,...route)
    c.setLineDash([])
    oval(c,X(to),Y(to),9,9,"#762339",red,3)
  }
  if(target!==undefined) {
    c.translate(X(to),Y(to))
    const dx=X(target)-X(to),dy=Y(target)-Y(to)
    const end=Math.hypot(dx,dy)-33
    c.rotate(Math.atan2(dy,dx))
    line(c,"#5f1525",9,0,0,end-8,0)
    line(c,"#ff563f",5,0,0,end-8,0)
    poly(c,"#ff684c","#66192c",end+2,0,end-16,-10,end-14,0,end-16,10)
  }
  c.restore()
}

export function showDanger(c,s) {
  const plan=readThreat(s)
  if(!plan) return
  const {target,damage,foe}=plan
  const x=X(foe.p),y=Y(foe.p)
  box(c,x+14,y-34,21,21,"#a32137",ivory,5,2)
  label(c,"!",x+24,y-24,19,ivory,"center")
  if(target===undefined) return
  const guard=interceptingAlly(s,occupy(s,target))
  const p=guard?.p??target
  const left=X(p)-35,top=Y(p)-35
  box(c,left,top,70,70,null,"#a12932",6,2)
  box(c,left,top,44,21,"#971d31",ivory,4)
  label(c,"−"+damage,left+22,top+10,18,ivory,"center")
}

export function threatCaption(s) {
  const a=readThreat(s)
  if(!a) return ""
  if(a.target===undefined) return a.foe.type+(a.path.length>1?" advances":" holds")
  const t=occupy(s,a.target)
  const recipient=interceptingAlly(s,t) || t
  return a.foe.type+" → "+recipient.type+"   −"+a.damage+"–"+(a.damage+2)
}

// Prefer an empty patch beside the cursor, preserving units and route markers.
export function previewAnchor(s,p) {
  const plan=readThreat(s)
  let best
  for(const [dx,dy] of [[0,-76],[0,76],[190,0],[-190,0],[114,-76],[-114,76]]) {
    const x=Math.max(164,Math.min(780,X(p)+dx)),y=Y(p)+dy
    if(y<155 || y>700 || (!dy && Math.abs(x-X(p))<180)) continue
    const covers=q=>Math.abs(X(q)-x)<176 && Math.abs(Y(q)-y)<62
    const hidden=s.units.filter(u=>u.hp && covers(u.p)).length
    const penalty=100*hidden+10*(plan?.path.filter(covers).length||0)+Number(Boolean(dx))
    if(!best || penalty<best.penalty) best={x,y,penalty}
  }
  return best
}
