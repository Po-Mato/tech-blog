import {water} from "./water.js";
import * as T from "./engine.js";
import {Batch,solid,glow,release} from "./geometry.js";
import {mix,random,TAU,limit} from "../paint.js";
import {cities,arctic} from "./sky.js";

const STEP=120;
const WHITE="#f5f9ff";
const carbon="#192e4d";
const red="#ec4733";
const lamp="#ffda80";
const SEA=-13.4;
const sine=Math.sin;
function groundY(p,x,t){
  const q=Math.abs(x);
  if(p.ocean){
    const distance=q-(p.zone==="cliffs"?22:39);
    const shape=distance*.53+12*sine(x/9+t/41)+8*sine(t/18-.1*x)+6*sine(t/10+x/8);
    return SEA-21+limit(shape,-8,p.zone==="cliffs"?45:34)*limit((q-15)/21);
  }
  const forest=arctic.has(p.zone),city=cities.has(p.zone);
  const side=q/53;
  const bend=sine(t*.018)*5+sine(t*.06)*1.6;
  const crest=Math.abs(x-bend);
  const ridge=sine(t/41+x/8)*2+sine(x/4+t/12)+Math.cos(x/21-t/28)*5+
    Math.sin(x/13+t/81)*4.8;
  const wall=limit((q-12)/37)*(forest?19:city?3.6:7.3);
  const bank=limit((crest-2)/10);
  if(city){
    const cityEdge=limit((crest-4)/5);
    return SEA-1.83+cityEdge*2.93+limit((q-25)/39)*(3.2+ridge*.43);
  }
  const land=SEA+(forest?-2.94:-2.3)+bank*(forest?3.02:3.38)+wall+
    limit((q-9)/32)*(forest?10.8:6)*sine(x/12)*sine(t/57)+
    limit(side*.81)*(forest?1.7:.73)*ridge+limit((q-54)/70)*7;
  return q>13?Math.max(land,SEA+.33):land;
}
function surface(g,p,start,r){
  const xs=[-166,-118,-88,-69,-56,-46,-38,-31,-26,-22,-18,-14,-10,-6,-3,0,3,6,10,14,18,22,26,31,38,46,56,69,88,118,166];
  let row;
  for(let i=0;i<=16;i++){
    const front=row;
    row=xs.map(x=>{
      const t=start+STEP*i/16+(i>0&&i<16?(r()-.5)*4.1:0);
      const at=x+(i>0&&i<16?(r()-.5)*1.87:0);
      const y=groundY(p,at,t);
      return [at,y,-t];
    });
    if(i===0)continue;
    for(let j=0;j<xs.length-1;j++){
      const a=front[j],b=front[j+1],c=row[j],e=row[j+1];
      const height=(a[1]+b[1]+c[1]+e[1])*.25;
      if(height<SEA-4)continue;
      const steep=limit((Math.abs(a[1]-b[1])+Math.abs(c[1]-b[1]))/11);
      const t=limit(.16+.58*steep+.17*r());
      const ice=p.coastal?mix("#74af8a",p.snow,.28):p.snow;
      const tint=mix(ice,p.soil,t*(height>11?.49:.83));
      const shadow=mix(tint,p.mid,.06+r()*.14);
      if(r()<.5){g.triangle(tint,a,b,e);g.triangle(shadow,a,e,c)}
      else{g.triangle(shadow,a,b,c);g.triangle(tint,b,e,c)}
    }
  }
}
function tree(g,p,r,h){
  const trunk=mix(p.pine,"#714d40",.47),top=mix(p.wood,p.near,r()*.4);
  g.cyl(trunk,[0,h*.17,0],h*.026,h*.053,h*.35,undefined,5);
  const count=h>4?3:2;
  const facing=r()*1.3;
  for(let j=0;j<count;j++){
    const t=j/(count-1),w=(.238-.096*t)*h,y=h*(.425+.369*t),l=(.6-.14*t)*h;
    const rot=[0,facing+t*.75,0];
    g.cone(top,[0,y,0],w,l,5,rot);
    if(!p.coastal&&r()>.06)g.cone(j===count-1?p.snow:p.shade,[0,y+.092*h,0],w*(.84-r()*.16),l*.78,5,rot);
  }
}
function cabin(g,lit,p,r,paint){
  const wall=paint||mix("#c6683d",p.near,.43+r()*.45),beam=mix(p.near,carbon,.27);
  g.box(wall,[0,1.17,0],[4.8,2.75,3.9]);
  g.box(beam,[0,.27,0],[4.89,.73,3.98]);
  for(const s of [1,-1]){
    g.box(p.snow,[0,3.14,1.09*s],[5.64,.26,2.83],[s*.534,0,0]);
    g.box(beam,[0,2.94,1.09*s],[5.49,.21,2.83],[s*.534,0,0]);
    g.triangle(wall,[2.39*s,2.35,1.95],[2.39*s,2.35,-1.95],[2.39*s,3.66,0],s<0);
    for(let i=0;i<3;i++){
      g.box(beam,[-1.42+i*1.42,1.54,1.948*s],[1.1,1.35,.11]);
      lit.box(lamp,[-1.42+i*1.42,1.54,2.018*s],[.82,.9,.06]);
    }
    g.box(beam,[2.437*s,1.197,-.44],[.12,2.32,1.102]);
    lit.box("#ffd89c",[2.501*s,1.697,.54],[.08,.91,.71]);
  }
  g.box(beam,[1.35,3.44,.69],[.56,2.1,.63]);g.box(p.snow,[1.35,4.55,.69],[.72,.2,.76]);
}
function metropolis(g,lit,p,r,h,side){
  const paint=mix(p.mid,p.pine,.1+r()*.68);
  const shadow=mix(paint,carbon,.24);
  const light=mix(paint,p.snow,.09+r()*.43);
  const a=3.7+r()*5,b=3.5+r()*5;
  g.box(paint,[0,h/2,0],[a,h,b]);
  g.box(p.snow,[0,h,0],[a+.15,.3,b+.15]);
  if(r()>.2)g.box(light,[a*.17,h+.51,0],[a*.31,1.2,b*.43]);
  if(r()>.58){
    g.box(shadow,[-a*.32,h+1.5,.48],[.11,3,.11]);
    lit.ball(red,[-a*.32,h+2.95,.48],.125,undefined,6);
  }
  for(const x of [-a*.38,a*.38])g.box(light,[x,h*.48,b*.51],[a*.11,h*.92,.2]);
  const yStep=h>22?2.21:1.83;
  for(let y=1.63;y<h-.36;y+=yStep){
    const z=b*.501;
    const x=side*a*.5;
    const line=mix(light,shadow,r()*.69);
    g.quad(line,[-a*.31,y,z],[a*.31,y,z],[a*.31,y+.69,z],[-a*.31,y+.69,z]);
    g.quad(line,[x,y,-z*.94],[x,y,z*.94],[x,y+.81,z*.94],[x,y+.81,-z*.94],side>0);
    if(r()>.4+p.light*.42){
      const i=Math.floor(3*r());
      lit.quad(r()>.3?lamp:"#b6f4ff",[-a*.31+i*a*.22,y,z+.055],[-a*.15+i*a*.22,y,z+.055],
        [-a*.15+i*a*.22,y+.69,z+.055],[-a*.31+i*a*.22,y+.69,z+.055]);
    }
    if(r()>.47+p.light*.38){
      const i=Math.floor(4*r());
      lit.quad(lamp,[x+side*.025,y,-z*.93+i*b*.24],[x+side*.025,y,-z*.62+i*b*.24],
        [x+side*.025,y+.79,-z*.62+i*b*.24],[x+side*.025,y+.79,-z*.93+i*b*.24],side>0);
    }
  }
}
function tower(g,lit,p){
  const white=mix(p.snow,WHITE,.7),ink=p.pine,metal=mix(ink,white,.4);
  g.cyl(white,[0,13,0],.69,1.48,26,undefined,12);
  g.cyl(metal,[0,1,0],4,4,3,undefined,12);
  for(const [y,r,h,shade] of [[22,3,1.2,metal],[23.18,4.11,1,white],[24.65,3.2,2.1,ink],[26,4.1,.47,white],
    [27,2.24,1.65,white],[28,1.74,.5,red],[28.7,2.32,.57,ink]]){
    g.cyl(shade,[0,y,0],r,r*.935,h,undefined,19);
  }
  for(const y of [24.1,24.9])lit.cyl(lamp,[0,y,0],3.31,3.2,.37,undefined,19);
  for(let j=0;j<8;j++)g.cyl(j%2?red:white,[0,29.98+j*1.56,0],.352-j*.03,.401-j*.03,1.61);
  lit.ball("#ff3320",[0,41.91,0],.35);
}
function lighthouse(g,lit,p){
  const a=mix(p.snow,WHITE,.64);
  for(let j=0;j<5;j++)g.cyl(j%2?a:red,[0,1.03+j*2.06,0],2-j*.18,2.22-j*.18,2.11);
  g.cyl(p.pine,[0,10,0],2.15,1.75,.5);
  lit.cyl(lamp,[0,11.42,0],1.12,1.14,2.21,undefined,10);
  for(let j=0;j<6;j++)g.box(p.near,[Math.cos(TAU*j/6)*1.14,11.43,Math.sin(TAU*j/6)*1.14],[.131,2.3,.131]);
  g.cone(red,[0,13,0],1.94,1.7,10);g.cyl(p.pine,[0,14,0],.11,.11,2.1);
  lit.ball(red,[0,15.1,0],.22);
}
function bridge(g,lit,p){
  const steel=mix(p.snow,"#619ecc",.32),deck=mix(p.mid,p.pine,.33);
  g.box(deck,[0,4,0],[212,.84,4.52]);
  for(const x of [-78,78,-31,31]){
    for(const side of [-1,1]){
      g.box(steel,[x,2,side*1.5],[1.44,4,1.56]);
      if(Math.abs(x)>36)continue;
      g.box(steel,[x,13.4,side*2.2],[.89,22,1.17]);
      lit.ball(red,[x,24.8,side*2.2],.261);
    }
    if(Math.abs(x)<36)for(let i=0;i<4;i++)g.box(steel,[x,23.2-i*4.4,0],[.73,.54,4.32]);
  }
  const heights=x=>5.9+(Math.min(Math.max(0,31-Math.abs(Math.abs(x)-31)),31)/31)**2*18;
  for(const side of [-1,1]){
    const z=2.28*side;
    for(let x=-62;x<62;x+=2){
      const y=heights(x);
      g.rod(steel,[x,y,z],[x+2,heights(x+2),z],.113,5);
      g.box(steel,[x,2.16+y/2,z],[.067,y-4,.067]);
      if(x%4===0)lit.box(lamp,[x,4.66,z],[.46,.17,.13]);
    }
    g.box(steel,[0,4.61,z],[211,.16,.13]);
    lit.box("#ffbd6a",[0,3.89,z],[212,.205,.12]);
  }
}
function boat(g,lit,p){
  g.rounded(p.pine,[0,.25,0],[1.34,1.07,5.6],.36);
  g.rounded(red,[0,.67,0],[1.47,.334,5.64],.147);
  g.box(WHITE,[0,1.11,-.35],[1.3,1.16,1.84]);
  lit.box("#ffeab4",[0,1.37,.62],[1.02,.44,.12]);
  g.box(p.near,[0,1.83,-.35],[1.49,.22,1.94]);
  g.box(red,[.36,2.05,-.6],[.09,1.51,.16]);
  g.box("#ffffff",[0,.071,4.4],[.42,.051,3.71]);
  for(const s of [1,-1])g.triangle("#c8f9ff",[s*.54,.12,.87],[s*2.35,.02,8],[s*2.76,.02,8],s>0);
}
function stacks(g,lit,p,r,c,index){
  const start=index*STEP;
  const side=index%2?-1:1;
  const towerSide=index<1?1:side;
  const water=p.ocean;
  if(c.zone==="seoul"&&(index===0||index===Math.floor(c.length/STEP)-1)){
    const x=33*towerSide,t=start+59;
    g.frame([x,SEA+1,-t]);g.rock(p.mid,[0,1.6,0],[15,7,15],undefined,1);
    g.rock(p.shade,[0,4.3,0],[12,5.1,11],[0,1,0],1);
    const origin=[x,SEA+8.3,-t];
    tower(g.frame(origin,0,.857),lit.frame(origin,0,.857),p);
  }
  if(water){
    if(c.zone==="bridge"||c.zone==="harbor"&&index%2===1){
      const origin=[0,SEA,-start-47],tilt=side*.149;
      bridge(g.frame(origin,tilt),lit.frame(origin,tilt),p);
    }
    if(index%2===0||c.zone==="cliffs"){
      const x=24*side,t=start+64;
      g.frame([x,SEA-.1,-t]);
      for(let i=0;i<12;i++){
        const z=(r()-.5)*14,dx=side*(r()-.4)*17;
        g.rock(mix(p.near,carbon,.41+r()*.36),[dx,0,z],[3+r()*5,2+r()*4,3+r()*5],[0,r()*TAU,0]);
      }
      g.rock(p.near,[0,0,0],[7,6,8],undefined,1);
      g.rock(p.coastal?p.wood:p.shade,[0,5.4,0],[5.2,.86,6.6],[0,.5,0]);
      const at=[x,SEA+6,-t];
      lighthouse(g.frame(at,0,1.095),lit.frame(at,0,1.095),p);
    }
    for(let j=0;j<3;j++){
      const t=start+13+r()*97;
      const at=[(j%2?-1:1)*(2+r()*13),SEA+.087,-t],angle=r()*1.6-.8,s=.62+r()*.46;
      boat(g.frame(at,angle,s),lit.frame(at,angle,s),p);
    }
    for(let j=0;j<17;j++){
      const sign=j%2?-1:1,t=start+2+116*r();
      const x=sign*(30+49*r()),h=c.zone==="cliffs"?7+r()*22:2+r()*10;
      const wide=4+r()*12;
      g.frame([x,SEA-.4,-t],r()*4);
      g.rock(p.near,[0,0,0],[wide,h,wide*.93],[0,1,.11]);
      g.rock(p.coastal?p.wood:p.shade,[0,h*.634,0],[wide*.72,h*.412,wide*.57],[0,1,.113]);
    }
  }
  if(cities.has(c.zone)){
    for(let i=0;i<46;i++){
      const sign=i%2?-1:1;
      const j=Math.floor(i/2),offset=j<12?0:13;
      const t=start+(j%12)*10+3+r()*2;
      const x=sign*(water?42+offset+r()*7:18+offset+r()*5);
      if(c.zone==="seoul"&&sign===towerSide&&Math.abs(t-start-59)<20)continue;
      const base=Math.max(SEA-.3,groundY(p,x,t)-2);
      const at=[x,base,-t];
      const h=4+r()**1.7*20+(offset&&r()>.71?9:0);
      metropolis(g.frame(at),lit.frame(at),p,r,h,-sign);
    }
  }
  if(!water){
    for(let i=0;i<(cities.has(c.zone)?0:13);i++){
      const t=start+3+r()*112,x=(i%2===0?-1:1)*(11+r()*11);
      const at=[x,groundY(p,x,t)-.076,-t],angle=r()*.77-.39,size=.55+r()*.5;
      if(at[1]<SEA-.3||at[1]>-5.42)continue;
      cabin(g.frame(at,angle,size),lit.frame(at,angle,size),p,r);
    }
    if(cities.has(c.zone))avenue(g,lit,p,r,start,index);
    const total=cities.has(c.zone)?44:165;
    for(let i=0;i<total;i++){
      const sign=i%2?-1:1;
      const x=sign*(total===44?10+r()*.91:8+r()**1.45*42);
      const t=start+r()*STEP;
      const y=groundY(p,x,t)-.66;
      if(y<SEA-.92)continue;
      const h=1.45+r()**1.8*(x*sign<17?2.3:5.3);
      tree(g.frame([x,y,-t],r()),p,r,h);
    }
  }
}
function windmills(g,lamps,p,c,index){
  const blades=[];
  if(c.zone!=="turbines"&&c.zone!=="jeju"&&c.zone!=="ridge")return blades;
  const total=c.zone==="turbines"?4:2;
  for(let j=0;j<total;j++){
    const sign=(j+index)%2===0?1:-1;
    const t=index*STEP+25+j*26;
    const x=(31+6*Math.sin(t*.042))*sign;
    const at=Math.max(groundY(p,x,t),SEA-.37);
    const y=at+(c.zone==="turbines"?18:13)+Math.abs(x)*.19;
    g.frame();lamps.frame();
    g.cyl("#e3ebf0",[x,(y+at)*.5,-t],.42,.94,y-at,undefined,9);
    g.cyl(red,[x,at+3,-t],.92,1.02,2.4,undefined,9);
    g.rounded(WHITE,[x,y,-t],[1.72,1.63,3.6],.45);
    lamps.ball("#fb6355",[x,y+1,-t-.5],.19);
    const b=new Batch();
    for(let k=0;k<3;k++){
      const a=k*TAU/3;
      const point=s=>[Math.sin(a)*s,Math.cos(a)*s,0];
      b.rod(WHITE,point(0),point(3.4),.263,7,.67);
      b.rod(WHITE,point(3.4),point(10.28),.67,7,.142);
      b.rod(red,point(10.25),point(11.45),.148,6,.07);
    }
    b.ball(WHITE,[0,0,.08],.881);b.ball(p.near,[0,0,.82],.34);
    const rotor=b.mesh(solid());
    rotor.position.set(x,y,-t+2.42);rotor.rotation.y=-sign*.211;
    blades.push(rotor);
  }
  return blades;
}
function clouds(layer,p,r,index){
  for(let i=0;i<9;i++){
    const x=(i%2?1:-1)*(37+r()*77),y=19+r()**2*13,z=-index*STEP-r()*STEP,w=3+r()*7;
    for(let j=-2;j<=2;j++){
      const cloud=mix(p.horizon,p.snow,.26+r()*.17);
      layer.rock(cloud,[x+j*w*.81,y+.62*(2-Math.abs(j)),z+r()*2],[w*1.18,w*.18+r()*1.5,w*.61],[0,r(),r()*.15]);
    }
  }
}
function chunk(course,p,index){
  const r=random(course.seed+index*27283),g=new Batch(),lights=new Batch();
  const start=index*STEP;
  surface(g,p,start,r);
  clouds(g,p,r,index);
  stacks(g,lights,p,r,course,index);
  const rotors=windmills(g,lights,p,course,index);
  const group=new T.Group(),mat=solid();mat.side=T.DoubleSide;
  group.add(g.mesh(mat),...rotors);
  if(lights.pos.length)group.add(lights.mesh(glow({side:T.DoubleSide})));
  return {group,rotors};
}
export function scenery(scene,course,p){
  const root=new T.Group(),pieces=new Map();
  const sea=water(scene,p);
  scene.add(root);
  function ensure(i){
    if(!pieces.has(i)){
      const part=chunk(course,p,i);
      pieces.set(i,part);root.add(part.group);
    }
  }
  let first=-1,last=-1;
  function update(distance,t,speed=course.weather?.speed||0,peer=null){
    sea.update(distance,t);
    root.position.z=distance;
    const lo=Math.max(0,Math.floor((distance-29)/STEP)),hi=Math.floor((distance+216)/STEP);
    if(first!==lo||last!==hi){
      first=lo;last=hi;
      for(let i=lo;i<=hi;i++)ensure(i);
      for(const [i,{group}] of pieces){
        group.visible=i>=lo&&i<=hi;
        const nearPeer=peer!=null&&i>=Math.floor((peer-29)/STEP)-1&&i<=Math.floor((peer+216)/STEP)+1;
        if(!group.visible&&!nearPeer&&(i<lo-1||i>hi+1)){release(group);pieces.delete(i)}
      }
    }
    for(const [i,item] of pieces){
      let k=i*7;
      if(item.group.visible)for(const rotor of item.rotors){
        rotor.rotation.z=k*1.185+t*(.18+Math.sqrt(speed*.1)*.42);
        k++;
      }
    }
  }
  return {update,root,dispose:()=>{release(root);pieces.clear();sea.dispose()}};
}

