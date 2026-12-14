import {ink,ivory,gold,oval,line,box,poly} from "./ink.js"

// Local coordinates around the belt. The same figures fill the initiative portraits.
export function drawChampion(c,u,x,y,scale=1) {
  c.save()
  c.translate(x,y)
  const boss=u.type==="Regent",shaman=u.type==="Shaman",swift=u.type==="Kestrel"
  if(boss) {
    scale*=1.1
    c.translate(0,3*scale)
  }
  if(swift) c.translate(0,4*scale)
  c.scale(u.side?-scale:scale,scale)
  c.lineJoin="round"
  c.lineCap="round"
  const ranger=u.type==="Ranger",mage=u.type==="Pyre",healer=u.type==="Oracle"
  const heavy=["Bulwark","Warden"].includes(u.type)
  const sling=u.type==="Slinger"
  const light=u.side?"#ff7658":"#57dafa"
  const mid=u.side?"#c83c3e":"#1961ae"
  const deep=u.side?"#702637":"#203766"
  const cloth=shaman?"#973b78":boss?"#691941":swift?"#37419c":mage?"#6546af":ranger?"#16788c":mid
  const rim="#202033"
  const steel="#dce8ed"
  const shade="#7393ad"
  const F=(color,...pts)=>poly(c,color,ink,...pts)
  const gem=(a,b,r,col)=>F(col,a,b-r,a+r*0.8,b,a,b+r,a-r*0.8,b)
  const rod=(a,b,d,e,color,w)=>{
    line(c,ink,w+3,a,b,d,e)
    line(c,color,w,a,b,d,e)
  }
  if(boss) {
    oval(c,0,-3,29,28,null,u.enraged?"#ff5726":gold,2)
    for(const sign of [-1,1]) {
      F(mid,sign*6,0,sign*22,-13,sign*30,-9,sign*28,17,sign*16,8,sign*10,14)
      line(c,gold,2,sign*11,1,sign*22,-8,sign*27,-6)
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
  if(heavy) {
    oval(c,-10,8,15,15,gold,ink,2.5)
    oval(c,-10,8,12,12,mid,deep)
    poly(c,deep,null,-21,9,1,6,-3,16,-10,19,-18,16)
    gem(-10,8,9,gold)
    oval(c,-10,8,3,3,ivory)
  }
  c.restore()
}
