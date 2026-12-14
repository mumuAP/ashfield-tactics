import {execFileSync} from "node:child_process"
import {readdirSync,readFileSync,lstatSync,mkdirSync,mkdtempSync} from "node:fs"
import {join,dirname,resolve,sep} from "node:path"
import assert from "node:assert/strict"

function files(dir) {
  return readdirSync(dir).sort().flatMap(name=>{
    const path=join(dir,name)
    const entry=lstatSync(path)
    assert(!entry.isSymbolicLink())
    if(entry.isDirectory()) return files(path)
    assert(entry.isFile())
    return [path]
  })
}
function dimensions(buf) {
  if(buf.subarray(0,8).toString("hex")==="89504e470d0a1a0a") {
    assert.equal(buf.subarray(-8,-4).toString(),"IEND")
    return [buf.readUInt32BE(16),buf.readUInt32BE(20)]
  }
  assert.equal(buf.readUInt16BE(0),0xffd8)
  assert.equal(buf.readUInt16BE(buf.length-2),0xffd9)
  for(let i=2;i<buf.length;) {
    assert.equal(buf[i],255)
    if([192,193,194].includes(buf[i+1])) return [buf.readUInt16BE(i+7),buf.readUInt16BE(i+5)]
    i+=2+buf.readUInt16BE(i+2)
  }
  throw Error("Missing image frame")
}

const sources=files("game")
const refs=new Map()
let bytes=0
for(const file of sources) {
  const code=readFileSync(file,"utf8")
  assert(!/https?:|\beval\s*\(|new\s+Function|fetch\s*\(|XMLHttpRequest|serviceWorker|document\.cookie/.test(code),file)
  assert(!code.includes("\r"))
  bytes+=Buffer.byteLength(code)
  if(file.endsWith(".js")) execFileSync(process.execPath,["--check",file])
  const paths=[]
  const references=/(?:\b(?:src|href)\s*=\s*|\bfrom\s+|\bimport\s*\(?\s*|url\(\s*)["']([^"']+)["']/g
  for(const [,src] of code.matchAll(references)) {
    if(src==="data:," && file.endsWith(".html")) continue
    const target=resolve(dirname(file),src)
    assert(target.startsWith(resolve("game")+sep) && lstatSync(target).isFile(),src)
    paths.push(target)
  }
  refs.set(resolve(file),paths)
}
const seen=new Set([resolve("game/index.html")])
for(const file of seen) for(const ref of refs.get(file)) seen.add(ref)
assert.equal(seen.size,sources.length)
assert(bytes<160*1024 && sources.length<100)
console.log("Game",sources.length,"reachable files",bytes,"bytes")
const shots=files("screenshots")
assert([3,4].includes(shots.length))
for(const path of shots) {
  const buf=readFileSync(path)
  assert(/^[a-z0-9_][a-z0-9._-]{0,127}$/i.test(path.split(sep).at(-1)))
  assert(buf.length<=230000)
  assert.deepEqual(dimensions(buf),[1280,800])
  console.log(path,buf.length)
}
function buildOnce() {
  const dir=mkdtempSync(".tmp/verify-")
  execFileSync(process.execPath,["main.ts"],{env:{...process.env,MAKEFUN_OUTPUT_DIR:dir}})
  return files(dir).map(file=>[file.slice(dir.length+1),readFileSync(file)])
}
mkdirSync(".tmp",{recursive:true})
const first=buildOnce()
assert.deepEqual(first,buildOnce())
assert.equal(first.length,sources.length+shots.length+1)
for(const [path,buf] of first) {
  if(path!=="dossier.json") assert(buf.equals(readFileSync(path)))
  else {
    JSON.parse(buf)
    assert(buf.length<=1572864)
    console.log("Dossier",buf.length,"bytes")
  }
}
console.log("References, image headers, two byte-identical builds passed")
