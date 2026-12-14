import {currentUnit,continueCampaign,turnOrder} from "../rules/campaign.js"
import {planMove,resolveTurn} from "../rules/combatResolver.js"
import {readThreat} from "./intentOverlay.js"
import {beginWalk,impact,shakeBoard,floatEvents,launchTrail} from "./battleMotion.js"
import {createChimes} from "./soundSynth.js"
import {adjacent} from "../rules/grid.js"
import {inspectAction,renderBoard} from "./boardRenderer.js"
import {drawHud} from "./hud.js"
import {drawCurtain} from "./screens.js"
import {box,ink} from "./ink.js"

export function startBattle(canvas,scene) {
  const c=canvas.getContext("2d")
  const ui={slot:scene.slot,cursor:scene.cursor,help:false,moved:false,
    effects:[],walk:null,shake:-500,muted:false,history:false,page:0}
  const audio=createChimes()
  let base=scene.s, s=base
  let timer,frame

  function paint() {
    const a=s.result?null:inspectAction(s,ui)
    box(c,0,0,1280,800,ink)
    c.save()
    shakeBoard(c,ui)
    renderBoard(c,s,ui,a)
    c.restore()
    drawHud(c,s,ui,a)
    const busy=floatEvents(c,ui)
    drawCurtain(c,s,ui)
    cancelAnimationFrame(frame)
    if(busy) frame=requestAnimationFrame(paint)
    canvas.dataset.state=JSON.stringify({steps:s.steps,result:s.result,level:s.level,inspect:!!ui.inspect,
      ready:!currentUnit(s)?.side,moved:ui.moved,help:ui.help,page:ui.page,muted:ui.muted,history:ui.history})
  }

  function scheduleEnemy() {
    clearTimeout(timer)
    if(s.result || !currentUnit(s).side || ui.help || ui.history) return
    const plan=readThreat(s)
    timer=setTimeout(()=>{
      const ms=beginWalk(ui,plan.foe.id,plan.path)
      if(ms) audio.play("step")
      paint()
      timer=setTimeout(()=>{
        launchTrail(ui,{...plan.foe,p:plan.to},plan.target,plan.slot)
        next(resolveTurn(s,plan))
      },ms+80)
    },570)
  }

  function next(state) {
    if(!state) return
    ui.walk=null
    ui.inspect=null
    if(state.steps) impact(ui,state,audio)
    else ui.effects=[]
    base=s=state
    ui.moved=false
    ui.cursor=currentUnit(s)?.p??0
    ui.slot=0
    paint()
    scheduleEnemy()
  }

  function undo() {
    s=base
    ui.walk=null
    ui.slot=0
    ui.moved=false
    ui.cursor=currentUnit(s).p
    paint()
  }

  function confirm(wait=false) {
    ui.inspect=null
    const a=inspectAction(s,ui)
    if(wait || a.valid) {
      if(!wait) launchTrail(ui,a.u,a.p,ui.slot)
      next(resolveTurn(base,{to:a.u.p,slot:wait?3:ui.slot,target:a.p}))
    } else if(a.route) {
      beginWalk(ui,a.u.id,a.route.path)
      audio.play("step")
      s=planMove(s,a.p).s
      ui.moved=true
      paint()
    }
  }

  function command(key) {
    if(!["Tab","m"].includes(key)) ui.inspect=null
    if(key==="m") ui.muted=audio.toggle()
    else if(ui.help && ["ArrowLeft","ArrowRight"].includes(key)) {
      ui.page=(ui.page+(key==="ArrowRight"?1:2))%3
    }
    else if(key==="h" || key==="l" || (ui.help || ui.history) && key==="Escape") {
      ui.help=key==="h" && !ui.help
      ui.history=key==="l" && !ui.history
      ui.page=0
      clearTimeout(timer)
      ui.walk=null
      scheduleEnemy()
    } else if(ui.help || ui.history) return
    else if(s.result) {
      if(["Enter"," "].includes(key)) next(continueCampaign(s))
    } else if(currentUnit(s).side) return
    else if([" ","Enter","4"].includes(key)) confirm(true)
    else if(key==="z") undo()
    else if(key==="Escape") ui.slot=0
    else if(key==="f") confirm()
    else if(["1","2","3"].includes(key)) {
      audio.play("pick")
      ui.slot=Number(key)-1
    }
    else if(key==="Tab") {
      const units=s.order.map(id=>s.units[id]).filter(u=>u.hp)
      ui.cursor=units[(units.findIndex(u=>u.p===ui.cursor)+1)%units.length].p
      ui.inspect=units.find(u=>u.p===ui.cursor)
    } else {
      const q=ui.cursor+({ArrowLeft:-1,ArrowRight:1,ArrowUp:-12,ArrowDown:12})[key]
      if(adjacent(ui.cursor).includes(q)) ui.cursor=q
    }
    paint()
  }
  window.addEventListener("keydown",e=>{
    if(e.ctrlKey || e.metaKey || e.altKey) return
    audio.unlock()
    e.preventDefault()
    if(!e.repeat || e.key.startsWith("Arrow")) command(e.key.length===1?e.key.toLowerCase():e.key)
  })
  canvas.oncontextmenu=e=>e.preventDefault()
  function point(e,click) {
    const b=canvas.getBoundingClientRect()
    const x=(e.clientX-b.left)*1280/b.width,y=(e.clientY-b.top)*800/b.height
    if(click) audio.unlock()
    if(click && ui.help && y>635 && y<698) {
      if(x>=169 && x<=353) return command("ArrowLeft")
      if(x>=927 && x<=1111) return command("ArrowRight")
    }
    if(click && ui.history) return command("l")
    if(click && (ui.help || x>1205 && y<80)) return command("h")
    if(ui.help || ui.history) return
    if(s.result) {
      if(click && x>437 && x<843 && y>567 && y<627) command("Enter")
      return
    }
    if(click && e.button===2) return command("z")
    if(click && x>945 && y>610 && y<735) return command("l")
    if(click && x>=740 && x<835 && y>744) return command("m")
    if(currentUnit(s).side) return
    if(click && x>=330 && x<935 && y<77) {
      ui.inspect=turnOrder(s)[Math.floor((x-330)/77)]
      ui.cursor=ui.inspect.p
      paint()
      return
    }
    if(x>=16 && x<928 && y>=123 && y<731) {
      if(ui.inspect && !click) return
      ui.inspect=null
      ui.cursor=Math.floor((x-16)/76)+12*Math.floor((y-123)/76)
      if(click) confirm()
      paint()
    } else if(click && x>=959 && x<1249 && y>=236 && y<464) {
      command(String(1+Math.floor((y-236)/57)))
    } else if(click && x>945 && y>745) command(ui.moved?"z":"4")
  }
  canvas.onpointermove=e=>point(e,false)
  canvas.onpointerdown=e=>point(e,true)
  paint()
  scheduleEnemy()
}
