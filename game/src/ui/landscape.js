import {X,Y,box,oval,line,poly} from "./ink.js"
import {tiles,adjacent} from "../rules/grid.js"

function fir(c,x,y,size,tint,autumn=false) {
  c.save()
  c.translate(x,y)
  c.scale(size,size)
  oval(c,-3,0,21,8,"#182b2bb0")
  box(c,-4,-14,8,16,"#593e32","#223237",2)
  for(let i=0;i<3;i++) {
    const h=-8-i*13,w=21-i*4
    poly(c,autumn?"#813536":"#154339",autumn?"#632d31":"#173b32",0,h-31,w,h-1,6,h-4,0,h+2,-w,h)
    poly(c,autumn?"#dc7540":tint,null,0,h-30,0,h-4,-8,h-8,-w,h-3)
    poly(c,autumn?"#ffd279":"#8bb467",null,0,h-30,-5,h-15,-w+3,h-5)
    poly(c,autumn?"#ad4742":"#28614b",null,0,h-28,11,h-9,1,h-13)
  }
  c.restore()
}

function cliffs(c,wall,keep) {
  oval(c,-2,20,36,12,"#2131397a")
  const n=wall?2:1
  for(let i=0;i<n;i++) {
    const y=17-26*i
    const cap=wall?(keep?"#767389":"#acb5a9"):"#e7c473"
    poly(c,"#846146","#563f39",-33,y-16,33,y-15,29,y+8,12,y+15,-19,y+13,-34,y+5)
    for(let j=0;j<5;j++) {
      const x=-30+12*j
      poly(c,j%2?"#614f47":"#a48158",null,x,y-3,x+10,y-3,x+8,y+10,x+3,y+12)
    }
    poly(c,cap,"#675236",-35,y-12,-26,y-36,10,y-41,31,y-34,34,y-11,19,y+1,-15,y+2)
    line(c,"#fff1bf",2,-30,y-12,-16,y-1,19,y-2,30,y-10)
    if(wall) {
      line(c,"#656863",3,-11,y-37,-7,y,14,y-1,12,y-39)
      if(keep) {
        line(c,"#363650",2,-29,y-19,29,y-19)
        if(i===1) {
          for(const left of [-29,-7,15]) {
            box(c,left,y-39,15,13,"#514e66","#333248",2)
            box(c,left,y-39,15,6,"#b7aaa9")
          }
          poly(c,"#932e36","#3b2630",-11,y-12,11,y-12,11,y+14,0,y+23,-11,y+14)
          poly(c,"#ffd07c",null,0,y-8,5,y+4,0,y+13,-5,y+4)
        }
      }
    } else {
      for(let k=0;k<2;k++) line(c,"#916235",4,-11,y-10-k*9,0,y-17-k*9,11,y-10-k*9)
    }
  }
}

export function drawFlame(c,x,y,z) {
  c.save()
  c.translate(x,y)
  c.scale(z,z)
  poly(c,"#e34427","#973322",-17,0,-21,-20,-13,-15,-5,-43,4,-19,13,-33,20,-10,11,4,-5,7)
  poly(c,"#ffab24",null,-12,1,-14,-13,-7,-8,-3,-31,6,-9,13,-18,11,0,0,5)
  poly(c,"#fff397",null,-5,2,-2,-13,6,1)
  c.restore()
}

export function paintValley(c,s) {
  const keep=s.level===2,autumn=s.level===1
  for(const p of tiles) {
    c.save()
    c.translate(X(p),Y(p))
    let a=Math.imul(p+896,1234567)
    const rnd=n=>{
      a=Math.imul(48271,a)>>>0
      return Math.floor(a/4294967296*n)
    }
    const k=s.land[p]
    const water="~=".includes(k)
    const grassy=keep?["#756476","#65586b","#706375","#786777","#685a6c"]:
      autumn?["#c49a56","#ba9355","#d4aa61","#bc8b51","#c19c5a"]:
      ["#91aa60","#9eb669","#a2b967","#97b36a","#8fa761"]
    const fill=water?"#26869a":k==="F"?"#6c9359":k==="M"?"#aa8155":grassy[rnd(5)]
    box(c,-38,-38,76,76,fill)
    if(water) {
      for(const q of adjacent(p)) {
        if("~=".includes(s.land[q])) continue
        c.save()
        c.rotate(Math.atan2(Y(q)-Y(p),X(q)-X(p)))
        box(c,25,-38,13,76,"#47b4b1")
        box(c,31,-38,7,76,"#f8d785")
        for(let j=-33;j<38;j+=11) oval(c,32+rnd(6),j,5,6,"#98ad63")
        c.restore()
      }
      for(let i=0;i<15;i++) {
        const x=rnd(54)-33,y=rnd(72)-36
        line(c,i%2?"#79d6cf":"#1c738b",2,x,y,x+6,y-2,x+12,y)
      }
      if(k==="=") {
        box(c,-38,-27,76,61,"#174950")
        for(let i=-38;i<38;i+=13) {
          box(c,i,-28+rnd(3),12,53,"#ca9259","#583c32",2,2)
          line(c,"#efc478",2,i+3,-21,i+3,17)
        }
        for(const y of [-26,24]) {
          box(c,-37,y-3,74,6,"#99613e","#523833",1,2)
          for(const x of [-31,31]) oval(c,x,y,6,5,"#ffd583","#693e32")
        }
      }
    } else if(k==="X") {
      box(c,-38,-38,76,76,"#442c3b")
      oval(c,0,0,36,29,"#9b3b37","#292435",4)
      oval(c,0,0,30,24,"#e55c2a","#ffac56",2)
      for(let i=0;i<14;i++) {
        const x=rnd(48)-24,y=rnd(40)-20
        oval(c,x,y,5,3,i%3?"#853433":"#ffd969")
      }
      drawFlame(c,5,13,0.9)
      drawFlame(c,-13,15,0.56)
    } else {
      if(keep) {
        for(const y of [-37,-12,13]) {
          box(c,-37,y,74,24,null,"#40394c70",3)
          line(c,"#45364988",2,y===-12?14:-14,y,y===-12?14:-14,y+24)
        }
      }
      for(let i=0;i<20;i++) {
        const x=rnd(64)-32,y=rnd(62)-30
        oval(c,x,y,2+rnd(5),2+rnd(3),i%2?"#515d3522":"#ffff9e22")
        if(i%4===0 && !keep) {
          line(c,"#557f4688",2,x-4,y-4,x,y,x+2,y-6)
          if(rnd(3)===0) oval(c,x-3,y-4,2,2,"#fff5a9")
        }
      }
      if(k==="F") {
        fir(c,14,8,0.74,"#478759",autumn)
        fir(c,-12,23,1.03,"#427951",autumn)
        fir(c,19,29,0.64,"#669550",autumn)
      }
      if(k==="M") {
        for(let i=0;i<9;i++) oval(c,rnd(48)-24,rnd(54)-27,11,4,"#7f6049","#cd9e63",1)
      }
      if(k==="H" || k==="#") {
        if(k==="#") {
          c.translate(0,5)
          c.scale(1,0.86)
        }
        cliffs(c,k==="#",keep)
      }
    }
    box(c,-37.5,-37.5,75,75,null,keep?"#322636bb":"#21373070")
    c.restore()
  }
}
