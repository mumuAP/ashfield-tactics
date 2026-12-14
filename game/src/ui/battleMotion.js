import {X,Y,ink,gold,red,aqua,box,label,oval,line} from "./ink.js"

export function walkFrame(motion,id,now) {
  if (motion?.id !== id) return null
  const {path,start,duration} = motion
  const elapsed = Math.max(0,now-start)
  const last = path.length - 1
  if (elapsed >= duration || !last) return {x:X(path[last]),y:Y(path[last])}
  const position = elapsed * last / duration
  const step = Math.floor(position)
  const from = path[step], to = path[step+1]
  const t = position-step
  const blend = t*t*(3-2*t)
  return {
    x:X(from) + (X(to)-X(from))*blend,
    y:Y(from) + (Y(to)-Y(from))*blend - 5*Math.sin(Math.PI*t)
  }
}

export function beginWalk(ui,id,path) {
  if(ui.reduced || path.length<2) return 0
  const duration=Math.min(430,(path.length-1)*98)
  ui.walk={id,path,duration,start:performance.now()}
  return duration
}

const lifetime = 1300

// Prefer nearby, unoccupied label rows. Consider receipts still visible from the last turn.
export function placeReceipt(event, others, width) {
  const x = Math.max(20+width/2,Math.min(924-width/2,X(event.p)))
  const origin = Y(event.p)
  for (let lane=0; lane<20; lane++) {
    for (const sign of [-1,1]) {
      const y = origin + sign*(30 + lane*32)
      if (y < 148 || y > 712) continue
      const overlap = others.some(item =>
        Math.abs(item.x-x) < (width+item.width)/2+3 && Math.abs(item.y-y) < 31)
      if (!overlap) return {x,y,width}
    }
  }
  return null
}

export function impact(ui,state,audio) {
  const start = performance.now()
  const hit = state.events.some(event => event.loss)
  const missed = state.events.some(event => event.text.startsWith("Miss"))
  if (hit && !ui.reduced) ui.shake = start
  ui.effects = ui.effects.filter(item => start-item.start < lifetime)
  for (const event of state.events) {
    const width = Math.min(320,20+event.text.length*10)
    const place = placeReceipt(event,ui.effects,width)
    if (place) ui.effects.push({...event,...place,start})
  }
  if (state.result) audio.play(state.result === "win" ? "victory" : "loss")
  else if (hit) audio.play("hit")
  else if (missed) audio.play("miss")
  else if (state.events.length) audio.play("restore")
}

export function launchTrail(ui,u,target,slot) {
  if(ui.reduced || slot===3 || u.p===target) return
  ui.trail={from:u.p,to:target,start:performance.now(),school:u.type}
}

function drawTrail(c,trail,now) {
  const {from,to,start,school}=trail
  const t=(now-start)/300
  if(t>1) return false
  const dx=X(to)-X(from),dy=Y(to)-Y(from)
  const ranged=Math.hypot(dx,dy)>100
  const color=({Pyre:"#ffae48",Shaman:"#f08ce5",Oracle:"#86ffcd",Ranger:aqua})[school]||gold
  c.save()
  c.globalAlpha=(1-t)*0.88
  if(ranged) {
    const x=X(from),y=Y(from)
    c.lineCap="round"
    for(let i=0;i<6;i++) {
      const p=Math.min(1,t*3)-i*0.055
      if(p<=0) continue
      const h=18*Math.sin(p*Math.PI)
      oval(c,x+dx*p,y+dy*p-h,7-i,7-i,i?color:"#fffcea")
    }
    c.globalAlpha*=0.35
    line(c,color,3,x+dx*0.2,y+dy*0.2,x+dx*0.8,y+dy*0.8)
  } else {
    c.translate(X(to),Y(to))
    c.rotate(Math.atan2(dy,dx))
    line(c,color,6,-31+t*25,-27,-18+t*25,0,-34+t*25,29)
    line(c,"#fff7da",2,-30+t*25,-27,-17+t*25,0,-33+t*25,29)
  }
  c.restore()
  return true
}

export function shakeBoard(c,ui) {
  const elapsed=performance.now()-ui.shake
  if(elapsed<155) {
    const r=(155-elapsed)/48
    c.translate(Math.round(Math.cos(elapsed/10)*r),Math.round(Math.sin(elapsed/8)*r))
  }
}

function sparks(c,tile,t) {
  const x = X(tile), y = Y(tile)
  const radius = 16+18*t
  c.globalAlpha = 1-t
  oval(c,x,y,radius,radius,null,gold,4)
  for (let i=0; i<6; i++) {
    const angle = Math.PI*i/3
    const dx = Math.sin(angle), dy = Math.cos(angle)
    const r = radius+6
    line(c,gold,3,x+dx*r,y+dy*r,x+dx*(r+8),y+dy*(r+8))
  }
}

export function floatEvents(c,ui) {
  const now = performance.now()
  if (ui.trail && !drawTrail(c,ui.trail,now)) ui.trail = null
  if (ui.walk && now >= ui.walk.start+ui.walk.duration) ui.walk = null
  ui.effects = ui.effects.filter(item => now-item.start < lifetime)
  for (const item of ui.effects) {
    const {x,width,p,text,loss} = item
    const t = (now-item.start)/lifetime
    const y = item.y - (ui.reduced ? 0 : 5*t)
    const tint = loss ? red : text.startsWith("Miss") ? gold : aqua
    c.save()
    if (!ui.reduced && loss && t < 0.2) sparks(c,p,t*5)
    c.globalAlpha = ui.reduced ? 1 : Math.min(1,(1-t)*5)
    box(c,x-width/2,y-13,width,26,ink,tint,5)
    label(c,text,x,y,18,tint,"center",700,width-10)
    c.restore()
  }
  return Boolean(ui.effects.length || ui.walk || ui.trail)
}
