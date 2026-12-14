export const navy="#101d29",ink="#0a1420",gold="#ffd483",ivory="#fff4d5"
export const aqua="#73e6ff",red="#ff836c",pale="#b8cbd2"
export const X=p=>54+p%12*76
export const Y=p=>161+Math.floor(p/12)*76

export function box(c,x,y,w,h,fill,border,r=0,width=1) {
  c.beginPath()
  c.roundRect(x,y,w,h,r)
  paint(c,fill,border,width)
}
function paint(c,fill,border,width) {
  if(fill) {
    c.fillStyle=fill
    c.fill()
  }
  if(border) {
    c.lineWidth=width
    c.strokeStyle=border
    c.stroke()
  }
}
export function oval(c,x,y,w,h,fill,border,width=2) {
  c.beginPath()
  c.ellipse(x,y,w,h,0,0,Math.PI*2)
  paint(c,fill,border,width)
}
export function poly(c,fill,border,...points) {
  c.beginPath()
  for(let i=0;i<points.length;i+=2) c.lineTo(points[i],points[i+1])
  c.closePath()
  paint(c,fill,border,2)
}
export function line(c,color,w,...points) {
  c.beginPath()
  for(let i=0;i<points.length;i+=2) c.lineTo(points[i],points[i+1])
  paint(c,null,color,w)
}
export function label(c,text,x,y,size=18,color=ivory,align="left",weight=600,max=1200,font="Segoe UI") {
  c.textAlign=align
  c.textBaseline="middle"
  c.font=weight+" "+size+"px "+font
  c.fillStyle=color
  c.fillText(text,x,y,max)
}
export function banner(c,title,x,y,size,color=ivory,align="left",max=600) {
  label(c,title,x,y,size,color,align,700,max,"Georgia")
}
