import {beginChapter,currentUnit,continueCampaign,chapters} from "../rules/campaign.js"
import {resolveTurn} from "../rules/combatResolver.js"
import {planIntent} from "../rules/enemyAi.js"

function playOrder(state, order) {
  const next = resolveTurn(state,order)
  if (!next || next.steps !== state.steps+1) {
    throw Error("Replay order failed in " + chapters[state.level].title + " at step " + state.steps)
  }
  return next
}

function fordOpening(initial,combo) {
  const pinned = playOrder(initial,{to:39,slot:1,target:43})
  const pushed = playOrder(pinned,{to:64,slot:1,target:65})
  if (!combo) {
    const exposed = pushed.units.find(unit => unit.type === "Reaver" && unit.hp)
    return {s:pushed,cursor:exposed.p,slot:0}
  }
  const burning = playOrder(pushed,{to:52,slot:1,target:43})
  return {s:burning,cursor:42,slot:1}
}

function campaignReplay(initial,finish) {
  let state = initial
  for (let chapter=0; chapter<chapters.length; chapter++) {
    const finalMap = chapter === chapters.length-1
    const limit = state.units.length * 24
    while (!state.result && state.steps < limit) {
      if (finalMap && !finish && state.steps === 2) {
        const keep = playOrder(state,{to:62,slot:1,target:53})
        return {s:keep,cursor:66,slot:1}
      }
      state = playOrder(state,planIntent(state))
    }
    if (!state.result) throw Error("Replay exceeded the round limit")
    if (finalMap || state.result === "loss") break
    state = continueCampaign(state)
  }
  return {s:state,cursor:0,slot:0}
}

export function replayBattle(name,seed) {
  const initial = beginChapter(seed)
  switch (name) {
    case "battle": case "combo": return fordOpening(initial,name === "combo")
    case "duel": case "boss": case "victory": return campaignReplay(initial,name === "victory")
    default: return {s:initial,cursor:currentUnit(initial).p,slot:0}
  }
}
