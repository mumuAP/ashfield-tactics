import assert from "node:assert/strict"
import {beginChapter,chapters,currentUnit,continueCampaign,turnOrder} from "../game/src/rules/campaign.js"
import {planMove,resolveTurn} from "../game/src/rules/combatResolver.js"
import {planIntent,nextThreat} from "../game/src/rules/enemyAi.js"
import {lineOfSight,tiles,coordinate,adjacent,turnRight,direction} from "../game/src/rules/grid.js"
import {damagePreview,reach,footprint,canTarget} from "../game/src/rules/hitChance.js"
import {attacksAfterMove,forecastArea,dangerMap,predictStrike} from "../game/src/rules/tacticalPreview.js"
import {targetProblem} from "../game/src/rules/hitChance.js"
import {battleSummary} from "../game/src/ui/screens.js"
import {inspectAction} from "../game/src/ui/boardRenderer.js"
import {orderDetails} from "../game/src/ui/hud.js"
import {movementPaths,entryDamage} from "../game/src/rules/pathfinding.js"
import {fireFront,spreadFire,wound} from "../game/src/rules/statusEffects.js"
import {previewAnchor,threatCaption} from "../game/src/ui/intentOverlay.js"
import {walkFrame,placeReceipt,beginWalk,impact,launchTrail} from "../game/src/ui/battleMotion.js"
import {X,Y} from "../game/src/ui/ink.js"
import {replayBattle} from "../game/src/ui/shotScenes.js"

function checkGeometry() {
  const state = beginChapter()
  assert.equal(coordinate(0),"A1")
  assert.equal(coordinate(95),"L8")
  assert.deepEqual(adjacent(0),[1,12])
  assert(!adjacent(11).includes(12))
  assert(!lineOfSight(state,45,47))
  assert(lineOfSight(state,39,43))
  for (const tile of tiles) {
    for (const neighbor of adjacent(tile)) {
      assert(adjacent(neighbor).includes(tile))
      assert.equal(direction(tile,neighbor),neighbor-tile)
    }
    for (const other of tiles) {
      assert.equal(lineOfSight(state,tile,other),lineOfSight(state,other,tile))
    }
  }
  const ranger = currentUnit(state)
  const bow = ranger.skills[0]
  assert.equal(reach(state,ranger,bow),5)
  assert.equal(reach(state,{...ranger,p:4},bow),6)
  const warden = state.units[1]
  assert.equal(reach(state,{...warden,p:4},warden.skills[0]),1)
  assert.equal(planMove(state,42).route.cost,3)
  assert.equal(planMove(state,30),null)
  assert.equal(planMove(state,62),null)
  state.units[2].p = 60
  assert.equal(planMove(state,62).route.cost,4)
}

function checkTransactionBoundary() {
  const start = beginChapter()
  const snapshot = structuredClone(start)
  const shot = {to:39,slot:0,target:43}
  for (const bad of [null,undefined,{}, {slot:"0"},{slot:-1},{slot:4},{face:2},
    {to:30},{to:62},{to:96},{target:39},{target:30},{target:96},{target:-1},
    {target:42.2},{to:40,slot:2}]) {
    const request = bad && Object.keys(bad).length ? {...shot,...bad} : bad
    assert.equal(resolveTurn(start,request),null,JSON.stringify(request))
  }
  const actor = currentUnit(start)
  let face = actor.face
  for (let i=0; i<4; i++) {
    face = turnRight(face)
    const preview = planMove(start,40,face).s
    assert.equal(currentUnit(preview).face,face)
    assert.equal(preview.rng,start.rng)
    const wait = resolveTurn(start,{to:40,face,slot:3})
    assert.equal(wait.units[0].face,face)
    assert.equal(wait.units[0].p,40)
    assert.equal(wait.steps,1)
    const strike = resolveTurn(start,{...shot,face})
    assert.equal(strike.units[0].face,1,"Attack sets facing")
  }
  assert.equal(face,actor.face)
  assert.deepEqual(start,snapshot)
}

