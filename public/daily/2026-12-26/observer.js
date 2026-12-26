import {limit,mix,TAU} from "./paint.js";

const night="#101d39",ink="#132944",blue="#244663",thread="#fbf5df",yellow="#ffba24",red="#e83e23";
const tau=TAU;

// A flexible strip hangs under gravity at rest. Drag raises its free end.
// Fixed-length links keep the scarf and the wind cone from stretching.
export function cloth(n,length,wind,phase,cone=false,offset=0){
  const start=cone?0:-.16;
  const lift=Math.atan2(1,(wind/(cone?3.25:3.9))**1.52);
  const energy=limit(wind/9);
  const result=[];
  let x=0,y=0,angle=0;
  for(let i=0;i<=n;i++){
    const u=i/n,weight=cone?1:Math.min(1,u*4+.12);
    const wave=Math.sin(phase-u*(cone?4.8:8.4)+offset)+.39*Math.sin(phase*1.41-u*12.2);
    angle=start+(lift-start)*weight+wave*energy*(cone?.14:.37)*(.15+.85*u);
    if(i){x+=Math.cos(angle)*length/n;y+=Math.sin(angle)*length/n}
    result.push({x,y,nx:-Math.sin(angle),ny:Math.cos(angle),a:angle,u});
  }
  return result;
}
function swath(d,cloth,from,to,width,color,bottom=-1,top=1){
  const edge=(i,k)=>{
    const {x,y,nx,ny,u}=cloth[i],w=width(u)*k;
    return [x+w*nx,y+w*ny];
  };
  const points=[];
  for(let i=from;i<=to;i++)points.push(...edge(i,bottom));
  for(let i=to;i>=from;i--)points.push(...edge(i,top));
  d.shape(color,...points);
}
function scarf(d,wind,phase,tail){
  const points=cloth(36,tail?141:106,wind*.91,phase,false,tail?1.3:.6);
  const w=u=>tail?10.8+2*u:9.3+u;
  const base=tail?"#e0353d":"#a7223c";
  swath(d,points,0,36,w,base);
  swath(d,points,0,36,w,tail?"#ff6044":"#cf233c",-1,-.33);
  swath(d,points,0,36,w,"#530c3835",.72,1);
  for(const n of [29,31,32])swath(d,points,n,n+1,w,tail?"#fff2cc":"#e49579");
  const end=points.at(-1);
  d.at(end.x,end.y,1,end.a,()=>{
    for(let j=-2;j<=2;j++)d.line(base,2.85,-1,j*4.3,9+Math.cos(j)*2,j*5+Math.sin(phase+j)*1.7);
  });
}
function boot(d,x,y,back){
  d.at(x,y,1,0,()=>{
    const {round,shape,line,ellipse,linear}=d;
    round(-15,-42,34,32,7,back?"#162e4a":"#24466a");
    round(-19,-36,41,15,5,"#f2dfb4");
    for(let i=0;i<7;i++)line("#c9ad85",1.4,-16+i*5.7,-33,-16+i*5.7,-26);
    shape(linear(0,-29,0,-3,"#a9502d","#542930"),-18,-27,20,-27,21,-2,-33,-2,[-37,-14,-31,-17,-19,-18]);
    round(-37,-9,60,11,4,night);
    for(let i=0;i<6;i++)round(-34+i*9.6,-3.8,7,7,1.6,night);
    round(-37,-12,60,5,2,"#e3b880");
    for(let i=0;i<2;i++)line(thread,2.6,-19,-22+i*6,-5,-20+i*6);
    ellipse(-29,-15,7.5,1.8,"#fff8e3",-.23);
    if(back)shape("#101b3f50",-15,-38,20,-38,20,0,-35,0,-35,-9,-17,-19);
  });
}
function parka(d,t,bracing){
  const {shape,linear,round,ellipse,line,at}=d;
  // Canvas pack, webbing and a telescopic probe behind the jacket.
  at(31,-119,1,.07,()=>{
    round(-3,-38,38,101,15,"#133a56",night,3);
    round(6,-32,27,85,9,"#22607a");
    line("#58a0b0",3,31,-21,31,38);
    round(24,-12,16,48,5,"#25506b",night,2);round(24,-18,16,11,3,"#f88037");
    line(night,4,28,-20,28,-57);line("#d8e7e3",2,27,-39,27,-55);ellipse(28,-56,3,3,night);
    round(9,7,32,9,3,"#1a2d44");round(28,8,6,6,1,"#8bcdd3");
  });
  // Opposite sleeve, visible beyond the notebook.
  at(-31,-131,1,-.04-.1*bracing,()=>{
    shape("#c34520",-6,-4,[-25,8,-33,43,-21,55],16,45,13,5);
    round(-33,24,34,33,14,"#db501a");
    round(-47,22,30,31,11,ink);
    line(blue,4,-43,29,-37,44);
  });
  round(-44,-78,87,31,10,"#9f391d",ink,2);
  const outer=linear(-48,0,52,0,"#ffcf54","#ff8727","#dd4516");
  shape(outer,-47,-54,[-52,-72,-49,-141,-23,-153],[5,-169,41,-153,47,-127],[58,-98,51,-69,45,-54],[30,-45,-34,-45,-47,-54]);
  shape("#ffe18078",-31,-140,[-46,-115,-48,-62,-38,-56],-20,-56,-18,-142);
  for(let j=0;j<3;j++){
    const y=-67-23*j;
    line("#b43b194d",2.8,-47,y,[-10,y+10,36,y+5,49,y-2]);
    line("#ffd45a9e",1.6,-46,y+3,[-10,y+13,34,y+8,49,y+.8]);
  }
  line("#b03318",6,-14,-140,[-22,-90,-17,-55]);
  line("#f2bf6e",1.6,-14,-140,[-22,-90,-17,-55]);
  round(-20,-104,5,10,1.7,"#334160");
  for(let i=0;i<3;i++)ellipse(-10-i,-73-22*i,2.5,2.5,"#8c432b");
  round(1,-77,31,17,4,"#ca451e");round(0,-80,33,9,3,"#ffac34");
  line("#fdd199",1,3,-73,30,-73);
  line(ink,9,20,-143,[39,-103,44,-73]);
  line("#41758b",2,22,-143,[42,-103,45,-73]);
  const tremor=Math.sin(t*2.9)*1.1;
  // A compact field notebook with a padded cover.
  at(-39,-84+tremor,1,-.36+.07*bracing,()=>{
    round(-32,-37,51,61,4,night);
    round(-32,-38,49,57,3,"#306985",night,2);round(-28,-36,3,53,1,"#7eadd2");
    round(-16,-31,22,12,2,"#e8e3bf");
    line("#2b5370",1.1,-12,-27,1,-27);line("#2b5370",1.1,-12,-24,-4,-24);
    round(-33,-7,51,5,0,"#132642");
    round(-30,17,44,2.3,1,thread);
    line("#ef5930",2.5,-6,18,-6,24);
  });
  at(26,-126,1,-.02-.05*bracing,()=>{
    shape(linear(22,-11,0,52,"#ffad34","#ef5919"),-14,-10,[7,-22,27,-4,26,18],[31,37,-2,58,-35,48],
      -39,24,[-27,21,-15,17,-16,3]);
    line("#dc4519",2,-14,15,[4,22,18,13,23,10]);
    line("#ffc14a",2,1,40,[7,32,-1,24,-12,23]);
    shape("#f7efc0",-18,18,[-7,22,2,33,2,46],-8,49,[-9,37,-16,26,-24,23]);
    round(-38,22,18,29,5,"#b53720");
    ellipse(8,-.5,11,12.5,"#fff6d4",-.42,"#bd391d",1.6);
    line("#24728e",2.3,3,3,6,-5,11,2,14,-2);
    ellipse(11,-5,1.65,1.65,"#de4226");
    // Mitten, including a separate, opposable thumb.
    round(-61,18+tremor,33,32,13,ink);
    ellipse(-37,20+tremor,8.5,12,ink,-.7);
    line("#4e8197",2,-55,22+tremor,[-45,26+tremor,-46,43+tremor]);
    line(blue,3,-60,32+tremor,[-60,46+tremor,-46,48+tremor]);
  });
}
function hood(d,p,t,cold,bracing,rhythm){
  const {shape,round,ellipse,line,linear,at}=d;
  ellipse(8,1,58,54,"#dd5f1d",-.08,night,2);
  ellipse(5,1,54,49,"#fae4ad");
  for(let i=0;i<12;i++){
    const a=-.68+i*.193;
    ellipse(51*Math.cos(a)+7,43*Math.sin(a),8+3*Math.cos(a*19),10,"#fff2d0");
  }
  ellipse(1,4,49,45,"#442034");
  ellipse(-8,5,40,38,linear(0,-19,1,40,"#e89360","#ffd6a0","#ffb584"));
  ellipse(30,15,7,10,"#f39368");
  shape("#37213b",-48,0,[-46,-34,9,-37,34,-11],34,17,[16,12,14,-5],
    [14,1,5,4],[7,-4,-1,-6],[-2,3,-12,2],[-8,-3,-10,-10],[-24,4,-30,3],-28,-5);
  const pulse=Math.pow(Math.max(0,Math.cos(t*1.79+.39)),5);
  const blink=(((t%4.12)<.137||(t%6.31)<.1)||bracing>.81);
  for(const x of [-34,-5]){
    ellipse(x+2,22,9.4,5.8,mix("#ffaf7a","#ee5352",.29+cold*.71),-.06);
    if(blink)line("#32233c",3.2,x-3,13,x+2.5,11.2,x-2,9);
    else{
      ellipse(x,11,3.15,5.3-.85*bracing,"#201b31");
      ellipse(x-.94,9,1.2,1.55,"#ffffee");
    }
    line("#502139",2.6,x-4,3+(x< -20?1:-1)*bracing,x+3,2+(x< -20?-1:1)*bracing);
  }
  ellipse(-24,18,3.6,2.4,"#dd764e");
  if(cold>.56||bracing>.45)ellipse(-20,27,2.9,1.25+pulse*2,"#782e3c");
  else line("#7e3139",1.97,-25,26,[-22,31,-15,26]);
  at(1,-2,1,.035+bracing*.09,()=>{
    // Hand-knit hat, turned cuff and a pair of mirrored goggles.
    const brim=[-53,-22,[-53,-52,-33,-68,1,-67],[35,-66,48,-50,52,-19],48,-12,-50,-12];
    d.path(brim,"#ed4932",night,2,true);
    ellipse(13,-67,15.3,14,"#f8eccc");
    ellipse(6,-72,7,6,"#fffbdc");ellipse(16,-64,9,8,"#e5c597");
    for(let j=0;j<8;j++){
      const x=(j-3.5)*11.7;
      line("#ff8c52",2.45,x,-33,[x*.85,-53,x*.36+7,-62]);
    }
    round(-58,-37,115,31,11,"#c92728",night,2.2);
    for(let x=-52;x<51;x+=6)line("#ef5337",2.5,x,-32,x+1,-10);
    line("#ff9470",1.5,-53,-11,[-1,-9,53,-12]);
    round(-51,-31,108,14,4,night);round(32,-31,16,13,2,"#43748c");
    line("#c9e7f0",2.1,36,-29,36,-21,45,-21);
    const glass=linear(0,-42,7,-14,"#264378","#48b9dd","#f2e2b0","#366c95");
    for(const [x,w] of [[-56,36],[-18,45]]){
      round(x,-43,w,33,9,night);
      round(x+3,-40,w-6,27,7,"#ffc970");
      round(x+5,-38,w-10,23,6,glass);
      line("#ffffffc4",2.7,x+9,-26,x+17,-35);
      line("#ffffff95",1.6,x+13,-24,x+22,-34);
      line("#8a4534",1,x+5,-13,x+w-8,-13);
    }
    ellipse(34,2,12,18,"#112946");
    ellipse(37,1,10,14,"#286987");ellipse(39,-1,5.2,9.3,"#50a0b2");
  });
  d.c.save();
  // A breath plume drifts away from the mouth in the cold.
  const e=(rhythm*.41)%1;
  const a=(1-e)*limit(cold*1.3)*limit(e*6);
  d.c.globalAlpha=a*.73;
  const x=-37-48*e+bracing*e*e*28;
  for(let j=0;j<5;j++){
    const r=(3+e*13)*(1-.06*j);
    ellipse(x-j*6*e,27-27*e+5*Math.sin(j+e*6)*e,r*1.44,r,p.snow);
  }
  d.c.restore();
}
export function observer(d,p,air,wind,t,phase){
  const brace=limit(wind/18),cold=limit((6-air)/27+brace*.24);
  const sidesway=brace*(1+.063*Math.sin(phase));
  const bob=1.45*Math.sin(t*2.52)+.88*cold*Math.sin(t*21.8);
  const dx=-8*brace+Math.sin(t*2.04)*1.2;
  const dy=bob+4.6*sidesway;
  const {ellipse,round,at,shape,line}=d;
  d.at(369,442,1.16,0,()=>{
    ellipse(22,1,102,10,p.shadow+"76",-.023);
    ellipse(0,0,59,7,p.near+"63");
    for(const [x,y] of [[25,-3],[-20,2]]){
      round(x-16,-64,33,48,8,ink);
      line(blue,4,x+9,-55,x+9,-33);
      boot(d,x,y,x>0);
    }
    ellipse(-57,4,21,3,p.snow);ellipse(36,2,14,2.3,p.snow);
    at(dx,dy,1,-.126*sidesway,()=>{
      at(41,-142,1,.13,()=>scarf(d,wind,phase,false));
      at(39,-150,1,-.108,()=>scarf(d,wind,phase,true));
      parka(d,t,brace);
      at(-5,-189+bob*.19,1,-.047+.133*brace+.016*Math.sin(t*1.47),()=>hood(d,p,t,cold,brace,t));
      // Wrap the front of the scarf over the lower edge of the hood.
      shape("#bd2634",-50,-158,[-35,-146,9,-146,32,-158],[51,-171,62,-139,43,-130],
        [19,-114,-18,-121,-44,-128],[-55,-132,-56,-150,-50,-158]);
      shape("#ff5237",-50,-158,[-27,-147,11,-145,38,-160],[54,-164,53,-152,47,-148],
        [16,-133,-33,-137,-50,-147]);
      line("#e5352c",4.3,-42,-136,[4,-124,32,-135]);
      line("#ff8760",2.8,-46,-155,[-13,-142,20,-154]);
      for(let j=0;j<3;j++)line("#ffe2b6",2.35,17-j*4,-152+j,21-j*4,-141+j);
    });
  });
}
const lightMetal="#d6f2fa",darkMetal="#2c5470";
function tripod(d,p){
  const {line,ellipse,round,box}=d;
  ellipse(20,424,98,9,p.shadow+"87");
  for(const [x,y] of [[4,385],[-53,426],[47,429]]){
    line(ink,8,0,273,x,y);line(lightMetal,3,-2,273,x-2,y-1);
    line(blue,5,0,365,x*.87,y-22);
    round(x-9,y-3,18,7,3,ink);
    round(x-12,y+2,14,4,2,p.snow);
  }
  box(-4,80,10,290,ink);
  box(-3,80,6,288,darkMetal);box(-3,80,2.7,290,lightMetal);
  for(const y of [94,159,276,354]){
    round(-7,y,16,8,2,ink);box(-5,y+2,5,3,lightMetal);
  }
  line(ink,2,1,207,[22,230,8,270,20,277],19,307);
  round(-7,65,15,21,5,ink);round(-5,65,8,16,4,yellow);
  ellipse(0,64,7.52,7,red);
  ellipse(-2,61,2.4,2.4,"#fffabd");
}
function socket(d,wind,phase){
  const {line,ellipse,at}=d;
  const bend=Math.atan2(1,(wind/3.25)**1.52);
  const ax=Math.cos(bend)*39+19,ay=Math.sin(bend)*37;
  at(ax,ay,1,0,()=>{
    const nx=-Math.sin(bend)*23,ny=Math.cos(bend)*23;
    line(ink,1.5,-ax,-ay,nx,ny);line(ink,1.5,-ax,-ay,-nx,-ny);
    const points=cloth(40,138,wind,phase,true);
    const width=u=>23-13*u;
    swath(d,points,0,40,width,"#ed3f1c");
    for(const i of [8,24])swath(d,points,i,i+8,width,"#fff7e2");
    swath(d,points,0,40,width,"#6313294d",.22,1);
    swath(d,points,0,40,width,"#fff7ac63",-.8,-.54);
    ellipse(0,0,7,23,"#762334",bend,red,2.5);
    at(points[40].x,points[40].y,1,points[40].a,()=>line("#ce3418",2,0,-10,0,10));
  });
}
export function cups(d,x,y,angle,s=1){
  d.at(x,y,s,0,()=>{
    const {line,round,ellipse}=d;
    const spin=[0,1,2].map(j=>angle+j*tau/3).sort((a,b)=>Math.sin(a)-Math.sin(b));
    round(-5,0,10,33,2,ink);line(thread,2,-2,6,-2,28);
    for(const a of spin){
      const z=Math.sin(a),c=Math.cos(a),x=39*c,y=8.8*z;
      line(ink,3.46,0,0,x,y);line(lightMetal,1.34,0,-.9,x,y-1);
      ellipse(x,y,10.8,10,ink);ellipse(x-2,y-4,7.2,5,blue);
      ellipse(x-3,y-5,3.6,1.73,lightMetal,-.37);
      if(c<0)ellipse(x-y*.41,y+.4,Math.abs(c)*7.23,9.7,night,.09,darkMetal,1.5);
    }
    ellipse(0,0,7.8,6.8,yellow,0,ink,2);
  });
}
export function sensors(d,p,wind,phase,angle,air){
  d.at(624,0,1,0,()=>{
    tripod(d,p);
    d.at(0,83,1,0,()=>socket(d,wind,phase));
    const {box,round,line,linear,ellipse,c}=d;
    line(ink,6,0,217,-70,217);line(lightMetal,2.7,-1,216,-70,216);
    cups(d,-70,185,angle,.98);
    round(-77,213,15,12,4,darkMetal);box(-75,216,10,3,lightMetal);
    line(night,1.43,-68,225,[-52,274,-9,179,2,261]);
    round(-39,265,83,77,6,ink,night,2);
    round(-41,261,81,76,6,linear(-40,0,44,0,lightMetal,"#8da8bb"),ink,2);
    round(-46,253,90,13,3,ink);round(-48,250,93,7,3,p.snow);
    round(-33,271,65,35,3,night);round(-30,274,59,29,2,"#07364a");
    c.save();c.textAlign="center";c.font="500 21px Meter, monospace";c.fillStyle="#92ffe6";c.fillText(wind.toFixed(1),-.32,295);c.restore();
    for(let i=0;i<4;i++)round(-30,313+i*4.7,36,2.6,1.2,blue);
    ellipse(25,320,6,6,darkMetal);ellipse(25,320,3.6,3.6,"#a7ff93");
    // The small side thermometer follows the air control.
    round(50,247,24,113,9,"#d4e7ee",ink,2);
    for(let j=0;j<9;j++)box(52,258+j*10,j%2?4:7,1.3,darkMetal);
    const top=268+(15-air)*1.82;
    round(61,254,6,94,2.9,thread);round(61,top,6,347-top,2.9,"#ed4734");
    ellipse(64,347,6.5,6.5,"#ec432e");ellipse(62,345,1.9,1.8,"#ffc989");
  });
}
