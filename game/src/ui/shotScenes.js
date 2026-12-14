import {beginChapter,currentUnit} from "../rules/campaign.js"
import {resolveTurn} from "../rules/combatResolver.js"
import {planIntent} from "../rules/enemyAi.js"

export function replayBattle(name,seed) {
  let s=beginChapter(seed)
  if(name==="battle" || name==="combo") {
    s=resolveTurn(s,{to:39,slot:1,target:43})
    s=resolveTurn(s,{to:64,slot:1,target:65})
    if(name==="battle") return {s,cursor:66,slot:0}
    s=resolveTurn(s,{to:52,slot:1,target:43})
    while(!s.result && currentUnit(s).side) s=resolveTurn(s,planIntent(s))
    return {s,cursor:39,slot:1}
  }
  if(name==="duel" || name==="victory") {
    while(!s.result && (name==="victory" || s.round<2)) s=resolveTurn(s,planIntent(s))
  }
  return {s,cursor:currentUnit(s)?.p??0,slot:0}
}
