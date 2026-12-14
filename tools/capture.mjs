import {spawn} from "node:child_process"
import {existsSync,mkdirSync,mkdtempSync,writeFileSync,readFileSync} from "node:fs"
import {resolve,join} from "node:path"
import {setTimeout as sleep} from "node:timers/promises"
import assert from "node:assert/strict"
import {beginChapter,currentUnit} from "../game/src/rules/campaign.js"
import {resolveTurn} from "../game/src/rules/combatResolver.js"
import {planIntent} from "../game/src/rules/enemyAi.js"
import {X,Y} from "../game/src/ui/ink.js"

const roots=[process.env.ProgramFiles,process.env["ProgramFiles(x86)"],process.env.LOCALAPPDATA].filter(Boolean)
const exe=[process.env.CHROME_PATH,...["Google/Chrome/Application/chrome.exe","Microsoft/Edge/Application/msedge.exe"]
  .flatMap(suffix=>roots.map(root=>join(root,suffix)))].find(x=>x && existsSync(x))
assert(exe,"Need Chrome or Edge")
mkdirSync(".tmp",{recursive:true})
const profile=mkdtempSync(resolve(".tmp/chrome-"))
const chrome=spawn(exe,["--headless=new","--remote-debugging-port=0","--window-size=1280,800",
  "--hide-scrollbars","--disable-background-networking","--no-first-run","--disable-sync",
  "--disable-component-update","--disable-default-apps","--no-default-browser-check",
  "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1",
  "--user-data-dir="+profile,"about:blank"],{windowsHide:true,stdio:"ignore"})
const base="http://127.0.0.1:"+Number(process.argv[2]||8080)+"/"
const errors=[]
let socket,serial=0
const waiting=new Map()
function send(method,params={}) {
  const id=++serial
  return new Promise((yes,no)=>{
    waiting.set(id,{yes,no})
    socket.send(JSON.stringify({id,method,params}))
  })
}
async function read(expression) {
  return (await send("Runtime.evaluate",{expression,returnByValue:true})).result.value
}
async function until(fn) {
  for(let i=0;i<180;i++) {
    if(errors.length) throw Error(errors[0])
    if(await fn()) return
    await sleep(50)
  }
  throw Error("Timeout: "+fn)
}
async function navigate(query) {
  const url=base+query
  await send("Page.navigate",{url})
  await until(()=>read("location.href==="+JSON.stringify(url)+" && window.__shotReady"))
}
async function click(x,y) {
  for(const type of ["mousePressed","mouseReleased"]) {
    await send("Input.dispatchMouseEvent",{type,x,y,button:"left",clickCount:1})
  }
}
async function play() {
  await navigate("?seed=1")
  let s=beginChapter()
  const state=()=>read("JSON.parse(document.querySelector('canvas').dataset.state)")
  while(!s.result) {
    const u=currentUnit(s)
    const a=planIntent(s)
    if(!u.side) {
      await until(async()=> (await state()).steps===s.steps)
      if(a.to!==u.p) await click(X(a.to),Y(a.to))
      await click(1100,260+57*a.slot)
      if(a.slot!==3) await click(X(a.target),Y(a.target))
      assert((await state()).steps>s.steps,"Player command rejected at "+s.steps)
    }
    s=resolveTurn(s,a)
  }
  await until(async()=> (await state()).result===s.result)
  assert.equal(s.result,"win")
  console.log("Chrome click playthrough won",s.round,"rounds",s.steps,"actions")
}
try {
  const portFile=join(profile,"DevToolsActivePort")
  await until(()=>existsSync(portFile))
  const port=Number(readFileSync(portFile,"utf8").split("\n")[0])
  const tabs=await (await fetch("http://127.0.0.1:"+port+"/json/list")).json()
  socket=new WebSocket(tabs.find(t=>t.type==="page").webSocketDebuggerUrl)
  socket.onmessage=e=>{
    const {id,result,error,method,params}=JSON.parse(e.data)
    if(id) {
      const pending=waiting.get(id)
      waiting.delete(id)
      if(error) pending.no(Error(error.message))
      else pending.yes(result)
    }
    if(method==="Runtime.exceptionThrown") errors.push(params.exceptionDetails.exception?.description || params.exceptionDetails.text)
    if(method==="Runtime.consoleAPICalled" && params.type==="error") errors.push("console error")
    if(method==="Log.entryAdded" && params.entry.level==="error") errors.push(params.entry.text)
  }
  await until(()=>socket.readyState===1)
  for(const api of ["Page","Runtime","Log"]) await send(api+".enable")
  await send("Emulation.setDeviceMetricsOverride",{width:1280,height:800,deviceScaleFactor:1,mobile:false})
  mkdirSync("screenshots",{recursive:true})
  for(const [i,name] of ["battle","combo","duel","victory"].entries()) {
    await navigate("?shot="+name+"&seed=1")
    for(let quality=88;quality>=60;quality-=2) {
      const jpg=Buffer.from((await send("Page.captureScreenshot",{format:"jpeg",quality})).data,"base64")
      if(jpg.length>230000) {
        assert(quality>60)
        continue
      }
      writeFileSync("screenshots/"+(i+1)+"-"+name+".jpg",jpg)
      console.log(name,jpg.length,quality)
      break
    }
  }
  await play()
  assert.deepEqual(errors,[])
  console.log("0 runtime or console errors")
} finally {
  if(socket?.readyState===1) {
    socket.send(JSON.stringify({id:++serial,method:"Browser.close"}))
    socket.close()
    await sleep(600)
  }
  if(chrome.exitCode===null) chrome.kill()
}
