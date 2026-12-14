import {execFileSync,spawnSync} from "node:child_process"
import {readdirSync,readFileSync,lstatSync,mkdirSync,mkdtempSync,writeFileSync} from "node:fs"
import {join,dirname,resolve,sep,relative,basename} from "node:path"
import {createHash} from "node:crypto"
import assert from "node:assert/strict"

function inventory(root) {
  const files = new Map()
  const folded = new Set()
  function visit(path) {
    const stat = lstatSync(path)
    assert(!stat.isSymbolicLink(),"Unexpected link " + path)
    if (stat.isDirectory()) {
      for (const name of readdirSync(path).sort()) visit(join(path,name))
      return
    }
    assert(stat.isFile() && stat.size > 0,"Missing content " + path)
    const key = relative(root,path).split(sep).join("/")
    assert(!folded.has(key.toLowerCase()),"Case collision " + key)
    folded.add(key.toLowerCase())
    files.set(key,readFileSync(path))
  }
  visit(root)
  return files
}

function checkSource(files) {
  const graph = new Map()
  const decoder = new TextDecoder("utf-8",{fatal:true})
  const forbidden = /https?:|wss?:|\beval\s*\(|new\s+Function|fetch\s*\(|XMLHttpRequest|serviceWorker|document\.cookie/i
  const links = /(?:\b(?:src|href)\s*=\s*|\bfrom\s+|\bimport\s*\(?\s*|url\(\s*)["']([^"']+)["']/g
  let bytes = 0
  for (const [key,data] of files) {
    const path = join("game",key)
    const source = decoder.decode(data)
    assert(!source.includes("\r"),"Expected LF in " + key)
    assert(!forbidden.test(source),"Check offline APIs in " + key)
    if (key.endsWith(".js")) execFileSync(process.execPath,["--check",path])
    const references = new Set()
    for (const [,url] of source.matchAll(links)) {
      if (url === "data:," && key === "index.html") continue
      assert(!url.startsWith("/") && !url.includes(":"),"Use a relative URL in " + key)
      const target = relative("game",resolve(dirname(path),url)).split(sep).join("/")
      assert(files.has(target),key + " cannot resolve " + url + " with exact case")
      references.add(target)
    }
    bytes += data.length
    graph.set(key,references)
  }
  const seen = new Set(["index.html"])
  for (const key of seen) {
    assert(graph.has(key),"Missing " + key)
    for (const dependency of graph.get(key)) seen.add(dependency)
  }
  for (const key of files.keys()) assert(seen.has(key),"Unreachable " + key)
  assert(bytes < 160*1024 && files.size < 100,"Keep the campaign within the source budget")
  console.log("Game",files.size,"reachable files",bytes,"bytes")
}

function dimensions(data,name) {
  assert(data.length >= 24,name + " truncated header")
  if (name.toLowerCase().endsWith(".png")) {
    assert.equal(data.subarray(0,8).toString("hex"),"89504e470d0a1a0a",name)
    assert.equal(data.subarray(12,16).toString(),"IHDR",name)
    assert.equal(data.subarray(-8,-4).toString(),"IEND",name)
    return [data.readUInt32BE(16),data.readUInt32BE(20)]
  }
  assert.equal(data.readUInt16BE(0),0xffd8,name)
  assert.equal(data.readUInt16BE(data.length-2),0xffd9,name)
  let offset = 2
  while (offset+4 <= data.length) {
    assert.equal(data[offset++],255,name + " JPEG marker")
    while (data[offset] === 255) offset++
    const marker = data[offset++]
    if (marker === 0xda || marker === 0xd9) break
    assert(offset+2 <= data.length,name + " partial JPEG field")
    const size = data.readUInt16BE(offset)
    assert(size >= 2 && offset+size <= data.length,name + " invalid segment length")
    if ([0xc0,0xc1,0xc2].includes(marker)) {
      assert(size >= 8,name + " incomplete JPEG frame")
      return [data.readUInt16BE(offset+5),data.readUInt16BE(offset+3)]
    }
    offset += size
  }
  throw Error("Missing image frame in " + name)
}

const digest = bytes => createHash("sha256").update(bytes).digest("hex")
function checkImages(images) {
  assert([3,4].includes(images.size),"Expected three or four scenes")
  const unique = new Set()
  for (const [name,data] of images) {
    assert(name === basename(name) && /^[a-z0-9_][a-z0-9._-]*[.](png|jpe?g)$/i.test(name),name)
    assert(name.length <= 128 && data.length <= 230000,name + " exceeds budget")
    assert.deepEqual(dimensions(data,name),[1280,800],name)
    const hash = digest(data)
    assert(!unique.has(hash),"Duplicate screenshot " + name)
    unique.add(hash)
    console.log(name,data.length,"bytes")
  }
}

function checkDossier(data,sources,shots) {
  assert(data && data.length <= 1572864,"Missing or oversized dossier")
  const dossier = JSON.parse(data)
  assert.equal(dossier.cover,0)
  assert.deepEqual(dossier.images.map(item => item.name),[...shots.keys()])
  for (const item of dossier.images) {
    const input = shots.get(item.name)
    assert.equal(item.sha256,digest(input),item.name)
    assert(input.equals(Buffer.from(item.base64,"base64")),"Mismatched scene " + item.name)
  }
  for (const [key,source] of sources) {
    assert(dossier.text.includes("### game/"+key+" ("),"Missing listing " + key)
    assert(dossier.text.includes(source.toString().trimEnd()),"Truncated listing " + key)
  }
  console.log("Dossier",data.length,"bytes with",1572864-data.length,"bytes free")
}

function compare(expected,actual) {
  assert.deepEqual([...actual.keys()].sort(),[...expected.keys()].sort())
  for (const [key,buffer] of expected) assert(buffer.equals(actual.get(key)),"Build drift in " + key)
}

function build(dir) {
  const env = {...process.env,MAKEFUN_OUTPUT_DIR:dir}
  execFileSync(process.execPath,["main.ts"],{env})
  return inventory(dir)
}

function checkStaleOutput() {
  const dir = mkdtempSync(".tmp/stale-")
  const marker = join(dir,"keep.txt")
  writeFileSync(marker,"Existing work")
  const result = spawnSync(process.execPath,["main.ts"],{
    env:{...process.env,MAKEFUN_OUTPUT_DIR:dir},encoding:"utf8"
  })
  assert.equal(result.status,1)
  assert.match(result.stderr,/Unsafe or stale output .*keep[.]txt/)
  assert.deepEqual(readdirSync(dir),["keep.txt"])
  assert.equal(readFileSync(marker,"utf8"),"Existing work")
}

const sources = inventory("game")
const screenshots = inventory("screenshots")
checkSource(sources)
checkImages(screenshots)
mkdirSync(".tmp",{recursive:true})
checkStaleOutput()
const dir = mkdtempSync(".tmp/verify-")
const first = build(dir)
compare(first,build(mkdtempSync(".tmp/verify-")))
compare(first,build(dir))
const expected = new Map()
for (const [name,data] of sources) expected.set("game/"+name,data)
for (const [name,data] of screenshots) expected.set("screenshots/"+name,data)
checkDossier(first.get("dossier.json"),sources,screenshots)
first.delete("dossier.json")
compare(expected,first)
console.log("Offline links, images, stale directory refusal, two clean builds and repeat build passed")
