import {X,Y,ink,gold,red,aqua,box,label,oval,line} from "./ink.js"

export function walkFrame(motion,id,now) {
  if(!motion || id!==motion.id) return null
  const {start,path,duration}=motion
  const progress=Math.max(0,(now-start)/duration)
  if(progress>=1) return {x:X(path.at(-1)),y:Y(path.at(-1))}
  const f=progress*(path.length-1)
  const i=Math.floor(f),t=f-i
  const a=path[i],b=path[i+1]
  return {x:X(a)+(X(b)-X(a))*t,y:Y(a)+(Y(b)-Y(a))*t-6*Math.sin(t*Math.PI)}
}

export function beginWalk(ui,id,path) {
  if(path.length<2) return 0
  const duration=Math.min(430,(path.length-1)*98)
  ui.walk={id,path,duration,start:performance.now()}
  return duration
}

export function impact(ui,s,audio) {
  const start=performance.now()
  const hits=s.events.filter(e=>e.loss)
  if(hits.length) ui.shake=start
  for(const [i,e] of s.events.entries()) {
    const stack=s.events.slice(0,i).filter(v=>Math.abs(X(v.p)-X(e.p))<150 && Math.abs(Y(v.p)-Y(e.p))<50).length
    ui.effects.push({...e,start,stack})
  }
  if(s.result) audio.play(s.result==="win"?"victory":"loss")
  else if(hits.length) audio.play("hit")
  else if(s.events.length) audio.play(s.events.some(e=>e.text.startsWith("Miss"))?"miss":"restore")
}

export function launchTrail(ui,u,target,slot) {
  if(slot===3 || u.p===target) return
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

export function floatEvents(c,ui) {
  const now=performance.now()
  if(ui.trail && !drawTrail(c,ui.trail,now)) ui.trail=null
  ui.effects=ui.effects.filter(e=>now-e.start<1220)
  for(const e of ui.effects) {
    const t=(now-e.start)/1220
    const w=Math.min(320,20+e.text.length*10)
    const x=Math.max(19+w/2,Math.min(924-w/2,X(e.p)))
    const y=Math.max(141,Math.min(713,Y(e.p)-30-t*37-e.stack*29))
    const color=e.loss?red:e.text.startsWith("Miss")?gold:aqua
    c.save()
    if(e.loss && t<0.24) {
      c.globalAlpha=1-t/0.24
      oval(c,X(e.p),Y(e.p),14+72*t,14+72*t,null,gold,4)
      for(let i=0;i<6;i++) {
        const dx=Math.sin(i*1.047),dy=Math.cos(i*1.047)
        const r=22+110*t
        line(c,gold,3,X(e.p)+dx*r,Y(e.p)+dy*r,X(e.p)+dx*(r+8),Y(e.p)+dy*(r+8))
      }
    }
    c.globalAlpha=Math.min(1,(1-t)*4)
    box(c,x-w/2,y-13,w,26,ink,color,5)
    label(c,e.text,x,y,18,color,"center",700,w-10)
    c.restore()
  }
  if(ui.walk && now>ui.walk.start+ui.walk.duration+150) ui.walk=null
  return ui.effects.length>0 || ui.walk || ui.trail
}