function checkCoverage() {
  const state = beginChapter()
  const before = structuredClone(state)
  const exposure = dangerMap(state)
  const threat = nextThreat(state)
  assert(exposure.get(threat.target).includes(threat.foe))
  assert.deepEqual(threat.path,movementPaths(state,threat.foe).get(threat.to).path)
  for (const foe of state.units.filter(v => v.side)) {
    const single = dangerMap(state,foe)
    for (const tile of tiles) {
      const list = exposure.get(tile) ?? []
      assert.equal(list.includes(foe),single.has(tile))
      assert.equal(new Set(list).size,list.length)
      if (state.land[tile] === "#") assert(!list.length)
    }
  }
  assert.deepEqual(before,state)
  const end = beginChapter()
  end.round = 24
  end.queue = [0]
  assert.equal(turnOrder(end).length,1)
  assert.equal(nextThreat(end),null)
}

function checkHazards() {
  const state = beginChapter()
  const ranger = currentUnit(state)
  assert.equal(entryDamage(beginChapter(1,2),40),3)
  assert.equal(entryDamage(state,42),0)
  state.fire[40] = 3
  assert.equal(planMove(state,40).s.units[0].hp,ranger.hp-3)
  ranger.hp = 3
  assert(!planMove(state,40))
  const detour = planMove(state,41).route
  assert.equal(detour.loss,0)
  assert(!detour.path.includes(40))
  const combo = replayBattle("combo",1).s
  assert.equal(combo.fire[43],3)
  spreadFire(combo)
  assert.equal(combo.fire[44],2)
  assert(!combo.fire[30])
  assert(!combo.fire[42],"Fire cannot spread onto bridge decking")
  const battle = replayBattle("battle",1).s
  assert.equal(battle.totals.pushes,1)
  assert.equal(battle.units[5].p,66)
  assert(battle.log.some(message => message.includes("Drowning")))
  assert.equal(movementPaths(battle,battle.units[6]).size,1)
}

function checkForecastPanel() {
  for (const name of ["battle","combo","duel"]) {
    const {s,slot,cursor} = replayBattle(name,1)
    const previous = structuredClone(s)
    const actor = currentUnit(s)
    const ability = actor.skills[slot]
    for (const tile of tiles) {
      const ui = {slot,cursor:tile,moved:false,danger:true}
      const display = inspectAction(s,ui)
      const text = orderDetails(s,ui,display)
      assert(text.every(v => typeof v === "string" && v.length && !/undefined|NaN/.test(v)))
      assert.equal(display.valid,canTarget(s,actor,tile,ability))
      assert.equal(display.issue,targetProblem(s,actor,tile,ability))
      if (display.route) assert.deepEqual(display.route,planMove(s,tile).route)
    }
    assert.deepEqual(s,previous)
    const shown = inspectAction(s,{slot,cursor})
    if (name === "battle") assert.equal(shown.forecast.ko,90)
    else assert(shown.options.length && shown.route)
  }
  const start = beginChapter()
  const step = resolveTurn(start,{to:39,slot:1,target:43})
  const warden = currentUnit(planMove(step,64).s)
  const preview = predictStrike(step,warden,step.units[5],warden.skills[1])
  assert.equal(preview.landing.loss,6)
  assert.equal(preview.min,11)
  assert.equal(preview.max,13)
  const target = step.units[5]
  const actual = resolveTurn(step,{to:64,slot:1,target:65})
  const inflicted = target.hp - actual.units[5].hp
  assert(inflicted >= preview.min && inflicted <= preview.max)
}

