import {ink,ivory,gold,oval,line,box,poly} from "./ink.js"

const uniforms = {
  Shaman:"#973b78", Regent:"#691941", Kestrel:"#37419c",
  Pyre:"#6546af", Ranger:"#16788c", Slinger:"#a4382e"
}
const allies = {light:"#57dafa",mid:"#1961ae",deep:"#203766"}
const host = {light:"#ff7658",mid:"#c83c3e",deep:"#702637"}

function royalMantle(c, enraged) {
  const trim = enraged ? "#ff7333" : gold
  oval(c,0,-3,29,28,null,trim,2)
  if (enraged) {
    const halo = c.createRadialGradient(0,-4,8,0,-4,34)
    halo.addColorStop(0,"#ffcf52")
    halo.addColorStop(1,"#ff4a1800")
    oval(c,0,-4,34,34,halo)
    for (let i = -2; i <= 2; i++) {
      const x = i * 11
      poly(c,"#ffc152","#a43423",x-4,-14,x,-31,x+6,-17,x+2,-8)
    }
  }
  for (const sign of [-1,1]) {
    c.save()
    c.scale(sign,1)
    poly(c,"#982f42",ink,6,0,22,-13,30,-9,28,17,16,8,10,14)
    line(c,trim,2,11,1,22,-8,27,-6)
    line(c,"#642038",2,18,0,25,8)
    c.restore()
  }
}

function drawShield(c, unit, colors) {
  c.save()
  c.translate(-10,8)
  if (unit.side) {
    // An angular tower shield keeps the heavy enemy distinct in monochrome.
    poly(c,"#a5afbc",ink,-15,-12,0,-17,15,-12,12,8,0,17,-12,8)
    poly(c,colors.deep,ink,-12,-10,0,-13,12,-10,9,6,0,13,-9,6)
    for (const x of [-5,0,5]) line(c,colors.light,2,x,-7,x,6-Math.abs(x))
    line(c,gold,2,-9,-2,9,-2)
  } else {
    const rim = unit.guard ? "#aeffff" : gold
    oval(c,0,0,15,15,rim,ink,2.5)
    oval(c,0,0,12,12,colors.mid,colors.deep)
    poly(c,colors.deep,null,-11,1,11,-2,7,8,0,11,-8,8)
    poly(c,rim,ink,0,-9,7,0,0,9,-7,0)
    oval(c,0,0,3,3,ivory)
    if (unit.guard) oval(c,0,0,18,18,null,colors.light,2)
  }
  c.restore()
}

