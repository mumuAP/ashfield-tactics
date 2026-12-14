import {currentUnit,beginChapter} from "../rules/campaign.js"
import {planMove,resolveTurn} from "../rules/combatResolver.js"
import {planIntent} from "../rules/enemyAi.js"
import {adjacent} from "../rules/grid.js"
import {inspectAction,renderBoard} from "./boardRenderer.js"
import {drawCurtain,drawHud} from "./hud.js"
import {box,ink} from "./ink.js"

export function startBattle(canvas,scene) {
  const c=canvas.getContext("2d")
  const ui={slot:scene.slot,cursor:scene.cursor,help:false,moved:false}
  let base=scene.s, s=base
  let timer

  function paint() {
    const a=s.result?null:inspectAction(s,ui)
    box(c,0,0,1280,800,ink)
    renderBoard(c,s,ui,a)
    drawHud(c,s,ui,a)
    drawCurtain(c,s,ui)
    canvas.dataset.state=JSON.stringify({steps:s.steps,result:s.result,level:s.level,ready:!currentUnit(s)?.side})
  }

  function next(state) {
    base=s=state
    ui.moved=false
    ui.cursor=currentUnit(s)?.p??0
    ui.slot=0
    paint()
    clearTimeout(timer)
    if(!s.result && currentUnit(s).side && !ui.help) {
      timer=setTimeout(()=>next(resolveTurn(s,planIntent(s))),520)
    }
  }

  function undo() {
    s=base
    ui.slot=0
    ui.moved=false
    ui.cursor=currentUnit(s).p
    paint()
  }

  function confirm(wait=false) {
    const a=inspectAction(s,ui)
    if(wait || a.valid) {
      next(resolveTurn(base,{to:a.u.p,slot:wait?3:ui.slot,target:a.p}))
    } else if(a.route) {
      s=planMove(s,a.p).s
      ui.moved=true
      paint()
    }
  }

  function command(key) {
    if(key==="h" || ui.help && key==="Escape") {
      ui.help=!ui.help
      clearTimeout(timer)
      if(!ui.help && !s.result && currentUnit(s).side) next(s)
    } else if(ui.help) return
    else if(s.result) {
      if(["Enter"," "].includes(key)) next(beginChapter(s.seed))
    } else if(currentUnit(s).side) return
    else if([" ","Enter","4"].includes(key)) confirm(true)
    else if(key==="z") undo()
    else if(key==="Escape") ui.slot=0
    else if(key==="f") confirm()
    else if(["1","2","3"].includes(key)) ui.slot=Number(key)-1
    else if(key==="Tab") {
      const units=s.units.filter(u=>u.hp)
      ui.cursor=units[(units.findIndex(u=>u.p===ui.cursor)+1)%units.length].p
    } else {
      const q=ui.cursor+({ArrowLeft:-1,ArrowRight:1,ArrowUp:-12,ArrowDown:12})[key]
      if(adjacent(ui.cursor).includes(q)) ui.cursor=q
    }
    paint()
  }
  window.addEventListener("keydown",e=>{
    if(e.ctrlKey || e.metaKey || e.altKey) return
    e.preventDefault()
    if(!e.repeat || e.key.startsWith("Arrow")) command(e.key.length===1?e.key.toLowerCase():e.key)
  })
  canvas.oncontextmenu=e=>e.preventDefault()
  function point(e,click) {
    const b=canvas.getBoundingClientRect()
    const x=(e.clientX-b.left)*1280/b.width,y=(e.clientY-b.top)*800/b.height
    if(click && (ui.help || x>1205 && y<80)) return command("h")
    if(ui.help) return
    if(s.result) {
      if(click && x>437 && x<843 && y>555 && y<608) command("Enter")
      return
    }
    if(currentUnit(s).side) return
    if(click && e.button===2) return command("z")
    if(x>=16 && x<928 && y>=123 && y<731) {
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
}
