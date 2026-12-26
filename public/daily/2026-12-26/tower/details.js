// Additional station landmarks, drawn on the same miniature scale.
const gold="#ffc84d",cream="#fffad7",fire="#f84022",teal="#149384";
const white="#ffffff",ink="#142e54",blue="#2e689e",steel="#76b2ce";
function royalGate(d){
  d.ellipse(2,1,26,5,"#1a457864");
  d.box(-20,-9,40,11,"#fff8db");d.box(-20,-9,40,3,steel);
  for(const x of [-12,0,12]){
    d.round(x-3,-5,6,10,3,blue);d.box(x-3,0,6,5,blue);
    d.line("#e2a05c",.95,x-5,-5,x-5,2);
  }
  for(const [y,w] of [[-10,21],[-23,15]]){
    d.box(-w+3,y-11,2*w-6,11,fire);
    for(let x=-w+6;x<w-5;x+=6)d.box(x,y-8,3,7,ink);
    d.box(-w,y-11,2*w,3,teal);
    d.shape(ink,-w-6,y-16,[-w+3,y-10,-10,y-19],10,y-19,[w-2,y-10,w+6,y-16],
      [w+2,y-10,w-2,y-10],-w+2,y-10);
    d.line(white,1.5,-w-6,y-16,[-w+3,y-10,-10,y-19],10,y-19,[w-2,y-10,w+6,y-16]);
    d.line(gold,1,-w,y-9,w,y-9);
    d.box(-4,y-8,8,4,ink);d.box(-2.8,y-7,5.6,1.5,gold);
  }
}
function radar(d,night){
  d.ellipse(0,3,20,4,"#1c386e50");
  d.box(-14,-8,28,10,steel);d.box(-14,-8,10,10,cream);
  d.box(-8,-4,3,6,ink);d.box(-1,-6,11,3,night?gold:blue);
  d.shape(ink,-8,-8,-2,-24,4,-24,10,-8);
  d.line(white,2,-10,-8,10,-8);
  d.at(0,-22,1,-.55,()=>{
    d.shape(steel,-20,-7,[-15,15,16,16,21,-7]);
    d.line(blue,1,-9,-6,[-6,8,1,8,6,3]);
    d.ellipse(1,-7,20.5,5,cream);
    d.ellipse(1,-7,18,3.7,white);
    d.line(blue,1.5,-13,-6,1,-22,14,-6);
    d.line(blue,1.5,1,-6,1,-22);
    d.ellipse(1,-22,2.5,2.5,fire);
    d.line(gold,1.8,-4,-25,[1,-31,6,-25]);
    d.line(gold,1.2,-9,-27,[1,-37,11,-27]);
  });
}
function observatory(d,night){
  d.ellipse(1,1,22,5,"#112e5269");
  d.box(-15,-18,30,20,"#cbdcf4");
  d.box(-15,-17,8,18,white);
  d.box(9,-17,6,18,steel);
  d.box(-5,-9,9,12,ink);
  for(const x of [-12,7])d.box(x,-9,5,6,night?gold:"#1b588f");
  d.shape(white,-17,-17,[-17,-44,17,-44,17,-17]);
  d.shape("#91c8ed",6,-36,[18,-31,17,-17],9,-17,[11,-25,6,-36]);
  d.shape("#1a4479",-9,-18,[-9,-34,1,-37],7,-35,[-1,-32,1,-18]);
  d.line(fire,2.8,-17,-17,17,-17);d.line(gold,1.2,-17,-15,17,-15);
  d.at(-5,-26,1,.8,()=>{
    d.box(-20,-3,22,6,blue);d.box(-22,-4,5,8,ink);d.line(white,1,-20,-2,1,-2);
    d.ellipse(-22,0,1.6,4,teal);
  });
  if(night)d.glow(-14,-41,11,"#c4ffff98");
}
function gantry(d,boat){
  d.box(-28,-4,53,6,blue);d.line(ink,2,-29,-5,24,-5);
  for(let x of [-15,-6]){
    d.line("#e04c33",3,x,-4,x+6,-34);
    d.line(gold,1,x+1,-4,x+7,-34);
  }
  d.line(ink,1,-25,-31,-6,-44,23,-31,15,-31,15,-18);
  d.line(fire,2.3,-25,-32,24,-32);d.line(gold,1.5,-25,-34,24,-34);
  d.line(fire,3,-6,-44,-6,-28);d.box(-24,-33,7,8,fire);
  d.box(-6,-30,10,8,cream);d.box(-1,-28,5,3,blue);
  d.box(10,-21,11,7,gold);d.box(10,-21,3,7,fire);
  for(let y=-26;y<-6;y+=6)d.line(fire,1.3,-4-y/6-10,y,-3-y/6,y+4);
  d.box(-26,-10,13,6,gold);d.box(-12,-10,12,6,fire);
  boat(d,9,5);
}
function marina(d){
  d.ellipse(1,3,24,4,teal);
  d.line(cream,1.6,-25,1,[-10,4,14,7,26,1]);
  d.shape(ink,-23,-7,22,-7,15,0,-11,0);
  d.shape(fire,-20,-6,20,-6,15,-2,-15,-2);
  d.line(ink,1.8,-3,-6,-3,-45);
  d.shape(gold,-3,-45,10,-42,-3,-39);
  d.shape(cream,-1,-39,[18,-22,20,-9],-1,-11);
  d.shape("#ff662e",-1,-39,[9,-23,10,-11],-1,-11);
  d.shape(white,-5,-37,-22,-10,-5,-11);
  d.shape("#6abdc3",-5,-29,-16,-13,-5,-13);
  d.line(white,1.3,-22,-7,22,-7);
}
function ferry(d,night){
  d.ellipse(1,3,24,4,teal);
  d.shape(ink,-24,-9,[-18,-6,23,-9],16,0,-16,0);
  d.line(white,1.5,-27,-4,[-19,5,9,6,25,0]);
  d.shape(fire,-22,-6,20,-7,17,-3,-19,-3);
  d.box(-17,-19,31,10,white);d.box(-10,-24,14,6,cream);
  d.box(-8,-31,5,8,fire);d.box(-8,-33,5,3,ink);
  d.line(blue,1,6,-15,7,-34);d.line(blue,1,0,-29,12,-29);
  d.shape(gold,7,-34,7,-29,16,-33);
  d.box(-17,-18,31,3,blue);
  for(let x=-14;x<14;x+=5)d.box(x,-13,3,2,night?gold:ink);
  d.ellipse(-11,-37,4,3,"#ffffffb9");d.ellipse(-18,-41,6,4,"#ffffff80");
}
function storehouse(d){
  for(const [x,h] of [[-8,36],[6,26]]){
    d.ellipse(x,0,8,3,steel);
    d.box(x-8,-h,16,h,white);d.box(x+2,-h,6,h,steel);
    d.box(x-8,-h+5,16,5,"#ff8254");
    d.shape(fire,x-10,-h,x,-h-7,x+10,-h);
    d.line(white,1.6,x-10,-h,x,-h-7,x+10,-h);
    d.box(x-5,-h+14,4,5,blue);
  }
}
function fruitTree(d,x,y,k){
  d.at(x,y,k,0,()=>{
    d.ellipse(2,2,12,3,"#14556d6c");d.line("#904934",3,0,1,0,-13);
    d.ellipse(0,-15,13,12,"#138677");d.ellipse(-5,-21,9,9,"#3aa759");
    d.ellipse(4,-23,8,7,"#50a74a");
    for(let [u,v] of [[-8,-17],[1,-11],[8,-21],[-3,-25]]){
      d.ellipse(u,v,3.4,3.4,"#ff8921",0,gold,.8);d.ellipse(u-1,v-1,1,1,cream);
    }
  });
}
export function detail(kind,d,id,night,{pine,cabin,boat,peak}){
  if(kind==="gate"){
    pine(d,-24,3,.86);pine(d,23,3,1.15);royalGate(d);
  }else if(kind==="radio"){
    pine(d,19,-3,1.22);radar(d,night);pine(d,-17,3,.86);
  }else if(kind==="dome"){
    pine(d,-19,-2,1.33);observatory(d,night);pine(d,19,1,1.21);
  }else if(kind==="pier")gantry(d,boat);
  else if(kind==="sail")marina(d);
  else if(kind==="jetty")ferry(d,night);
  else if(kind==="silo"){
    pine(d,-20,-1,1.16);storehouse(d);cabin(d,14,5,.88);
  }else if(kind==="fruit"){
    fruitTree(d,-6,-1,1.37);fruitTree(d,12,2,1);cabin(d,-15,5,.72);
  }else if(kind==="fir"){
    peak(d,5,-6,18,28);
    pine(d,19,2,1.07);pine(d,-1,-3,1.7);pine(d,-15,2,2.3);cabin(d,6,4,.96);
  }
}
