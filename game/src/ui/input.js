import {currentUnit,continueCampaign,turnOrder} from "../rules/campaign.js"
import {planMove,resolveTurn} from "../rules/combatResolver.js"
import {readThreat} from "./intentOverlay.js"
import {beginWalk,impact,shakeBoard,floatEvents,launchTrail} from "./battleMotion.js"
import {createChimes} from "./soundSynth.js"
import {adjacent, tiles, turnRight, coordinate, facingName} from "../rules/grid.js"
import {canTarget} from "../rules/hitChance.js"
import {inspectAction,renderBoard} from "./boardRenderer.js"
import {drawHud, orderDetails} from "./hud.js"
import {drawCurtain, spokenManual, battleSummary} from "./screens.js"
import {box,ink} from "./ink.js"

const arrows = {ArrowLeft:-1,ArrowRight:1,ArrowUp:-12,ArrowDown:12}
const hotkeys = new Set(["h","l","m","z","t","r","f","n","Tab","Escape","Enter"," ","1","2","3","4"])

function announce(state, ui, action) {
  if (ui.help) return spokenManual(ui.page)
  if (ui.history) return state.log.slice(ui.page*10,ui.page*10+10).join(". ")
  if (state.result) {
    const report = battleSummary(state)
    return [report.title,report.message,...report.stats,"Enter. "+report.button].join(". ")
  }
  if (ui.inspect) {
    const unit = ui.inspect
    return [unit.type,coordinate(unit.p),unit.hp+" health",facingName(unit.face),
      unit.skills.map(k => k.name).join(", "),"Escape to return"].join(". ")
  }
  const {u,p,t,skill} = action
  const lines = [
    "Turn " + state.round, u.type, u.hp+" HP", "Facing " + facingName(u.face),
    skill.name, coordinate(p), t ? t.type+" "+t.hp+" HP" : "",
    ...orderDetails(state,ui,action),state.log[0]
  ]
  return lines.filter(Boolean).join(". ")
}

