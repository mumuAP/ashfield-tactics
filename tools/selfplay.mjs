import assert from "node:assert/strict"
import {beginChapter,chapters,currentUnit} from "../game/src/rules/campaign.js"
import {planMove,resolveTurn} from "../game/src/rules/combatResolver.js"
import {planIntent} from "../game/src/rules/enemyAi.js"
import {lineOfSight} from "../game/src/rules/grid.js"
import {damagePreview,reach} from "../game/src/rules/hitChance.js"
import {spreadFire} from "../game/src/rules/statusEffects.js"
import {replayBattle} from "../game/src/ui/shotScenes.js"

const s=beginChapter()
const u=currentUnit(s)
assert(!lineOfSight(s,45,47))
assert(lineOfSight(s,39,43))
assert.equal(reach(s,{...u,p:4},u.skills[0]),6)
assert.equal(damagePreview(s,u,s.units[4],u.skills[0]).min,6)
assert.equal(planMove(s,42).route.cost,3)
assert.equal(planMove(s,30),null)
assert.equal(planMove(s,62),null)
assert.equal(planMove({...s,queue:[3]},62),null)
const muddy=structuredClone(s)
muddy.units[2].p=60
assert.equal(planMove(muddy,62).route.cost,4)
const battle=replayBattle("battle",1).s
assert(battle.units[4].pin)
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
  return state
}
for(const [i,map] of chapters.entries()) {
  assert(map.land.length===8 && map.land.every(row=>row.length===12))
  const scores=[]
  for(const seed of [1,2,3,4,5,11,71,999]) {
    const a=fight(seed,i)
    assert.deepEqual(a,fight(seed,i))
    scores.push(a.result+"@"+a.round)
  }
  console.log(map.title,scores.join(" "))
}
console.log("Rule assertions and deterministic duels passed")
