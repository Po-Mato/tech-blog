import {TAU,random,limit} from "../paint.js";

export const liveries=[
  ["#bc3231","#eb4836","#922339","#551f35","#ff8b59"],
  ["#0b7078","#18a891","#09535f","#112d48","#74e4bc"],
  ["#244ca1","#427ce5","#253e87","#1b285c","#79caff"]
];
const coal="#10223e",night="#142d49",iron="#355371",steel="#62839b",light="#aacee9",cream="#fff3c7",gold="#ffbc4b",brass="#be682f";
const edge="#491e2c";
const {cos,sin}=Math;
function tire(d,x,y,r,t,ink,drive=false){
  const {ellipse,line}=d,a=t/r;
  const ring=(n,c)=>ellipse(x,y,n,n,c);
  ring(r,coal);ring(r-1.25,steel);ring(r-2.75,night);
  for(let i=0;i<8;i++){
    const p=a+i*TAU/8;
    line(drive?ink:iron,drive?2.7:1.9,x,y,x+(r-3.6)*cos(p),y+(r-3.6)*sin(p));
  }
  ring(r*.28,ink);ring(r*.15,cream);
  if(drive){
    const p=x+cos(a)*r*.48,b=y+sin(a)*r*.48;
    line(ink,5,x,y,p,b);ellipse(p,b,4,4,brass);
  }
}
function pane(d,x,y,w,h,i,time,p){
  const {round,box,ellipse,linear,line}=d;
  const lit=i%7!==3;
  round(x-1,y-1,w+2,h+2,3,p[2]);
  round(x,y,w,h,2.5,lit?linear(x,y,x,y+h,"#fffedc","#ffe48a","#f69152"):"#566e91");
  if(lit){
    const a=(i%5-2)*.45,b=sin(time*3+i)*.55;
    const f=i%3?"#955140":"#6c505c";
    if(i%4!==2){
      ellipse(x+w*.48+a+b,y+h-8,3.1,3.2,f);
      round(x+w*.5+a-4.9,y+h-6,10,6,3,f);
    }
    box(x+.5,y+1,4,2,"#fffdda");
  }
  line("#793b3266",1,x+1,y+5,x+w-1,y+5);
}
function carriage(d,x,t,dist,p,no){
  const {at,round,box,line,linear,ellipse}=d;
  at(x,0,1,0,()=>{
    box(0,-29,238,12,coal);
    for(const cx of [38,186]){
      round(cx-25,-25,50,17,5,night);
      for(const dx of [-12,12])tire(d,cx+dx,-11,11,dist,steel);
      line(iron,3,cx-16,-14,cx+16,-14);
    }
    box(0,-84,230,50,p[3]);
    round(4,-95,216,67,5,p[0]);
    box(5,-94,214,44,cream);box(5,-52,214,2,gold);box(6,-37,213,2,p[4]);
    box(6,-30,213,3,p[3]);
    for(let i=0;i<9;i++)pane(d,16+i*22,-82,16,23,i+no*10,t,p);
    for(const cx of [11,212]){
      line(p[3],1.4,cx,-86,cx,-41);
      line("#fff5c9",1,cx+1,-85,cx+1,-43);
    }
    for(let j=0;j<4;j++)ellipse(101+j*6,-43,1.45,1.45,gold);
    round(26,-109,173,13,5,night);
    round(0,-102,224,14,6,linear(0,-102,0,-88,light,steel,night));
    line("#ecfbff",3,4,-101,65,-102,86,-101,159,-102,170,-101,218,-101);
    box(3,-90,218,2,coal);
  });
}
function cab(d,t,p){
  const {box,round,line,linear,shape,ellipse}=d;
  round(-153,-142,101,101,5,p[3]);
  round(-149,-140,94,99,5,p[0]);
  box(-145,-137,84,64,p[1]);
  round(-139,-126,66,49,5,p[3]);
  for(const x of [-136,-104]){
    round(x,-123,28,43,3,linear(0,-123,0,-79,cream,"#ffe279","#ed7b42"));
    box(x+1,-122,24,4,"#ffffda");
    line("#fffefa",1.5,x+4,-112,x+11,-118);
  }
  // A little bear in the lamp-light, driving the locomotive.
  const y=-100+sin(t*5)*.6;
  for(const x of [-99,-83])ellipse(x,y-7,4,4,edge);
  ellipse(-91,y+18,13,10,"#282846");
  ellipse(-91,y+2,10,11,edge);ellipse(-86,y+5,7,4,"#f89c51");
  ellipse(-86,y,1.5,1.5,"#ffefc8");ellipse(-80,y+3,1.7,1.5,coal);
  shape(night,-103,y-7,-103,y-12,-84,y-12,-81,y-7,-76,y-6,-76,y-4,-102,y-5);
  line(gold,1.5,-101,y-7,-83,y-7);
  box(-145,-75,91,4,p[2]);box(-145,-72,91,2,gold);
  for(const x of [-147,-64])line(gold,2,x,-123,x,-54);
  round(-163,-150,119,14,6,night);round(-161,-153,115,10,5,steel);
  round(-163,-155,111,6,3,"#fffef1");
  round(-107,-154,41,6,3,light);
  for(const x of [-150,-54])line(iron,3,x,-144,x+2,-132);
  round(-129,-66,47,21,5,p[3],gold,1.5);
  // A star and two rails on the number plate.
  for(const x of [-119,-92])line(gold,1.8,x-3,-56,x+3,-56);
  shape(cream,-106,-63,-104,-58,-99,-56,-104,-54,-106,-49,-108,-54,-113,-56,-108,-58);
}
function boiler(d,p){
  const {box,round,ellipse,linear,shape,line,glow}=d;
  // Chimney, steam dome, whistle.
  round(-42,-142,42,45,17,linear(-42,0,0,0,p[3],p[0],p[1],p[0]));
  box(-45,-117,47,6,brass);box(-45,-117,47,2,gold);
  line(cream,2,-31,-136,-24,-138);
  box(16,-139,8,38,brass);box(17,-141,3,33,gold);
  round(11,-142,17,6,3,gold);
  shape(coal,56,-104,50,-142,43,-159,94,-159,87,-144,80,-104);
  shape(iron,66,-111,63,-145,56,-159,83,-159,78,-143,76,-111);
  round(42,-164,53,12,4,night);round(40,-165,57,4,2,steel);
  round(48,-151,42,5,2,gold);round(51,-125,35,5,2,brass);box(56,-124,28,2,gold);
  round(-64,-112,169,68,25,linear(0,-111,0,-44,steel,iron,night,coal,"#0c1934"));
  round(-57,-109,146,61,15,linear(0,-110,0,-48,p[4],p[1],p[0],p[2],p[3]));
  for(const x of [-39,12,61]){
    round(x,-111,7,65,3,p[3]);
    round(x,-111,4,65,2,linear(0,-111,0,-48,cream,gold,brass));
  }
  ellipse(92,-78,17,35,coal);ellipse(96,-78,16,34,iron);
  ellipse(99,-78,13,30,night);ellipse(100,-78,10,23,coal);
  ellipse(104,-78,7,13,p[0]);ellipse(106,-78,4,10,gold);
  line(brass,5,-54,-81,75,-81);line(gold,2,-54,-82,74,-82);
  for(const x of [-48,-24,0,26,50,72])ellipse(x,-83,1.7,2,cream);
  round(93,-119,21,22,5,coal);
  ellipse(114,-108,8,12,brass);ellipse(115,-108,7,10,cream);
  shape("#ffeba12b",116,-114,255,-132,255,-75,116,-101);
  glow(116,-108,42,"#ffca5266");ellipse(117,-108,5,8,"#fffdec");
}
function axle(d,dist,p){
  const {box,line,round,ellipse,shape}=d;
  box(-172,-37,287,17,coal);
  round(-161,-48,287,15,4,p[2]);box(-160,-48,285,3,gold);
  for(let x=-155;x<=120;x+=15)ellipse(x,-40,1.15,1.15,p[4]);
  for(const x of [-131,-75,-19])tire(d,x,-26,26,dist,p[1],true);
  tire(d,49,-15,15,dist,p[0]);tire(d,85,-15,15,dist,p[0]);
  round(14,-40,49,23,6,night);round(15,-38,46,12,5,steel);
  const a=dist/26,b=12.48*cos(a),y=-26+12.48*sin(a);
  line(coal,7,-131+b,y,-19+b,y,36+b,-31);
  line(light,4,-131+b,y,-19+b,y,36+b,-31);
  for(const x of [-131,-75,-19])ellipse(x+b,y,3.1,3.1,coal);
  for(const x of [20,56])round(x,-42,4,25,1,gold);
  shape(p[2],99,-35,119,-35,133,-6,95,-6);
  for(let i=0;i<4;i++)line(p[1],3,101+i*5,-32,99+i*10,-9);
  round(94,-10,44,7,3,gold);
  round(113,-43,21,10,3,night);round(130,-46,6,16,2,iron);
}
export function engine(d,x,y,z,t,dist,train){
  const p=liveries[train];
  d.at(x,y,z,0,()=>{
    for(let i=3;i>0;i--)carriage(d,-166-i*232,t,dist,p,i);
    d.at(0,Math.sin(t*18)*.51,1,0,()=>{cab(d,t,p);boiler(d,p)});
    axle(d,dist,p);
  });
}

