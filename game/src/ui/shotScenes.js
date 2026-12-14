import {beginChapter,currentUnit,continueCampaign,chapters} from "../rules/campaign.js"
import {resolveTurn} from "../rules/combatResolver.js"
import {planIntent} from "../rules/enemyAi.js"

export function replayBattle(name,seed) {
  let s=beginChapter(seed)
  if(name==="battle" || name==="combo") {
    s=resolveTurn(s,{to:39,slot:1,target:43})
    s=resolveTurn(s,{to:64,slot:1,target:65})
    if(name==="battle") return {s,cursor:s.units.find(t=>t.type==="Reaver").p,slot:0}
    s=resolveTurn(s,{to:52,slot:1,target:43})
    while(!s.result && currentUnit(s).side) s=resolveTurn(s,planIntent(s))
    return {s,cursor:42,slot:1}
  }
  if(["duel","boss","victory"].includes(name)) {
    for(;;) {
      if(s.result) {
        if(s.result==="loss" || s.level===chapters.length-1) break
        s=continueCampaign(s)
      }
      const action=planIntent(s)
      if(name!=="victory" && s.level===2) {
        if(s.steps===2) {
          s=resolveTurn(s,{to:62,slot:1,target:53})
          return {s,cursor:66,slot:1}
        }
      }
      s=resolveTurn(s,action)
    }
  }
  return {s,cursor:currentUnit(s)?.p??0,slot:0}
}
