function skill(name,min,max,power,info,effect="strike",aim="enemy") {
  return {name,min,max,power,info,effect,aim}
}

export const roster = {
  Ranger: [17,12,4,
    skill("Longbow",2,5,6,"Keep two tiles of distance."),
    skill("Pin shot",2,5,5,"Stop the next move.","pin"),
    skill("Deadeye",3,6,9,"Fire before moving.","steady")],
  Warden: [32,10,3,
    skill("Iron cut",1,1,7,"Close strike."),
    skill("Shield rush",1,1,5,"Push one tile. Water deals 6.","push"),
    skill("Oathguard",0,0,0,"Take one adjacent ally hit.","guard","self")],
  Pyre: [16,9,4,
    skill("Cinder",1,4,6,"Sear a single enemy."),
    skill("Fireball",2,4,5,"Blast a cross. Ignite grass.","blast","ground"),
    skill("Flame line",1,3,4,"Burn a line across your aim.","line","ground")],
  Oracle: [18,7,4,
    skill("Sun ray",1,4,5,"Pierce the gloom."),
    skill("Mend",0,4,9,"Restore an ally's health.","heal","friend"),
    skill("Clear sky",0,4,0,"Cleanse and boost movement.","haste","friend")],
  Kestrel:[19,8,5,
    skill("Twin cut",1,1,7,"Strike with paired blades."),
    skill("Backstab",1,1,5,"Double vs pinned or flanked.","stab"),
    skill("Dash",1,4,0,"Leap to an empty tile.","dash","open")],
  Reaver:[16,8,3,skill("Cleave",1,1,5,"Close strike.")],
  Shaman:[15,6,3,skill("Root hex",1,4,4,"Bind a foe for one move.","pin")],
  Regent:[44,5,3,skill("Ash brand",1,3,7,"Enrage at half health.")],
  Slinger:[12,6,3,skill("Volley",2,4,4,"Ranged strike.")],
  Bulwark:[21,4,2,skill("Hammer",1,1,7,"Heavy strike.")]
}

export function deployUnit([type,x,y],id,side) {
  const [max,speed,move,...skills]=roster[type]
  return {id,type,side,max,hp:max,speed,move,skills,p:y*12+x,
    face:side?-1:1,pin:false,guard:false,haste:false}
}