export function trail(d,x,y,z,t,speed,light){
  const puffs=random(1333),span=2.45;
  const drift=limit(24+(speed??40)*.28,22,98);
  // Exhaust rises, expands and is carried backwards relative to the engine.
  // Wind controls dispersion only. This is a decorative view, not a wind vane.
  d.at(x,y,z,0,()=>{
    for(let i=0;i<32;i++){
      const phase=(t/span+i/32)%1;
      const dx=70-phase*span*(172+drift)+(puffs()-.5)*phase*27;
      const dy=-167-103*Math.sin(phase*2.21)-Math.cos(phase*15)*7*phase+(puffs()-.6)*phase*32;
      const size=(6+48*phase)*(.84+puffs()*.43);
      d.c.globalAlpha=(.69+.13*light)*(1-phase)**1.51;
      d.ellipse(dx,dy,size*1.33,size,"#e9f6fc");
      d.ellipse(dx-size*.28,dy-size*.5,size,size*.74,"#fffde6");
      if(i%3===1){
        d.c.globalAlpha*=.61;
        d.ellipse(dx+size*.8,dy-size*1.36,size*.27,size*.27,"#fffdf0");
      }
    }
  });
}
export function bridge(d,y,offset,z,rail){
  const {box,line,shape,at,round,ellipse}=d;
  const beam=rail?"#263651":"#213853",plank=rail?"#ac5042":"#3d6586";
  const width=222;
  at(0,y,z,0,()=>{
    const j=offset%width;
    for(let x=-width-j;x<720/z+width;x+=width){
      if(rail){
        box(x-13,32,26,215,beam);box(x-6,34,11,211,"#4c5775");
        shape(beam,x-55,30,x+54,30,x+13,88,x-13,88);
        shape("#4e6075",x-40,34,x+36,34,x,69);
        for(let k=0;k<3;k++){
          const h=x+k*74;
          line(plank,8,h,22,h+37,71,h+74,22);
          ellipse(h+37,70,4,4,beam);
        }
        box(x-.3,68,width+1,10,beam);box(x-.3,68,width+1,2,plank);
      }else{
        shape(beam,x-28,24,x+28,24,x+18,141,x-18,141);
        box(x-26,29,34,113,"#46647f");
        round(x-37,27,75,13,3,"#132541");
      }
      for(let k=0;k<12;k++){
        const dx=x+width*k/12;
        box(dx,7,10,6,night);
        if(!(k%2))box(dx+2,15,2.5,10,beam);
      }
    }
    box(0,0,725/z,7,coal);box(0,1,725/z,2,light);
    box(0,11,725/z,19,beam);box(0,13,725/z,3,plank);
    box(0,26,725/z,4,plank);
  });
}
