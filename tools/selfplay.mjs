import assert from "node:assert/strict"
import {beginChapter,chapters,currentUnit,continueCampaign,turnOrder} from "../game/src/rules/campaign.js"
import {planMove,resolveTurn} from "../game/src/rules/combatResolver.js"
import {planIntent,nextThreat} from "../game/src/rules/enemyAi.js"
import {lineOfSight} from "../game/src/rules/grid.js"
import {damagePreview,reach,footprint,canTarget} from "../game/src/rules/hitChance.js"
import {attacksAfterMove,forecastArea} from "../game/src/rules/tacticalPreview.js"
import {movementPaths,entryDamage} from "../game/src/rules/pathfinding.js"
import {spreadFire} from "../game/src/rules/statusEffects.js"
import {replayBattle} from "../game/src/ui/shotScenes.js"

const s=beginChapter()
const u=currentUnit(s)
assert(!lineOfSight(s,45,47))
assert(lineOfSight(s,39,43))
assert.equal(reach(s,{...u,p:4},u.skills[0]),6)
assert.equal(damagePreview(s,u,s.units[6],u.skills[0]).min,6)
assert.equal(planMove(s,42).route.cost,3)
assert.equal(planMove(s,30),null)
assert.equal(planMove(s,62),null)
assert.equal(planMove({...s,queue:[3]},62),null)
const muddy=structuredClone(s)
muddy.units[2].p=60
assert.equal(planMove(muddy,62).route.cost,4)
const battle=replayBattle("battle",1).s
assert(battle.units[6].pin)
assert.equal(battle.units[5].p,66)
assert(battle.log.some(l=>l.includes("Drowning")))
const combo=replayBattle("combo",1).s
assert(combo.fire[43])
spreadFire(combo)
assert.equal(combo.fire[44],2)
assert(!combo.fire[30])
assert.equal(s.steps,0)
let passive=beginChapter(4)
while(!passive.result) {
  const actor=currentUnit(passive)
  passive=resolveTurn(passive,actor.side?planIntent(passive):{to:actor.p,slot:3})
}
assert.equal(passive.result,"loss")
assert.equal(beginChapter(passive.seed).steps,0)
assert.deepEqual(continueCampaign(passive),beginChapter(4))

function checkMovementAndRange() {
  assert.equal(turnOrder(s).length,8)
  assert.equal(u.type,"Ranger")
  assert.equal(resolveTurn(s,{to:40,slot:2,target:43}),null)
  assert.equal(resolveTurn(s,{to:39,slot:0,target:39}),null)
  assert.equal(resolveTurn(s,{to:39,slot:0,target:96}),null)
  assert(!canTarget(s,u,40,u.skills[0]))
  assert(canTarget(s,u,43,u.skills[1]))
  const before=structuredClone(s)
  const trial=planMove(s,40).s
  assert.equal(currentUnit(trial).p,40)
  assert.deepEqual(before,s)
  assert.equal(trial.rng,before.rng)
  const expected=nextThreat(s)
  const enemy=planIntent(s,expected.foe)
  assert.equal(expected.target,enemy.target)
  assert.equal(expected.to,enemy.to)
  const pinned=battle.units[6]
  assert.equal(movementPaths(battle,pinned).size,1)
  assert.equal(entryDamage(beginChapter(1,2),40),3)
  assert.equal(entryDamage(s,42),0)
  const danger=structuredClone(s)
  danger.fire[40]=3
  assert.equal(planMove(danger,40).s.units[0].hp,u.hp-3)
  danger.units[0].hp=3
  assert(!planMove(danger,40))
  assert.equal(planMove(danger,41).route.loss,0)
}