function checkBattleCombos() {
  const {s:turn} = replayBattle("combo",1)
  const kestrel = currentUnit(turn)
  const option = attacksAfterMove(turn,42,1)[0]
  assert.equal(option.min,10)
  assert(option.mods.includes("Ambush ×2"))
  const unpinned = {...option.target,pin:false}
  const adjacentKestrel = {...kestrel,p:42}
  const strike = kestrel.skills[1]
  assert.equal(damagePreview(turn,adjacentKestrel,unpinned,strike).min,5)
  const dashed = resolveTurn(turn,{to:kestrel.p,slot:2,target:17})
  assert.equal(dashed.units[kestrel.id].p,17)
  assert.match(dashed.events[0].text,/Dash/)
  const pinned = structuredClone(turn)
  currentUnit(pinned).pin = true
  assert.equal(resolveTurn(pinned,{to:kestrel.p,slot:2,target:17}),null)
  assert.match(targetProblem(pinned,currentUnit(pinned),17,kestrel.skills[2]),/Pinned/)
  const danger = structuredClone(turn)
  danger.fire[17] = 1
  currentUnit(danger).hp = 2
  const ui = {slot:2,cursor:17}
  const dash = inspectAction(danger,ui)
  assert(dash.lethal)
  assert.match(orderDetails(danger,ui,dash)[0],/KO Kestrel/)
  const fallen = resolveTurn(danger,{to:kestrel.p,slot:2,target:17})
  assert.equal(fallen.units[kestrel.id].hp,0)
  assert.equal(fallen.events[0].loss,2)
  assert.match(fallen.events[0].text,/KO/)

  const state = beginChapter()
  const archer = currentUnit(state)
  for (const [face,min,hit] of [[-1,6,90],[12,8,95],[-12,8,95],[1,9,95]]) {
    const victim = {...state.units[6],face}
    const shot = damagePreview(state,archer,victim,archer.skills[0])
    assert.equal(shot.min,min)
    assert.equal(shot.hit,hit)
    assert.deepEqual(shot.rolls,[min,min+1,min+2])
  }
}

function checkFireAndProtection() {
  const {s:state} = replayBattle("battle",1)
  const caster = currentUnit(state)
  const [,cross,strip] = caster.skills
  assert(forecastArea(state,caster,63,cross).friendly)
  assert.equal(footprint(state,62,63,strip).length,2)
  const burning = resolveTurn(state,{to:62,slot:1,target:51})
  assert(burning.fire[50])
  burning.fire[62] = 2
  burning.fire[66] = 3
  const hp = burning.units[2].hp
  const wet = burning.units[5].hp
  const before = structuredClone(burning)
  const front = fireFront(burning)
  assert.deepEqual(burning,before)
  assert(!front.burning.includes(66))
  spreadFire(burning)
  assert.deepEqual(front.next,burning.fire)
  assert.equal(burning.units[2].hp,hp-3)
  assert.equal(burning.units[5].hp,wet)
  assert(!burning.fire[66])
  spreadFire(burning)
  spreadFire(burning)
  assert.deepEqual(burning.fire,{})

  const overlap = beginChapter()
  overlap.fire = {39:2,41:3}
  overlap.units[5].p = 40
  spreadFire(overlap)
  assert.equal(overlap.fire[40],2,"Stronger neighboring flame wins")
  assert.equal(overlap.units[5].hp,16,"Fresh fire waits until the next round")
  assert(!overlap.fire[28],"New fire cannot spread again immediately")
  spreadFire(overlap)
  assert.equal(overlap.units[5].hp,13)

  // Two allies in a cross share one adjacent guard. Only the first hit redirects.
  const shield = state.units[1]
  shield.p = 51
  shield.guard = true
  state.units[0].p = 39
  state.units[3].p = 50
  const preview = forecastArea(state,caster,51,cross)
  const protectedHits = preview.contacts.filter(hit => hit.target.id !== hit.recipient.id)
  assert.equal(protectedHits.length,1)
  assert.equal(protectedHits[0].recipient.id,shield.id)
  assert(preview.losses.has(50))
  assert(shield.guard,"Hover cannot spend a charge")
  const actual = resolveTurn(state,{to:62,slot:1,target:51})
  assert.equal(actual.totals.intercepts,1)
  assert(!actual.units[shield.id].guard)
}

