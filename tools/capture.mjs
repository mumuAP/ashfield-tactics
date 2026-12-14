import {spawn} from "node:child_process"
import {existsSync,mkdirSync,mkdtempSync,writeFileSync,readFileSync} from "node:fs"
import {resolve,join} from "node:path"
import {setTimeout as sleep} from "node:timers/promises"
import assert from "node:assert/strict"
import {beginChapter,currentUnit,continueCampaign,chapters} from "../game/src/rules/campaign.js"
import {resolveTurn} from "../game/src/rules/combatResolver.js"
import {planIntent} from "../game/src/rules/enemyAi.js"
import {X,Y} from "../game/src/ui/ink.js"
import {replayBattle} from "../game/src/ui/shotScenes.js"

function desktopBrowser() {
  const roots = [process.env.ProgramFiles,process.env["ProgramFiles(x86)"],process.env.LOCALAPPDATA]
  const options = [process.env.CHROME_PATH]
  for (const app of ["Google/Chrome/Application/chrome.exe","Microsoft/Edge/Application/msedge.exe"]) {
    for (const root of roots) if (root) options.push(join(root,app))
  }
  const path = options.find(file => file && existsSync(file))
  assert(path,"Set CHROME_PATH to a desktop Chrome or Edge executable")
  return path
}

const localPort = Number(process.argv[2] ?? 8080)
assert(Number.isInteger(localPort) && localPort > 0 && localPort < 65536,"Invalid localhost port")
const base = "http://127.0.0.1:" + localPort + "/"
const entry = await fetch(base,{redirect:"error",signal:AbortSignal.timeout(3000)})
assert(entry.ok && await entry.text() === readFileSync("game/index.html","utf8"),
  "The local server must serve this working tree")
const exe = desktopBrowser()
mkdirSync(".tmp",{recursive:true})
const profile=mkdtempSync(resolve(".tmp/chrome-"))
const chrome=spawn(exe,["--headless=new","--remote-debugging-port=0","--window-size=1280,800",
  "--hide-scrollbars","--disable-background-networking","--no-first-run","--disable-sync",
  "--disable-component-update","--disable-default-apps","--no-default-browser-check",
  "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1",
  "--user-data-dir="+profile,"about:blank"],{windowsHide:true,stdio:"ignore"})
const errors = []
const waiting = new Map()
let socket
let serial = 0
let phase = "Chrome startup"
chrome.on("error",err => errors.push(err.message))

function send(method, params = {}) {
  assert.equal(socket.readyState, WebSocket.OPEN)
  const id = ++serial
  return new Promise((resolve,reject) => {
    const timer = setTimeout(() => {
      waiting.delete(id)
      reject(Error("No response to " + method + " during " + phase))
    },12000)
    waiting.set(id,(error,result) => {
      clearTimeout(timer)
      waiting.delete(id)
      if (error) reject(Error(method + " failed. " + error.message))
      else resolve(result)
    })
    socket.send(JSON.stringify({id,method,params}))
  })
}

function receive(event) {
  const {id,method,params,result,error} = JSON.parse(event.data)
  if (id) return waiting.get(id)?.(error,result)
  if (method === "Runtime.exceptionThrown") {
    const detail = params.exceptionDetails
    errors.push(detail.exception?.description ?? detail.text)
  }
  if (method === "Runtime.consoleAPICalled" && params.type === "error") errors.push("Console error")
  if (method === "Log.entryAdded" && params.entry.level === "error") errors.push(params.entry.text)
  if (method === "Network.requestWillBeSent") {
    const url = params.request.url
    if (!url.startsWith(base) && !url.startsWith("data:")) errors.push("Non-local resource")
  }
}

async function read(expression) {
  const response = await send("Runtime.evaluate",{expression,returnByValue:true})
  assert(!response.exceptionDetails,"Page inspection failed during " + phase)
  return response.result.value
}

