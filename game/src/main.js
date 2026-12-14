import {replayBattle} from "./ui/shotScenes.js"
import {startBattle} from "./ui/input.js"

const query=new URLSearchParams(location.search)
const seed=Number(query.get("seed")??1)>>>0
const scene=replayBattle(query.get("shot"),seed)
startBattle(document.querySelector("canvas"),scene)
requestAnimationFrame(()=>requestAnimationFrame(()=>{ window.__shotReady=true }))