function checkPushOutcomes() {
  const state = replayBattle("battle",1).s
  const shield = state.units[1]
  const victim = state.units[5]
  victim.p = 65
  victim.hp = 6
  const bash = () => predictStrike(state,shield,victim,shield.skills[1])
  const conditional = bash()
  assert.deepEqual(conditional.rolls,[11,6,7])
  assert.deepEqual([conditional.min,conditional.max],[6,11])
  assert.equal(conditional.ko,conditional.hit)
  assert(conditional.effects.includes("Push if alive"))
  victim.hp = 5
  assert.equal(bash().landing,null)
  assert(!bash().mods.includes("Water +6"))
  victim.hp = 16
  state.units[6].p = 66
  assert(bash().effects.includes("Push blocked"))
  state.units[6].guard = true
  assert.equal(bash().recipient.id,6)
  assert.equal(bash().landing,null)
}

function checkSupportAndMisses() {
  const s = beginChapter()
  const u = currentUnit(s)
  const shield=structuredClone(s)
  shield.queue=[1,5,0,2,3,4,6,7,8,9]
  shield.units[1].p=51
  shield.units[5].p=40
  const defended=resolveTurn(shield,{to:51,slot:2,target:51})
  assert(defended.units[1].guard)
  const intercepted=resolveTurn(defended,{to:40,slot:0,target:39})
  assert.equal(intercepted.units[0].hp,u.hp)
  assert(intercepted.units[1].hp<shield.units[1].hp)
  assert(!intercepted.units[1].guard)
  assert.equal(intercepted.totals.intercepts,1)
  const support=structuredClone(s)
  support.queue=[3,0,1,2,4,5,6,7,8,9]
  support.units[0].pin=true
  support.units[0].hp=8
  support.fire[39]=2
  const healed=resolveTurn(support,{to:25,slot:1,target:39})
  assert.equal(healed.units[0].hp,17)
  assert.equal(healed.totals.restored,9)
  const clean=resolveTurn(support,{to:25,slot:2,target:39})
  assert(!clean.units[0].pin && clean.units[0].haste && !clean.fire[39])
  assert.equal(movementPaths(clean,currentUnit(clean)).get(11),undefined)
  assert(Array.from(movementPaths(clean,currentUnit(clean)).values()).some(r=>r.cost===6))
  const cover=beginChapter(1600)
  cover.units[6].p=26
  cover.units[6].face=1
  const chance=damagePreview(cover,u,cover.units[6],u.skills[0])
  assert.equal(chance.hit,70)
  const missed=resolveTurn(cover,{to:39,slot:0,target:26})
  assert.match(missed.log[0],/Miss .*Forest −20% .*\d+ vs 70/)
  assert.equal(missed.events[0].text,missed.log[0])
  assert.equal(missed.log[0],"Miss · Forest −20% · 86 vs 70 · C3")
  assert.equal(missed.totals.attempts,1)
  assert.equal(missed.totals.hits,0)
}

function checkHostileProjection() {
  const state = beginChapter()
  state.queue = [3]
  state.units[5].hp = 3
  state.fire[65] = 2
  const before = structuredClone(state)
  const plan = nextThreat(state)
  assert.equal(plan.round,2)
  assert.equal(plan.foe.id,6,"Skip an attacker that burns out before acting")
  assert.match(threatCaption(state),/^T2 /)
  assert.deepEqual(state,before)
  let after = state
  while (!currentUnit(after).side) after = resolveTurn(after,{to:currentUnit(after).p,slot:3})
  assert.deepEqual(nextThreat(after),plan)
  for (const unit of state.units) if (unit.side && unit.id !== 5) unit.hp = 0
  assert.equal(nextThreat(state),null)
  assert.equal(resolveTurn(state,{to:25,slot:3}).result,"win")

  const guarded = beginChapter()
  guarded.units[1].p = 51
  guarded.units[1].guard = true
  guarded.units[5].p = 40
  guarded.units[5].pin = true
  guarded.queue = [5,1,0]
  const redirect = nextThreat(guarded)
  assert.equal(redirect.target,39)
  assert.equal(redirect.hit.recipient.id,1)
  assert.match(threatCaption(guarded),/Warden/)
  guarded.queue = [0,1,5]
  assert.equal(nextThreat(guarded).hit.recipient.id,0,"Guard expires on Warden initiative")
  assert(guarded.units[1].guard)
}