async function until(predicate) {
  const deadline = performance.now()+12000
  while (performance.now() < deadline) {
    if (errors.length) throw Error(phase + " · " + errors[0])
    if (chrome.exitCode !== null) throw Error("Chrome exited during " + phase)
    if (await predicate()) return
    await sleep(45)
  }
  throw Error("Timed out during " + phase)
}

async function navigate(query) {
  phase = "Loading " + query
  const url = base + query
  const page = await send("Page.navigate",{url})
  assert(!page.errorText,page.errorText)
  await until(() => read("location.href === " + JSON.stringify(url) + " && window.__shotReady === true"))
  assert.equal(await read("document.title"),"Ashfield • The Cinder March")
}

async function click(x,y,button = "left") {
  await send("Input.dispatchMouseEvent",{type:"mouseMoved",x,y})
  for (const type of ["mousePressed","mouseReleased"]) {
    await send("Input.dispatchMouseEvent",{type,x,y,button,clickCount:1})
  }
}
const clickTile = tile => click(X(tile),Y(tile))
const state = () => read("JSON.parse(document.querySelector('canvas').dataset.state)")
const speech = () => read("document.getElementById('orders').textContent")
async function key(value) {
  for (const type of ["keyDown","keyUp"]) await send("Input.dispatchKeyEvent",{type,key:value})
}

async function expectState(expected) {
  const actual = await state()
  for (const [field,value] of Object.entries(expected)) {
    assert.deepEqual(actual[field],value,phase+" · unexpected "+field)
  }
}
async function reviewScreen(name) {
  const {data}=await send("Page.captureScreenshot",{format:"jpeg",quality:85})
  writeFileSync(".tmp/"+name+".jpg",Buffer.from(data,"base64"))
}
async function matchEngine(engine) {
  await until(async () => (await state()).steps >= engine.steps)
  await expectState({
    level:engine.level, turn:engine.round, steps:engine.steps, result:engine.result,
    actor:currentUnit(engine)?.id, hp:engine.units.map(unit => unit.hp),
    positions:engine.units.map(unit => unit.p), bearings:engine.units.map(unit => unit.face),
    pinned:engine.units.filter(unit => unit.pin && unit.hp).map(unit => unit.id), fire:engine.fire
  })
}

async function playChapter(engine) {
  const title = chapters[engine.level].title
  phase = title + " opening"
  await matchEngine(engine)
  if (engine.level === 1) await reviewScreen("copperwood")
  while (!engine.result) {
    const actor = currentUnit(engine)
    const order = planIntent(engine)
    phase = title + " step " + engine.steps + " " + actor.type
    if (!actor.side) {
      await matchEngine(engine)
      if (order.to !== actor.p) {
        await clickTile(order.to)
        await expectState({moved:true,steps:engine.steps})
      }
      await click(1100,260+57*order.slot)
      if (order.slot !== 3) {
        await expectState({slot:order.slot})
        await clickTile(order.target)
      }
      assert((await state()).steps > engine.steps,phase + " refused")
    }
    engine = resolveTurn(engine,order)
    assert(engine && engine.steps <= 24*engine.units.length)
  }
  await matchEngine(engine)
  assert.equal(engine.result,"win")
  assert.match(await speech(),/defeated.*rank/)
  await click(642,657)
  await key("ArrowRight")
  await expectState({history:true,page:1})
  assert.match(await speech(),/Battle log, page 2/)
  await key("ArrowLeft")
  await expectState({page:0})
  await key("Escape")
  console.log(title,"Chrome victory",engine.round,"turns",engine.steps,"actions")
  return engine
}