function checkBattleCombos() {
  const scene=replayBattle("combo",1)
  const turn=scene.s
  const option=attacksAfterMove(turn,42,1)[0]
  assert.equal(option.min,10)
  assert(option.mods.includes("Ambush ×2"))
  const unpinned={...option.target,pin:false}
  const k=currentUnit(turn)
  assert.equal(damagePreview(turn,{...k,p:42},unpinned,k.skills[1]).min,5)
  const rushed=resolveTurn(turn,{to:k.p,slot:2,target:17})
  assert.equal(rushed.units[k.id].p,17)
  const pinned=structuredClone(turn)
  currentUnit(pinned).pin=true
  assert.equal(resolveTurn(pinned,{to:k.p,slot:2,target:17}),null)
  const front=damagePreview(s,u,s.units[6],u.skills[0])
  const back=damagePreview(s,u,{...s.units[6],face:1},u.skills[0])
  assert.equal(back.min-front.min,3)
  const side=damagePreview(s,u,{...s.units[6],face:12},u.skills[0])
  assert.equal(side.min-front.min,2)
  const f=structuredClone(battle)
  const fireball=currentUnit(f).skills[1]
  const area=forecastArea(f,currentUnit(f),63,fireball)
  assert(area.friendly)
  assert.equal(footprint(f,62,63,currentUnit(f).skills[2]).length,2)
  const burning=resolveTurn(f,{to:62,slot:1,target:51})
  assert(burning.fire[50])
  burning.fire[62]=2
  burning.fire[66]=3
  const hp=burning.units[2].hp
  const wet=burning.units[5].hp
  spreadFire(burning)
  assert.equal(burning.units[2].hp,hp-3)
  assert(!burning.fire[66])
  assert.equal(burning.units[5].hp,wet)
  spreadFire(burning)
  spreadFire(burning)
  assert.deepEqual(burning.fire,{})
}

function checkSupportAndMisses() {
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
  const support=structuredClone(s)
  support.queue=[3,0,1,2,4,5,6,7,8,9]
  support.units[0].pin=true
  support.units[0].hp=8
  support.fire[39]=2
  const healed=resolveTurn(support,{to:25,slot:1,target:39})
  assert.equal(healed.units[0].hp,17)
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
}

function checkFinale() {
  const keep=beginChapter(1,2)
  const boss=keep.units[5]
  boss.hp=23
  boss.p=30
  keep.units[6].p=32
  const angry=resolveTurn(keep,{to:26,slot:2,target:30})
  assert(angry.units[5].enraged)
  assert.equal(angry.units[5].skills[0].max,4)
  assert(angry.units[5].skills[0].power>boss.skills[0].power)
  boss.hp=1
  const won=resolveTurn(keep,{to:26,slot:2,target:30})
  assert.equal(won.result,"win")
  assert(won.units.some(t=>t.hp && t.side))
  const end=replayBattle("victory",1).s
  assert.equal(end.result,"win")
  assert.equal(end.record.length,2)
  assert.deepEqual(continueCampaign(end),beginChapter(1))
  const last=beginChapter(1,2,end.record)
  last.round=24
  last.queue=[0]
  const timeout=resolveTurn(last,{to:26,slot:3})
  assert.equal(timeout.result,"loss")
  assert.deepEqual(continueCampaign(timeout),beginChapter(1,2,end.record))
}
checkMovementAndRange()
checkBattleCombos()
checkSupportAndMisses()
checkFinale()
console.log("Terrain, range, combos, guard, miss, boss, retry and campaign passed")

function fight(seed,level) {
  let state=beginChapter(seed,level)
  while(!state.result) {
    const action=planIntent(state)
    const prev=state
    state=resolveTurn(prev,action)
    assert(state && state.steps===prev.steps+1 && state.steps<=prev.units.length*24)
    const live=state.units.filter(t=>t.hp)
    assert.equal(new Set(live.map(t=>t.p)).size,live.length)
  }
  assert(["win","loss"].includes(state.result))
  assert(state.round<24,"Unexpected timeout")
  return state
}
for(const [i,map] of chapters.entries()) {
  assert(map.land.length===8 && map.land.every(row=>row.length===12))
  const fresh=beginChapter(1,i)
  for(const t of fresh.units) assert(!"#~X".includes(fresh.land[t.p]),t.type)
  const scores=[]
  for(const seed of [1,2,3,4,5,11,71,999]) {
    const a=fight(seed,i)
    assert.deepEqual(a,fight(seed,i))
    scores.push(a.result+"@"+a.round)
  }
  console.log(map.title,scores.join(" "))
}
console.log("Rule assertions and deterministic duels passed")