function checkPresentation() {
  const scene = replayBattle("battle",1)
  for (const tile of tiles) {
    const anchor = previewAnchor(scene.s,tile)
    if (!anchor) continue
    assert(anchor.x >= 160 && anchor.x <= 784)
    assert(anchor.y >= 150 && anchor.y <= 704)
    for (const unit of scene.s.units) {
      assert(Math.abs(X(unit.p)-anchor.x) >= 180 || Math.abs(Y(unit.p)-anchor.y) >= 64)
    }
  }
  assert(previewAnchor(scene.s,scene.cursor))
  assert.equal(previewAnchor(scene.s,scene.cursor,tiles),null)
  const placed = []
  for (const p of [0,0,1,1,11,11,95,95,94,94]) {
    const spot = placeReceipt({p},placed,260)
    assert(spot && spot.y >= 148 && spot.y <= 712)
    assert(spot.x-130 >= 16 && spot.x+130 <= 928)
    assert(placed.every(other => Math.abs(other.y-spot.y) >= 31 || Math.abs(other.x-spot.x) >= 263))
    placed.push(spot)
  }
  const path = [39,40,41]
  const motion = {path,id:0,start:100,duration:200}
  assert.equal(walkFrame(motion,1,150),null)
  for (const [stamp,p] of [[0,39],[100,39],[200,40],[300,41],[500,41]]) {
    assert.deepEqual(walkFrame(motion,0,stamp),{x:X(p),y:Y(p)})
  }
  const ui = {effects:[],reduced:true}
  const played = []
  assert.equal(beginWalk(ui,0,path),0)
  launchTrail(ui,scene.s.units[2],66,0)
  impact(ui,scene.s,{play:cue => played.push(cue)})
  assert(!ui.walk && !ui.trail && !ui.shake)
  assert.equal(ui.effects.length,scene.s.events.length)
  assert.deepEqual(played,["hit"])
}

function checkFinale() {
  const keep = beginChapter(1,2)
  const boss = keep.units[5]
  boss.hp = 23
  boss.p = 30
  keep.units[6].p = 32
  const shot = {to:26,slot:2,target:30}
  const angry = resolveTurn(keep,shot)
  const regent = angry.units[5]
  assert(regent.enraged)
  assert.equal(regent.skills[0].max,4)
  assert.equal(regent.skills[0].power,boss.skills[0].power+3)
  wound(angry,regent,1,"Burn")
  assert.equal(regent.move,boss.move+1,"Phase change cannot stack")
  assert.equal(angry.events.filter(e => e.text.includes("Phase II")).length,1)
  boss.hp = 1
  const won = resolveTurn(keep,shot)
  assert.equal(won.result,"win")
  assert.equal(won.events[0].loss,1)
  assert(!won.units[5].enraged)
  assert(won.units.some(t => t.hp && t.side))
  assert.equal(planIntent(won),null)
  assert.equal(movementPaths(won,won.units[0]).size,0)
  assert.deepEqual(replayBattle("duel",1),replayBattle("boss",1))
  const end = replayBattle("victory",1).s
  assert.equal(end.result,"win")
  assert.equal(end.record.length,2)
  assert.deepEqual(continueCampaign(end),beginChapter(1))
  const last = beginChapter(1,2,end.record)
  last.round = 24
  last.queue = [0]
  const timeout = resolveTurn(last,{to:26,slot:3})
  assert.equal(timeout.result,"loss")
  assert.match(battleSummary(timeout).message,/Nightfall/)
  assert.deepEqual(continueCampaign(timeout),beginChapter(1,2,end.record))
  last.units[5].hp = 3
  last.fire[last.units[5].p] = 1
  const victory = resolveTurn(last,{to:26,slot:3})
  assert.equal(victory.result,"win","Final fire tick precedes nightfall")
}
checkGeometry()
checkTransactionBoundary()
checkCoverage()
checkHazards()
checkForecastPanel()
checkBattleCombos()
checkFireAndProtection()
checkPushOutcomes()
checkHostileProjection()
checkPresentation()
checkSupportAndMisses()
checkFinale()
console.log("Terrain, ranges, combos, guard, fire, forecasts, labels, motion, misses, boss and retry passed")