// Snowy embankments and avenues below the city course. No signs or real street map.
function avenue(g,lit,p,r,start,index){
  const asphalt=mix(p.near,p.shadow,.23);
  g.frame();lit.frame();
  const y=SEA+1.28;
  for(const sign of [-1,1]){
    const x=sign*13.56;
    g.box(asphalt,[x,y-.24,-start-STEP/2],[4.47,.47,STEP]);
    g.box(p.shade,[x-2.31*sign,SEA+.62,-start-STEP/2],[.236,1.5,STEP]);
    g.box(p.snow,[x+2.26*sign,y,-start-STEP/2],[.31,.26,STEP]);
    for(let j=0;j<28;j++){
      const z=-start-j*(STEP/28)-1.22;
      g.box(p.shade,[x,y+.022,z],[.064,.022,1.81]);
      if(j%3===1){
        const q=x-sign*2.04;
        g.box(p.near,[q,y+1,z],[.097,2.15,.097]);g.box(p.near,[q+sign*.48,y+2.03,z],[1.06,.135,.113]);
        lit.box(lamp,[q+sign*.873,y+1.95,z],[.52,.13,.136]);
      }
      if(r()>.32)continue;
      const lane=r()>.5?1:-1,paint=[p.mid,WHITE,"#ef7237","#2c7498"][Math.floor(r()*4)];
      g.box(paint,[x+lane,y+.227,z],[.814,.407,1.75]);
      g.box(p.near,[x+lane,y+.49,z],[.75,.32,1.138]);
      g.box(paint,[x+lane,y+.692,z],[.76,.096,.82]);
      lit.box(lane>0?red:lamp,[x+lane,y+.273,z+.88],[.72,.093,.071]);
    }
  }
  for(const t of [start+34+(index%2)*14,start+95]){
    const y1=y-.18;
    g.box(asphalt,[0,y1,-t],[28,.332,3.8]);
    for(const x of [-8,-3.4,3.4,8])g.box(p.mid,[x,SEA+.5,-t],[.63,1.25,3.64]);
    for(const offset of [-1.88,1.88]){
      g.box(p.near,[0,y1+.21,-t+offset],[22.8,.21,.19]);
      lit.box(lamp,[0,y1+.397,-t+offset],[22.8,.097,.16]);
    }
  }
}
