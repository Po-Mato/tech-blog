export function visible(world,v,callback){
  const {trees,rocks}=world.forest;
  const {pos,right,high,back}=v.lens;
  const u=v.w/(2*v.focal),t=v.h/(2*v.focal);
  const dot=(dir,x,y,z)=>dir[0]*x+dir[1]*y+dir[2]*z;
  for(const list of [trees,rocks])for(const plant of list){
    const x=plant.x-pos[0],y=plant.h-pos[1],z=-plant.z-pos[2];
    const d=-dot(back,x,y,z);
    if(d<=1||d>143||Math.abs(dot(right,x,y,z))>d*u+1.7||Math.abs(dot(high,x,y,z))>d*t+4.5)continue;
    callback(plant,d,x,y,z);
  }
}

import {random} from "../paint.js";

// These are sets for the game. Anchor objects close to the selected part of
// the flight, then look for an appropriate patch of land or sea. They don't
// identify actual buildings or pretend to reproduce the stations.
const themes=[
  ["mill","lift","town"],["village","rail","town"],["lodge","lift","village"],
  ["beacon","fleet","city"],["mill","ridge","beacon"],["city","rail","harbor"],
  ["beacon","fleet","harbor"],["city","rail","city"],["orchard","shelter","orchard"],
  ["mill","shelter","beacon"],["harbor","fleet","village"],["lodge","lift","town"]
];
const styles={
  windsock:[2.5,7],mast:[1.85,7.4],cabin:[2.1,2.35],tower:[2.6,6.5],hotel:[3.7,4],
  dome:[3.15,4.5],turbine:[2.2,9.5],lighthouse:[2.05,7.3],boat:[2.05,0],float:[1.36,0],
  shed:[1.92,1.68],mark:[1.72,1.72],lamp:[.62,2.3]
};
function offset(shot,site,side,forward){
  const a=shot.lens[0],sn=Math.sin(a),cs=Math.cos(a);
  return [side*cs-forward*sn,site.length*shot.t+forward*cs+side*sn];
}
function slopeAt(site,x,z,r){
  const a=site.height(x+r,z),b=site.height(x-r,z),c=site.height(x,z+r),d=site.height(x,z-r);
  return Math.max(a,b,c,d)-Math.min(a,b,c,d);
}
export function buildSet(world){
  const {site:s,plan,shots}=world;
  const rand=random(plan.seed+2641);
  const places=[];
  const custom=plan.biome==="custom";
  const horizon=[-s.pad+4,s.length+s.pad-4];
  function clear(x,z,r){
    if(world.passage&&!world.passage.away(x,z,r))return false;
    return !places.some(p=>Math.abs(p.x-x)<p.r+r&&(p.x-x)**2+(p.z-z)**2<(p.r+r)**2);
  }
  function place(kind,x,z,size,yaw,options={}){
    const r=styles[kind][0]*size,shadow=styles[kind][1]*size;
    const h=s.height(x,z);
    const item={kind,x,z,h,r,yaw,size,shadow,id:places.length,paint:Math.floor(rand()*6),phase:rand()*6.28,...options};
    places.push(item);
    return item;
  }
  function search(shot,kind,sx,sz,size,reach,water=false,spin=.23,options={}){
    const radius=styles[kind][0]*size;
    const y=s.height(sx,sz);
    let result,best=1e8;
    for(let i=0;i<44;i++){
      const angle=i*2.394,dist=reach*Math.sqrt(i/44);
      const x=sx+Math.sin(angle)*dist,z=sz+Math.cos(angle)*dist;
      if(z<horizon[0]||z>horizon[1]||Math.abs(x)>s.width*.5-5)continue;
      const value=s.sample(x,z);
      if(water?value> -1:value<.45)continue;
      if(Math.abs(x)<(styles[kind][1]*size>=5?7.95:2.7))continue;
      const gap=water?0:slopeAt(s,x,z,radius*.61);
      if(gap>size*1.35)continue;
      const cost=dist+gap*2.8+Math.abs(s.height(x,z)-y)*.44;
      if(cost>best||!clear(x,z,radius))continue;
      result=[x,z];best=cost;
      if(dist<.01&&gap<.13)break;
    }
    if(result)return place(kind,...result,size,spin,{index:shot.index,...options});
    return null;
  }
  function put(shot,kind,side,front,size,reach=6,water=false,angle=.28,opts={}){
    return search(shot,kind,...offset(shot,s,side,front),size,reach,water,angle,opts);
  }
  function cottages(shot,kind){
    const metro=kind==="city",village=kind==="village",dense=metro||kind==="town";
    const side=plan.side*((shot.index===2)?-1:1);
    const groups=dense?8:village?6:4;
    for(let k=0;k<groups;k++){
      const away=k<2?13+rand()*9:25+rand()*42;
      const sign=side*(k%2?1:-1);
      const across=(k<2?12+rand()*5:(rand()-.42)*50)*sign;
      const radius=metro?2:1,count=dense?11:7;
      const spin=rand()*.9-.42;
      for(let j=0;j<count;j++){
        const delta=(j%4-1.5)*(4+radius),u=across+delta;
        const forward=away+Math.floor(j/4)*5+spin*delta;
        const type=metro&&j%3!==0?"tower":kind==="orchard"&&j%3!==0?"shed":j===0&&dense?"hotel":"cabin";
        const size=metro?.62+rand()*.53:.7+rand()*.38;
        put(shot,type,u,forward,size,4,false,spin,{town:k});
      }
    }
  }
  function sea(shot){
    for(let i=0;i<9;i++){
      const side=(i%2?1:-1)*(7+rand()*25),d=i<3?5+rand()*19:17+rand()*56;
      const size=i?.82+rand()*.65:1.48;
      put(shot,i%3?"boat":"float",side,d,size,11,true,rand()*5);
    }
  }
  function mills(shot){
    const sign=shot.index===1?-1:plan.side;
    for(let i=0;i<5;i++){
      const x=sign*(17+i*.7),d=13+i*12.5,yaw=shot.lens[0]+.21;
      put(shot,"turbine",x,d,1+rand()*.25,7,false,yaw);
    }
  }
  // The dotted stripe and streamer are props. Only these use the wind
  // direction of their corresponding endpoint.
  for(const shot of [shots[0],shots[2]]){
    const flip=shot.index===2?-1:1;
    const side=plan.side*flip;
    const pose=shot.lens[0];
    const station=put(shot,"windsock",-side*9,6,1.03,6.5,false,pose)||
      put(shot,"windsock",side*10,3,1.02,7,false,pose)||
      put(shot,"windsock",-side*10,6,1.12,9,true,pose,{buoy:true});
    if(station&&!station.buoy){
      const x=station.x+Math.sign(station.x)*4;
      search(shot,"dome",x,station.z+3*flip,1.05,5,false,pose);
      search(shot,"cabin",x-3*Math.sign(x),station.z-4*flip,.88,4,false,pose);
    }
  }
  for(const shot of shots){
    const theme=custom?(shot.metres<0?"fleet":shot.index===1?"ridge":shot.metres<70?"town":"mill"):themes[plan.index][shot.index];
    shot.theme=theme;
    if(theme==="mill"||theme==="ridge")mills(shot);
    if(["harbor","beacon","fleet"].includes(theme)){
      const pos=put(shot,"lighthouse",11,13,1.2,15)||put(shot,"lighthouse",-12,16,1.16,15);
      if(!pos&&theme==="fleet")put(shot,"float",-9,7,1.6,6,true);
      sea(shot);
    }
    if(theme==="shelter"||theme==="lift"||theme==="lodge"){
      put(shot,"hotel",10,13,1.08,9,false,shot.lens[0]+.25);
      put(shot,"mast",-14,21,1.47,12,false,-.41);
      if(theme==="shelter")put(shot,"dome",13,8,1.0,6);
    }
    if(theme!=="fleet"&&theme!=="shelter"&&theme!=="ridge")cottages(shot,theme);
  }
  return places;
}