function assertBoard(state) {
  const live = state.units.filter(unit => unit.hp)
  const positions = live.map(unit => unit.p)
  assert.equal(new Set(positions).size,live.length)
  assert.equal(new Set(state.queue).size,state.queue.length)
  assert(state.queue.every(id => state.units[id]?.hp > 0))
  assert(state.units.every(unit => unit.hp >= 0 && unit.hp <= unit.max))
  assert(positions.every(p => tiles.includes(p) && state.land[p] !== "#"))
  assert(state.round >= 1 && state.round <= 24)
  assert(state.totals.attempts >= state.totals.hits)
  assert(state.totals.hits >= state.totals.flanks)
  for (const [tile,ticks] of Object.entries(state.fire)) {
    assert.equal(state.land[tile],".")
    assert([1,2,3].includes(ticks))
  }
  if (state.result) {
    assert(!turnOrder(state).length)
    assert.equal(nextThreat(state),null)
    assert.equal(resolveTurn(state,{to:0,slot:3}),null)
  } else {
    assert.equal(turnOrder(state)[0],currentUnit(state))
  }
}

function duel(seed, level, passive = false) {
  let state = beginChapter(seed,level)
  const trace = []
  const limit = 24 * state.units.length
  assertBoard(state)
  while (!state.result) {
    assert(state.steps < limit, "No progress in chapter " + level)
    const before = structuredClone(state)
    const unit = currentUnit(state)
    const action = passive && !unit.side ? {to:unit.p,slot:3} : planIntent(state)
    if (unit.side) {
      const forecast = nextThreat(state)
      assert.equal(forecast.foe.id, unit.id)
      assert.equal(forecast.to,action.to)
      assert.equal(forecast.target,action.target)
    }
    const after = resolveTurn(state,action)
    assert.deepEqual(state,before,"A command mutated its input")
    assert(after,"AI selected an illegal command")
    assert.equal(after.steps,state.steps+1)
    if (state.round === after.round) assert(!after.queue.includes(unit.id))
    trace.push([after.round,unit.id,action.to,action.slot,action.target,after.rng,after.events])
    state = after
    assertBoard(state)
  }
  assert(["win","loss"].includes(state.result))
  assert(state.round < 24,"Unexpected time limit")
  return {state,trace}
}

const defeat = duel(4,0,true).state
assert.equal(defeat.result,"loss")
assert.deepEqual(continueCampaign(defeat),beginChapter(4))
assert.equal(battleSummary(defeat).button,"Retry chapter")
const complete = battleSummary(replayBattle("victory",1).s)
assert.equal(complete.kills,18)
assert.equal(complete.rounds,18)
assert.equal(complete.rows.length,3)

const seeds = [1,2,3,4,5,11,71,999,0,1600,65535,4294967295]
for (const [level,map] of chapters.entries()) {
  assert.equal(map.land.length,8)
  assert(map.land.every(row => row.length === 12))
  const start = beginChapter(1,level)
  for (const unit of start.units) assert(!"#~X".includes(start.land[unit.p]),unit.type)
  let wins = 0
  let longest = 0
  for (const seed of seeds) {
    const first = duel(seed,level)
    const replay = duel(seed,level)
    assert.deepEqual(first,replay,"Replay drift in " + map.title + " at seed " + seed)
    if (first.state.result === "win") wins++
    longest = Math.max(longest,first.state.round)
  }
  assert(wins > 0)
  console.log(map.title, wins + "/" + seeds.length, "wins, longest",longest)
}
console.log(2*seeds.length*chapters.length,"AI runs passed with matching action traces")