export function startBattle(canvas,scene) {
  const c = canvas.getContext("2d")
  const reader = document.getElementById("orders")
  const audio = createChimes()
  const ui = {
    slot:scene.slot, cursor:scene.cursor,
    help:false, history:false, page:0, inspect:null,
    moved:false, rotated:false, danger:false, armed:false, warning:"",
    effects:[], walk:null, shake:-500, muted:false,
    reduced:matchMedia("(prefers-reduced-motion: reduce)").matches
  }
  let base = scene.s
  let s = base
  let timer, frame

  function paint() {
    const a=s.result?null:inspectAction(s,ui)
    box(c,0,0,1280,800,ink)
    c.save()
    if (!ui.reduced) shakeBoard(c,ui)
    renderBoard(c,s,ui,a)
    c.restore()
    drawHud(c,s,ui,a)
    const busy=floatEvents(c,ui)
    drawCurtain(c,s,ui)
    cancelAnimationFrame(frame)
    if(busy) frame=requestAnimationFrame(paint)
    const message = announce(s,ui,a)
    if (reader.textContent !== message) reader.textContent = message
    const status = {
      steps:s.steps, result:s.result, level:s.level, turn:s.round, hp:s.units.map(unit => unit.hp),
      inspect:Boolean(ui.inspect), ready:!s.result && !a.u.side,
      actor:a?.u.id, face:a?.u.face, cursor:ui.cursor, slot:ui.slot,
      moved:ui.moved, help:ui.help, page:ui.page, muted:ui.muted, history:ui.history,
      armed:ui.armed, danger:ui.danger, warning:ui.warning, reduced:ui.reduced
    }
    canvas.dataset.state = JSON.stringify(status)
  }

  function scheduleEnemy() {
    clearTimeout(timer)
    if(s.result || !currentUnit(s).side || ui.help || ui.history) return
    const plan=readThreat(s)
    timer=setTimeout(()=>{
      const ms=ui.reduced ? 0 : beginWalk(ui,plan.foe.id,plan.path)
      if(ms) audio.play("step")
      paint()
      timer=setTimeout(()=>{
        if (!ui.reduced) launchTrail(ui,{...plan.foe,p:plan.to},plan.target,plan.slot)
        next(resolveTurn(s,plan))
      },ms+80)
    },570)
  }

  function clearAim() {
    ui.armed = false
    ui.warning = ""
    ui.inspect = null
  }

  function undo() {
    s = base
    clearAim()
    Object.assign(ui, {
      walk:null, moved:false, rotated:false, slot:0,
      cursor:currentUnit(s)?.p ?? 0
    })
    paint()
  }

  function next(state) {
    if (!state) throw Error("Cannot commit the displayed order")
    base = state
    if (state.steps) impact(ui,state,audio)
    else {
      ui.effects = []
      ui.trail = null
      ui.danger = false
    }
    undo()
    scheduleEnemy()
  }

  function confirm(wait = false) {
    const view = inspectAction(s,ui)
    const {u,p,route,valid,friendly} = view
    if (wait || valid) {
      if (!wait && friendly && !ui.armed) {
        ui.armed = true
        audio.play("pick")
        return paint()
      }
      const order = {to:u.p, slot:wait ? 3 : ui.slot, target:p, face:u.face}
      if (!wait && !ui.reduced) launchTrail(ui,u,p,ui.slot)
      return next(resolveTurn(base,order))
    }
    if (!route) {
      ui.warning = view.issue
      return paint()
    }
    clearAim()
    if (!ui.reduced) beginWalk(ui,u.id,route.path)
    audio.play("step")
    s = planMove(base,p,ui.rotated ? u.face : undefined).s
    ui.moved = true
    paint()
  }

  function cycleTarget() {
    const unit = currentUnit(s)
    const ability = unit.skills[ui.slot]
    const legal = tiles.filter(p => canTarget(s,unit,p,ability,ui.moved))
    if (!legal.length) {
      ui.warning = "No targets · try moving first"
      return
    }
    const occupied = legal.filter(p => s.units.some(t => t.hp && t.p === p && t.side))
    const choices = ability.aim === "ground" && occupied.length ? occupied : legal
    ui.cursor = choices[(choices.indexOf(ui.cursor)+1) % choices.length]
  }

  function inspectNext() {
    const order = s.order.map(id => s.units[id]).filter(unit => unit.hp)
    const index = order.findIndex(unit => unit.p === ui.cursor)
    ui.inspect = order[(index+1) % order.length]
    ui.cursor = ui.inspect.p
  }

  function panel(key) {
    const paging = key === "ArrowLeft" || key === "ArrowRight"
    if (paging) {
      const count = ui.help ? 3 : Math.ceil(s.log.length / 10)
      const delta = key === "ArrowLeft" ? -1 : 1
      ui.page = (ui.page + count + delta) % count
    } else {
      ui.help = key === "h" && !ui.help
      ui.history = key === "l" && !ui.history
      ui.page = 0
      ui.walk = null
      scheduleEnemy()
    }
    paint()
  }

  function command(key) {
    if (key === "m") {
      ui.muted = audio.toggle()
      return paint()
    }
    if (key !== "f") clearAim()
    if (key === "h" || key === "l") return panel(key)
    if (ui.help || ui.history) {
      if (["Escape","ArrowLeft","ArrowRight"].includes(key)) panel(key)
      return
    }
    if (s.result) {
      if (key === "Enter" || key === " ") next(continueCampaign(s))
      return
    }
    const unit = currentUnit(s)
    if (unit.side) return
    switch (key) {
      case "Enter": case "4": case " ": return confirm(true)
      case "z": return undo()
      case "f":
        ui.inspect = null
        return confirm()
      case "Escape": ui.slot = 0; break
      case "Tab": inspectNext(); break
      case "n": cycleTarget(); break
      case "t": ui.danger = !ui.danger; break
      case "r":
        s = planMove(base,unit.p,turnRight(unit.face)).s
        ui.rotated = true
        break
      case "1": case "2": case "3":
        ui.slot = Number(key)-1
        audio.play("pick")
        break
      default: {
        const dest = ui.cursor + arrows[key]
        if (adjacent(ui.cursor).includes(dest)) ui.cursor = dest
      }
    }
    paint()
  }
  window.addEventListener("keydown",event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey && event.key === "Tab") return
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
    if (!hotkeys.has(key) && !(key in arrows)) return
    event.preventDefault()
    audio.unlock()
    if (!event.repeat || key in arrows) command(key)
  })
  canvas.oncontextmenu=e=>e.preventDefault()
  function point(event) {
    const click = event.type === "pointerdown"
    const rect = canvas.getBoundingClientRect()
    const x = (event.clientX-rect.left)*canvas.width/rect.width
    const y = (event.clientY-rect.top)*canvas.height/rect.height
    const inside = (left,top,w,h) => x>=left && x<left+w && y>=top && y<top+h
    if (click) audio.unlock()
    if (ui.help || ui.history) {
      if (!click) return
      if (inside(169,635,184,63)) return command("ArrowLeft")
      if (inside(927,635,184,63)) return command("ArrowRight")
      return command("Escape")
    }
    if (click && inside(1210,17,48,45)) return command("h")
    if (s.result) {
      if (click && inside(437,567,406,60)) command("Enter")
      return
    }
    if (click && event.button === 2) return command("z")
    if (click && inside(945,610,320,125)) return command("l")
    if (click && inside(740,744,95,48)) return command("m")
    if (currentUnit(s).side) return
    if (inside(16,123,912,608)) {
      const dest = Math.floor((x-16)/76) + 12*Math.floor((y-123)/76)
      if (!click && (ui.inspect || dest === ui.cursor)) return
      if (dest !== ui.cursor || ui.inspect) clearAim()
      ui.cursor = dest
      return click ? confirm() : paint()
    }
    if (!click) return
    if (inside(636,85,142,30)) return command("t")
    if (inside(330,8,605,64)) {
      const slot = Math.floor((x-330)/77)
      const selected = turnOrder(s)[slot]
      if (!selected || (x-330)%77 >= 66) return
      clearAim()
      ui.inspect = selected
      ui.cursor = selected.p
      return paint()
    }
    if (ui.inspect && inside(958,107,292,499)) return command("Escape")
    if (inside(1163,138,86,32)) return command("r")
    if (inside(959,236,290,220) && (y-236)%57 < 49) {
      return command(String(1+Math.floor((y-236)/57)))
    }
    if (inside(946,746,317,43)) command(ui.moved || ui.rotated ? "z" : "4")
  }
  canvas.onpointermove = point
  canvas.onpointerdown = point
  paint()
  scheduleEnemy()
}
