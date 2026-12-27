import {draw,random,grain} from "../paint.js";
import {constellations} from "./stars.js";

export const width=1000,height=466;
const moon="#edfaff",ice="#98cae8",warm="#ffcb78",light="#fff1b1",deep="#091d3a";
function firmament(d,atlas){
  const r=random(1226),{box,linear,line,ellipse,glow,shape}=d;
  box(0,0,width,height,linear(0,0,0,353,"#071935","#122e58","#1e4b75","#6960a6","#f495ae","#ffd098"));
  glow(370,318,260,"#ffae7b94");
  for(let i=0;i<385;i++){
    const x=r()*1000,y=r()*290;
    const s=1.2*r()+.18;
    ellipse(x,y,s,s,i%4?moon+"6c":light+"b8");
  }
  for(const [x,y,a] of [[30,39,85],[525,201,70],[718,122,78],[234,199,60],[691,32,54]]){
    line(linear(x,y,x+a,y-28,"#adffffaa","#83baf900"),1.6,x,y,x+a,y-28);
    ellipse(x,y,2,1.3,moon);
  }
  for(let i=0;i<24;i++){
    const x=r()*1130-110,y=221+r()*100,w=35+140*r(),h=1+r()*9;
    shape(i%3?"#ffece427":"#ffc8e350",x-w,y+h,x-w*.3,y+h*.4,[x-w*.16,y-h,x+w*.13,y-.5],
      x+w,y+1,x+w*.17,y+h);
  }
  constellations(d,atlas);
}
function landscape(d){
  const {shape,linear,box,line,glow,ellipse}=d,r=random(863);
  // A pen-and-ink skyline, not an elevation profile.
  function ridge(points,a,b,c){
    const shades=linear(0,227,0,378,a,b);
    for(let i=1;i<points.length-1;i+=2){
      const [x,y]=points[i],[l,ly]=points[i-1],[v,vy]=points[i+1];
      const u=x-l,w=v-x;
      const left=[l,ly,l+u*.23,ly+(y-ly)*.32+2,l+u*.43,ly+(y-ly)*.48+1,
        x-u*.22,y+(ly-y)*.28-4,x-u*.13,y+(ly-y)*.17-2,x,y];
      const right=[x+w*.17,y+(vy-y)*.18+3,x+w*.25,y+(vy-y)*.28-1,
        x+w*.6,y+(vy-y)*.68-2,x+w*.77,vy-(vy-y)*.19+1,v,vy];
      shape(shades,...left,...right,v,height,l,height);
      shape(c,x,y,...right,v,vy+19,x+w*.55,vy+14,x+w*.22,y+(vy-y)*.9,x+w*.33,y+(vy-y)*.95,x+w*.18,y+29);
      shape(a+"b7",...left,x-u*.05,y+12,x-u*.2,y+19,x-u*.1,y+16,x-u*.25,y+36,x-u*.4,y+27);
      line("#ffdecd8f",2,...left,x+w*.06,y+5);
    }
  }
  ridge([[-170,345],[35,231],[129,308],[208,253],[308,311],[398,272],[447,312],[539,244],[628,304],[752,239],[827,329],[970,226],[1072,323]],
    "#ffd3ce","#8b82bf","#8278b8");
  ridge([[-94,365],[82,265],[205,336],[269,303],[362,351],[501,281],[575,339],[642,265],[744,363],[854,298],[898,332],[989,264],[1060,325]],
    "#d6d5ee","#586899","#51619b");
  shape("#324f7c",0,290,118,323,244,345,340,356,482,336,553,344,731,313,854,340,1000,297,1000,466,0,466);
  glow(324,360,185,"#f3c5b454");
  for(let i=0;i<110;i++){
    const x=65+r()*790,y=332+Math.sin(x/160)*17+r()*37;
    const h=r()*10,w=4+r()*9;
    box(x,y,w,h+14,i%2?"#2f4c75":"#476091");
    shape("#a2bcde",x-2,y+1,x+w*.58,y-4,x+w+2,y+1);
    ellipse(x+.5*w,y+4,1.7,1.3,light);
    if(i%7===0)glow(x+.5*w,y+4,9,"#ffac6877");
  }
}
function spruce(d,x,y,h,color,cap){
  d.at(x,y,h/65,0,()=>{
    d.box(-2,-30,4,30,color);
    for(let i=3;i>=0;i--){
      const w=5+i*3.9,t=-65+i*11;
      d.shape(color,0,t,-w,t+23,-w*.25,t+19,-w*.6,t+24,w*.23,t+21,w,t+23);
      if(cap)d.shape(cap,0,t,-w*.8,t+17,-w*.06,t+12,-1,t+17,w*.69,t+17);
    }
  });
}
function railway(d,completed){
  const {shape,line,box,ellipse,round,linear,glow}=d;
  // A single train crosses a snow-covered viaduct. Lit carriages
  // appear for each activity the player has started.
  for(let i=0;i<12;i++){
    const x=128+i*66;
    box(x,379,11,87,"#183150");
    line("#183150",7,x+6,411,[x+35,357,x+72,411]);
    line("#7594c4",2,x,397,x,440);
  }
  box(106,376,825,11,"#1a365e");box(106,374,825,3,moon);
  for(let j=0;j<4;j++){
    const x=281+j*63;
    const open=!!completed[j];
    box(x,354,61,19,"#193a59");
    round(x,352,61,16,3,linear(0,352,0,368,"#ffbc82","#f75b35","#b5332c"));
    box(x+2,351,57,2,moon);
    box(x+1,363,59,2,"#ffba5f");
    for(let k=0;k<6;k++){
      const a=x+4+k*9;
      round(a,355,6.5,6,1,open?light:k%3===0?warm:"#2f5372");
      if(open)glow(a+3,359,10,"#ffb13672");
    }
    for(const u of [9,51])ellipse(x+u,371,3.5,3.5,deep);
  }
  shape("#fc7438",535,352,563,352,[583,352,591,368],591,372,535,372);
  shape(moon,535,351,563,351,[574,351,580,356],535,354);
  shape(deep,555,356,578,356,587,364,555,364);
  box(539,356,10,8,light);
  box(534,368,57,3,"#9e3d39");
  glow(590,367,20,"#ffb64dd1");ellipse(590,366,3,2,light);
  for(let i=0;i<5;i++){
    const x=195+i*112;
    box(x,336,2.5,39,"#1e385b");
    line(deep,2,x,340,x+11,338,x+12,341);
    glow(x+12,342,12,"#ffc857ac");
    ellipse(x+12,342,2.5,1.4,light);
    line("#1e385bbb",1,x,337,[x+56,348,x+112,337]);
  }
}
function station(d){
  const {line,box,shape,ellipse,round,glow,at,linear}=d;
  // Cylindrical observation room, slotted dome and refracting telescope.
  at(761,415,.97,0,()=>{
    ellipse(0,1,142,13,"#33537f66");
    const metal=linear(-91,0,89,0,"#6885ac","#d8eef0","#a4c9e1","#7395ba","#304f7c");
    box(-88,-68,176,64,metal);
    ellipse(0,-4,88,10,metal);
    for(let i=-2;i<=2;i++){
      const a=i*.62,x=77*Math.sin(a),u=Math.cos(a);
      const w=8+10*u,y=-53+9*u;
      round(x-w/2-3,y-3,w+6,27,4,"#385879");
      round(x-w/2,y,w,21,2,linear(x,y,x,y+19,"#fff9c6","#ffb451","#ed5b2e"));
      line("#322f45",2,x-w/2,y+8,x+w/2,y+8);
      if(!i||i===-1)line("#322f45",2,x,y,x,y+21);
      glow(x,y+7,w+8,"#ffaa3e78");
    }
    ellipse(0,-68,99,15,deep);box(-99,-80,198,12,deep);
    ellipse(0,-79,99,14,"#6090b0");ellipse(0,-81,99,13,moon);
    ellipse(0,-79,87,10,"#2a436e");
    for(let i=-6;i<=6;i++){
      const x=97*Math.sin(i*.25),y=-73+Math.cos(i*.25)*15;
      box(x,y-18,2,18,deep);
    }
    line(deep,2,-97,-91,[-61,-71,61,-71,97,-91]);
    const dome=linear(-70,-145,66,-67,"#ffe8ce","#c3e9f3","#88bcd8","#396398","#224272");
    shape(dome,-77,-81,[-74,-180,65,-196,77,-81],[12,-69,-77,-81]);
    line("#e9f6ff",3,-76,-83,[-73,-161,-9,-157]);
    line("#4f78a4",2,34,-79,[33,-137,9,-155]);
    line("#a1d8ed",1.8,38,-79,[35,-134,12,-154]);
    line("#41698e",2,61,-80,[58,-121,30,-151]);
    line("#41698e",2,-66,-80,[-66,-120,-35,-148]);
    shape("#163455",-43,-83,[-45,-139,-18,-167,7,-156],[-15,-143,-6,-85]);
    shape("#071a34",-34,-82,[-38,-122,-18,-144,-3,-147],[-11,-134,-7,-84]);
    line(moon,4,-42,-84,[-45,-134,-19,-162,3,-157]);
    line(ice,3,-6,-84,[-12,-144,6,-154]);
    at(-22,-103,1,.48,()=>{
      const barrel=linear(0,-14,0,16,"#ffb94c","#fff3c6","#f98632","#ac3831");
      round(-87,-15,90,30,4,deep);box(-82,-12,81,23,barrel);
      for(const x of [-78,-53,-18]){
        round(x,-15,7,30,1,deep);
        box(x+1,-14,2,21,"#537a9c");
      }
      ellipse(-86,0,9,18,deep);ellipse(-88,0,6,14,"#5fe4ff");ellipse(-90,0,4,10,"#21468b");
      ellipse(-90,-6,2,4,moon);
    });
    box(100,-104,3,111,deep);line(deep,2,89,-80,115,-80,103,-104,90,-81);
    shape("#fc7543",103,-96,120,-98,138,-91,126,-83,103,-86);
    box(103,-96,4,10,moon);
    glow(101,-105,12,"#ff7953c7");ellipse(101,-105,3,3,warm);
  });
}
function cabin(d,x,y,scale){
  const {shape,line,box,round,glow,linear}=d;
  d.at(x,y,scale,0,()=>{
    box(-44,-48,110,48,"#8d423a");
    for(let i=0;i<7;i++)box(-44,-43+i*6,108,2,"#653641");
    shape("#d0613e",-44,0,-44,-44,0,-79,43,-47,43,0);
    for(let i=0;i<7;i++)box(-44,-41+i*6,87,1.5,"#92413c");
    box(28,-91,12,26,"#314971");round(25,-93,19,6,2,moon);
    shape(ice,0,-82,35,-82,81,-45,41,-45);
    line(deep,9,-51,-39,0,-82,48,-42,76,-42);
    line(moon,7,-53,-43,0,-86,48,-47,79,-47);
    line(moon,5,1,-85,35,-85,81,-48);
    round(-11,-32,22,32,2,deep);
    for(const [u,v] of [[-30,-33],[18,-33],[49,-33],[-6,-59],[-6,-26]]){
      round(u-3,v-3,18,20,2,deep);
      box(u,v,12,14,linear(u,v,u,v+14,light,warm,"#f47233"));
      box(u,v+5,12,2,"#713f39");box(u+5,v,1.6,14,"#713f39");
      box(u-4,v+16,20,3,moon);
      glow(u+6,v+7,22,"#ff9a3969");
    }
    round(-49,-2,121,7,3,"#d3ebff");
  });
}
export function paint(c,atlas){
  const d=draw(c),r=random(129);
  c.save();c.beginPath();c.rect(0,0,width,height);c.clip();
  firmament(d,atlas);
  landscape(d);
  railway(d,atlas.sections.map(g=>g.count));
  d.shape("#5085b1",0,333,[199,352,391,407,553,391],[761,383,898,328,1000,322],1000,466,0,466);
  for(let i=0;i<80;i++){
    const x=r()*1000;
    const y=396-51*Math.cos(x/160)+r()*9;
    if(x>180&&x<580)continue;
    spruce(d,x,y+29,20+r()*49,"#1c3d6a",i%2?"#75a7cf":"");
  }
  d.shape(d.linear(0,371,0,height,"#d0edfd","#89b8dc","#517bb0"),0,361,[129,361,273,426,433,427],
    [611,429,794,364,1000,355],1000,466,0,466);
  d.shape("#33558b73",0,415,[173,364,259,446,508,430],[257,463,96,387,0,424]);
  d.shape("#4173a678",533,455,[637,398,796,406,1000,388],1000,410,[767,402,533,455]);
  cabin(d,252,413,.62);cabin(d,113,396,1.14);
  station(d);
  for(const x of [6,38,176,201,305,611,645,886,919,947,997]){
    const h=x<60||x>930?110+r()*95:55+r()*71;
    const y=432+Math.cos(x/40)*16;
    spruce(d,x,y,h,"#11315a","#8ab8db");
  }
  d.shape("#244b78",0,424,[144,404,242,470,459,454],[699,455,828,404,1000,421],1000,466,0,466);
  for(let i=0;i<34;i++){
    const x=r()*1000;
    spruce(d,x,489,38+r()*(28+Math.abs(x-500)*.15),deep,i%3?"":"#5d83b8");
  }
  for(let i=0;i<96;i++){
    const x=r()*1000,y=285+r()*182;
    const v=.5+r()*1.65;
    d.ellipse(x,y,v,v,moon+"be");
  }
  grain(d,width,height,.056,188);
  c.restore();
}
export function render(canvas,atlas){
  const scale=Math.min(2,Math.max(1,devicePixelRatio||1));
  canvas.width=width*scale;canvas.height=height*scale;
  const c=canvas.getContext("2d");
  c.scale(canvas.width/width,canvas.height/height);
  paint(c,atlas);
}