async function checkInput() {
  await navigate("?seed=1")
  phase = "Field manual and accessible descriptions"
  const screens = ["manual","squad","host"]
  const titles = ["Field Manual","Squad Tactics","The Red Host"]
  for (const [page,name] of screens.entries()) {
    if (page === 2) await click(1010,665)
    else await key(page ? "ArrowRight" : "h")
    await expectState({help:true,page})
    assert((await speech()).includes(titles[page]))
    await reviewScreen(name)
  }
  await key("Escape")
  await key("Tab")
  await expectState({inspect:true})
  await key("Escape")
  await expectState({inspect:false})
  await click(596,40)
  await expectState({inspect:true})
  await key("Escape")
  await key("m")
  await expectState({muted:true})
  await click(777,763)
  await expectState({muted:false})

  phase = "Turn, walk, cancel and cycle"
  await key("z")
  await key("ArrowRight")
  await key("f")
  await expectState({moved:true,cursor:40})
  await key("r")
  await expectState({face:12})
  await key("z")
  await expectState({face:1,moved:false,steps:0,cursor:39})
  await clickTile(40)
  await click(X(40),Y(40),"right")
  await expectState({moved:false,steps:0})
  await click(702,101)
  await expectState({danger:true})
  await reviewScreen("danger")
  await key("t")
  await key("2")
  await key("n")
  await expectState({slot:1,danger:false,cursor:43})
  await key("f")
  await expectState({steps:1,actor:1})

  await send("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]})
  await until(async () => (await state()).reduced)
  await navigate("?shot=combo&seed=1")
  phase = "Inspect wildfire risk next to the bridge"
  await key("t")
  await key("ArrowRight")
  await key("ArrowRight")
  await expectState({danger:true,cursor:44,reduced:true})
  assert.match(await speech(),/Fire −3 HP.*Danger on/)
  await key("ArrowRight")
  await expectState({cursor:45})
  assert.match(await speech(),/Ignites next round/)
  await reviewScreen("fire")
  await navigate("?shot=battle&seed=1")
  phase = "Friendly fire confirmation"
  await expectState({steps:2,reduced:true})
  await key("2")
  await clickTile(51)
  await expectState({armed:true,steps:2})
  assert((await speech()).includes("Repeat to commit"))
  await reviewScreen("friendly")
  await key("Escape")
  await expectState({armed:false,slot:0})
  await key("2")
  await clickTile(51)
  await key("ArrowRight")
  await expectState({armed:false,cursor:52,steps:2})
  await clickTile(51)
  await clickTile(51)
  await expectState({steps:3,armed:false})
  await send("Emulation.setEmulatedMedia",{features:[]})
  await until(async () => !(await state()).reduced)
  console.log("Panels, reader text, targeting, rotation, undo, reduced motion and friendly fire passed")
}

async function checkLayoutAndPause() {
  await navigate("?seed=71")
  phase = "Scaled controls and clockwise facing"
  await send("Emulation.setDeviceMetricsOverride",{width:960,height:720,deviceScaleFactor:1,mobile:false})
  const bounds = await read("document.querySelector('canvas').getBoundingClientRect().toJSON()")
  assert.equal(bounds.width,960)
  assert.equal(bounds.height,600)
  assert.equal(bounds.y,60)
  const scaled = (x,y) => click(bounds.x+x*0.75,bounds.y+y*0.75)
  await scaled(X(40),Y(40))
  await expectState({moved:true,cursor:40})
  await scaled(1210,154)
  await expectState({face:12})
  await key("4")
  await matchEngine(resolveTurn(beginChapter(71),{to:40,slot:3,face:12}))
  await send("Emulation.setDeviceMetricsOverride",{width:1280,height:800,deviceScaleFactor:1,mobile:false})

  await navigate("?shot=combo&seed=1")
  phase = "Pause between allies and the Red Host"
  let engine = replayBattle("combo",1).s
  engine = resolveTurn(engine,{slot:3,to:currentUnit(engine).p})
  assert(currentUnit(engine).side)
  await key(" ")
  await key("h")
  await expectState({help:true,ready:false})
  await sleep(950)
  await matchEngine(engine)
  await key("Escape")
  while (currentUnit(engine).side) engine = resolveTurn(engine,planIntent(engine))
  await matchEngine(engine)
  console.log("Scaled pointer mapping, Wait direction and enemy pause passed")
}

async function play() {
  await checkInput()
  await checkLayoutAndPause()
  await navigate("?seed=1")
  let engine = beginChapter()
  for (let i=0; i<chapters.length; i++) {
    const result = await playChapter(engine)
    engine = continueCampaign(result)
    await click(630,596)
    await matchEngine(engine)
  }
  phase = "Loss by waiting and retry"
  for (let i=0; i<240; i++) {
    await until(async () => {
      const screen = await state()
      return screen.ready || screen.result
    })
    if ((await state()).result) break
    await key(" ")
  }
  await expectState({level:0,result:"loss"})
  await reviewScreen("defeat")
  await key("Enter")
  await matchEngine(beginChapter())
  console.log("Replay, defeat and retry passed")
}

async function photograph(name) {
  await navigate("?shot="+name+"&seed=1")
  phase = "Recording " + name
  const {s,cursor,slot} = replayBattle(name,1)
  await matchEngine(s)
  await expectState({cursor,slot,result:name === "victory" ? "win" : null})
  const bounds = await read("[innerWidth,innerHeight,devicePixelRatio,document.querySelector('canvas').clientWidth]")
  assert.deepEqual(bounds,[1280,800,1,1280],phase)
  for (let quality=88; quality>=60; quality-=2) {
    const {data} = await send("Page.captureScreenshot",{format:"jpeg",quality,fromSurface:true})
    const jpeg = Buffer.from(data,"base64")
    if (jpeg.length > 230000) continue
    assert.equal(jpeg.readUInt16BE(0),0xffd8)
    assert.equal(jpeg.readUInt16BE(jpeg.length-2),0xffd9)
    console.log(name,jpeg.length,"bytes at quality",quality)
    return jpeg
  }
  throw Error("Simplify the scene before recording " + name)
}

async function captureCampaign() {
  const frames = new Map()
  for (const name of ["battle","combo","duel","victory"]) {
    const jpeg = await photograph(name)
    for (const frame of frames.values()) assert(!frame.equals(jpeg),"Duplicate scene " + name)
    frames.set((frames.size+1)+"-"+name+".jpg",jpeg)
  }
  return frames
}

try {
  const portFile = join(profile,"DevToolsActivePort")
  await until(() => existsSync(portFile) && readFileSync(portFile,"utf8").includes("\n"))
  const port = parseInt(readFileSync(portFile,"utf8"),10)
  const debug = "127.0.0.1:" + port
  const response = await fetch("http://"+debug+"/json/list",{redirect:"error"})
  const tab = (await response.json()).find(item => item.type === "page")
  const endpoint = new URL(tab.webSocketDebuggerUrl)
  assert.equal(endpoint.host,debug)
  socket = new WebSocket(endpoint)
  socket.onclose = () => {
    for (const finish of waiting.values()) finish(Error("Chrome closed during " + phase))
  }
  socket.onmessage = receive
  await until(() => socket.readyState === WebSocket.OPEN)
  for (const api of ["Page","Runtime","Network","Log"]) await send(api+".enable")
  await send("Emulation.setDeviceMetricsOverride",{width:1280,height:800,deviceScaleFactor:1,mobile:false})
  const frames = await captureCampaign()
  await play()
  assert.deepEqual(errors,[])
  mkdirSync("screenshots",{recursive:true})
  for (const [name,jpeg] of frames) writeFileSync(join("screenshots",name),jpeg)
  console.log("0 runtime or console errors · saved",frames.size,"campaign captures")
} finally {
  if(socket?.readyState===1) {
    socket.send(JSON.stringify({id:++serial,method:"Browser.close"}))
    socket.close()
    await sleep(600)
  }
  if(chrome.exitCode===null) chrome.kill()
}