// Scenic paths connect nearby buildings on the same piece of dry land.
export function tracks(world){
  const out=[],s=world.illustration;
  const plots=world.places.filter(p=>p.h>0&&p.kind!=="turbine"&&p.kind!=="mast");
  const indoors=world.plan.biome==="cities";
  for(const p of plots){
    const near=plots.filter(other=>p.index===other.index&&other.id<p.id)
      .map(o=>({o,d:Math.hypot(o.x-p.x,o.z-p.z)})).sort((a,b)=>a.d-b.d);
    for(const {o,d} of near.slice(0,3)){
      if(d>17||Math.abs(o.h-p.h)>.44*d)continue;
      let valid=true;
      const points=[[p.x,p.z]];
      const bend=Math.cos(p.phase)*d*.12;
      for(let k=1;k<=4;k++){
        const t=k/5,a=bend*Math.sin(t*Math.PI);
        const x=(1-t)*p.x+t*o.x+(p.z-o.z)*a/d;
        const z=(1-t)*p.z+t*o.z+(o.x-p.x)*a/d;
        if(s.sample(x,z)<1||Math.abs(s.height(x,z)-(1-t)*p.h-t*o.h)>1.63){
          valid=false;break;
        }
        points.push([x,z]);
      }
      if(!valid)continue;
      points.push([o.x,o.z]);
      out.push({points,width:indoors?1.07:.74});
      break;
    }
  }
  return out;
}