// Portraits keep their faction orientation. Board pieces turn with east/west orders.
export function drawChampion(c, u, x, y, scale=1, board=false) {
  const boss = u.type === "Regent"
  const shaman = u.type === "Shaman"
  const swift = u.type === "Kestrel"
  const ranger = u.type === "Ranger"
  const mage = u.type === "Pyre"
  const healer = u.type === "Oracle"
  const heavy = u.type === "Bulwark" || u.type === "Warden"
  const sling = u.type === "Slinger"
  const colors = u.side ? host : allies
  const {light,mid,deep} = colors
  const cloth = uniforms[u.type] ?? mid
  const orientation = board && Math.abs(u.face) === 1 ? u.face : u.side ? -1 : 1
  const size = boss ? 1.08 * scale : scale
  const baseline = swift ? 3 : boss ? 2 : 0
  c.save()
  c.translate(x,y + baseline * size)
  c.scale(orientation * size,size)
  c.lineJoin = "round"
  c.lineCap = "round"
  const rim="#202033"
  const steel="#dce8ed"
  const shade="#7393ad"
  const F=(color,...pts)=>poly(c,color,ink,...pts)
  const gem=(a,b,r,col)=>F(col,a,b-r,a+r*0.8,b,a,b+r,a-r*0.8,b)
  const rod=(a,b,d,e,color,w)=>{
    line(c,ink,w+3,a,b,d,e)
    line(c,color,w,a,b,d,e)
  }
  if (boss) royalMantle(c, u.enraged)
  if (u.haste) {
    for (const dy of [0,7]) {
      line(c,"#81ffda",2,-30,4+dy,-17,4+dy)
    }
  }
  if(healer) {
    oval(c,0,-21,17,7,null,ink,6)
    oval(c,0,-21,17,7,null,gold,3)
  }
  F(deep,-7,-7,-22,15,-30,18,-13,21,7,15,9,-3)
  poly(c,light,null,-9,-5,-28,8,-18,8,-22,12,-6,7)
  box(c,-13,12,11,11,ink,ink,3)
  box(c,4,12,12,11,ink,ink,3)
  line(c,shade,2,-11,19,-7,19)
  line(c,shade,2,8,19,13,19)
  const w=heavy?20:13
  F(healer?ivory:cloth,-w,-3,0,-9,w,-3,w-5,6,w-1,healer?22:16,0,19,-w-2,16,-w+4,6)
  poly(c,deep,null,-w,-1,0,1,-3,17,-w,14,-w+5,6)
  line(c,gold,2,-w+3,13,0,16,w-4,14)
  if(heavy) {
    F(shade,-21,4,-19,-5,-8,-8,-5,3,-12,9)
    line(c,steel,3,-18,-3,-11,-5)
  }
  if(swift) {
    for(const sign of [-1,1]) {
      F(steel,sign*15,9,sign*25,-8,sign*31,-10,sign*27,1,sign*19,12)
      rod(sign*13,6,sign*23,12,gold,2)
    }
  } else if(shaman) {
    rod(18,19,21,-16,"#ebb97a",3)
    oval(c,22,-16,8,8,deep,gold)
    gem(22,-16,6,"#ff83dd")
    line(c,gold,2,17,-24,15,-29)
    line(c,gold,2,27,-24,30,-29)
  } else if(ranger) {
    rod(20,-22,20,21,ivory,1)
    const bow=[20,-24,28,-14,30,-2,28,10,20,21]
    line(c,ink,6,...bow)
    line(c,gold,3,...bow)
    rod(8,1,30,1,ivory,1.5)
    poly(c,steel,null,34,1,27,-3,27,5)
  } else if(mage || healer) {
    rod(19,21,23,-14,gold,3)
    if(mage) {
      F("#ef5140",22,-8,15,-15,20,-24,21,-18,26,-30,31,-17,28,-11)
      poly(c,"#fff190",null,22,-10,20,-15,26,-22,27,-14)
    } else {
      oval(c,23,-13,7,7,gold,ink)
      box(c,21,-18,4,10,ink)
      box(c,18,-15,10,4,ink)
    }
  } else if(sling) {
    rod(18,16,21,-9,gold,4)
    rod(21,-9,15,-21,gold,3)
    rod(21,-9,28,-19,gold,3)
    oval(c,22,-15,5,5,shade,ink)
  } else {
    F(steel,16,6,23,-17,30,-22,30,-13,21,8)
    poly(c,shade,null,19,6,29,-19,28,-12,21,7)
    rod(13,1,24,6,gold,3)
  }
  oval(c,17,5,5,5,mid,ink)
  oval(c,0,-10,15,13,cloth,ink)
  F(rim,-9,-13,14,-15,13,-4,4,1,-7,-3)
  line(c,u.side?"#ffab4c":"#baffff",3,-3,-9,0,-8)
  line(c,ivory,3,9,-9,11,-10)
  if(swift) {
    F(cloth,-20,-7,-24,-21,-13,-17,-7,-26,7,-21,15,-15,5,-16,-10,-10,-10,-5)
    line(c,light,3,-18,-14,-6,-18,9,-16)
    line(c,mid,5,-5,-4,10,-3)
  } else if(boss) {
    F(u.enraged?"#ff752d":gold,-15,-12,-20,-28,-8,-21,0,-35,8,-21,18,-29,14,-12)
    line(c,ivory,2,-12,-15,12,-15)
    gem(0,-21,6,mid)
  } else if(shaman) {
    F(cloth,-15,-5,-13,-16,0,-23,14,-18,15,-12,6,-15,-8,-12)
    for(const sign of [-1,1]) {
      rod(sign*9,-16,sign*14,-30,ivory,2)
      rod(sign*11,-21,sign*20,-23,ivory,2)
    }
    gem(2,-18,5,"#ff9eca")
  } else if(ranger || healer || sling) {
    F(healer?ivory:cloth,-17,-6,-14,-19,-5,-26,7,-25,16,-15,5,-17,-9,-12,-10,-3)
    line(c,light,3,-14,-14,-5,-22,4,-22)
    if(ranger) F(gold,-10,-21,-24,-27,-20,-18,-10,-16)
  } else if(mage) {
    F(cloth,-23,-12,-13,-18,-9,-31,-16,-35,0,-32,11,-17,18,-13,4,-12,-13,-9)
    line(c,gold,3,-11,-16,8,-19)
    gem(3,-18,4,light)
  } else {
    F(heavy?shade:mid,-16,-9,-16,-17,-10,-23,5,-25,15,-19,17,-13,6,-13,4,-5,1,-13)
    line(c,heavy?steel:light,3,-12,-16,-9,-20,4,-22)
    if(u.side) {
      F(gold,-10,-16,-20,-20,-23,-30,-16,-24,-9,-23)
      F(gold,10,-20,17,-28,17,-20,14,-16)
    } else F(light,-6,-24,-16,-28,-24,-24,-20,-32,-8,-34,2,-26)
  }
  line(c,light,3,-9,-2,2,2,9,0)
  gem(1,4,4,gold)
  if (heavy) drawShield(c,u,colors)
  c.restore()
}
