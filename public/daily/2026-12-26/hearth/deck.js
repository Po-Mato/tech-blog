import * as T from "../flight/engine.js";
import {random,TAU} from "../paint.js";
import {assembly,turn,white,ice,dark,trim,lamp,snow,gold} from "../base/block.js";
import {train} from "../base/rail.js";
import {corner,position,circuit} from "../base/track.js";

export const copper="#d36c32",brass="#edaa5c",ink="#24345b",cobalt="#265981";
const size=.868;
const edge=(offset,t)=>{
  const a=14.62*size+offset,b=9.78*size+offset,r=3.5*size+offset;
  const length=4*(a+b-2*r)+TAU*r;
  return corner(a,b,r,t*length);
};
function ring(offset,y){
  return Array.from({length:132},(_,i)=>{
    const {x,z}=edge(offset,i/132);
    return [x,y,z];
  });
}
function band(g,c,top,bottom){
  for(let i=0;i<top.length;i++){
    const j=(i+1)%top.length;
    g.quad(c,top[i],top[j],bottom[j],bottom[i]);
  }
}
function cake(g,light){
  let prev;
  const layers=[
    [.92,.04,snow],[1.16,.01,snow],[1.31,-.13,"#e5f5ff"],
    [1.33,-.27,"#80bfe2"],[1.31,-.35,"#293556"],[1.24,-.49,brass],
    [1.15,-.54,"#784036"],[1.06,-.62,"#164c70"],[1.06,-1.23,"#0d445f"],
    [1.11,-1.26,"#ffe0a4"],[1.16,-1.43,copper],[1.09,-1.54,"#9d4235"],
    [.89,-1.66,ink],[.84,-1.79,"#4785ab"],[.74,-1.86,dark],
    [.52,-1.93,"#89e4ff",true],[.47,-2.04,"#09315f"],[.21,-2.18,"#235784"],
    [-.66,-2.36,dark]
  ];
  for(const [offset,y,c,lit] of layers){
    const loop=ring(offset,y);
    if(!prev){
      for(let i=0;i<loop.length;i++)g.triangle(c,[0,y,0],loop[(i+1)%loop.length],loop[i]);
    }else band(lit?light:g,c,prev,loop);
    prev=loop;
  }
  for(let i=0;i<prev.length;i++)g.triangle(dark,[0,-2.36,0],prev[i],prev[(i+1)%prev.length]);
  const r=random(229);
  for(let i=0;i<78;i++){
    const {x,z,yaw,n:[dx,dz]}=edge(1.085,i/78);
    g.box(brass,[x,-.926,z],[.094,.51,.119],[0,yaw,0]);
    if(i%2===0){
      const {x,z,n:[u,v]}=edge(1.16,i/78);
      light.rod("#ffdec4",[x,-.92,z],[x+.058*u,-.92,z+.058*v],.087,7);
    }
    const h=r()*.62+.11;
    g.rock(["#b6e4ff","#9adced","#eaffff"][i%3],[x-.117*dx,-.293,z-.113*dz],[.254,.15*h,.411],[0,yaw,0]);
    const at=edge(-.1,i/78+.006);
    g.rock("#97d9ed",[at.x,-2.15,at.z],[.22+.5*r(),.062+h*.901,.29+.4*r()],[0,yaw,0]);
  }
}
function railway(kit){
  const {b,lit,frame}=kit;
  for(const [d,c,y] of [[.592,ice,.043],[.508,"#71819b",.051],[.375,"#344666",.054]]){
    band(b,c,ring(-d,y),ring(d,y));
  }
  for(const sign of [-1,1]){
    band(b,"#c6dceb",ring(.205*sign-.048,.159),ring(.205*sign+.048,.159));
    band(b,trim,ring(.205*sign+.027,.164),ring(.205*sign+.027,.083));
  }
  for(let i=0;i<160;i++){
    const {x,z,yaw}=position(i*circuit/160);
    b.box("#88654f",[x*size,.094,z*size],[.83,.076,.121],[0,yaw,0]);
  }
  for(let i=0;i<36;i++){
    const {x,z,yaw}=edge(.815,i/36);
    frame([x,0,z],yaw);
    b.cyl(ink,[0,.191,0],.119,.156,.26,null,6);
    lit.cyl(i%4?lamp:"#ff6062",[0,.397,0],.084,.1,.154,null,6);
    b.cyl(brass,[0,.513,0],.059,.13,.092,null,6);
  }
  frame();
  b.rounded(cobalt,[6.99,.16,7.32],[6.048,.45,.927],.119);
  b.rounded(white,[6.99,.423,7.32],[6.115,.1,.986],.04);
  for(let i=0;i<11;i++)b.box(gold,[4.244+i*.548,.503,7.655],[.412,.06,.112]);
}
function firs(kit){
  const {b,lit,frame}=kit;
  const r=random(812);
  const sites=[
    [.93,7.168,.93],[-10.73,-4.3,2.15],[-10.2,-5.64,3.47],[-9,-6.737,2.81],
    [-8.58,-4.12,3.69],[-7.48,-5.1,2.14],[-7.47,-6.6,3.83],[-6.39,-4.44,1.95],
    [-4.27,-6.61,2.55],[-3.83,-3.05,1.82],[-4.51,-1.91,1.77],
    [4.73,-6.16,3.24],[3.94,-5.41,1.94],[7.031,-6.46,2.51],[8.68,-6.12,3.94],
    [9.93,-5.2,2.72],[10.51,-3.54,3.37],[11.089,-2.36,2.04],[7.78,-3.88,2.49],
    [4.04,-2.85,2.33],[4.54,-1.9,1.31],[-11.401,.188,2.47],[-11.251,1.74,2.667],
    [-10.732,4.388,2.51],[-10.18,5.42,1.51],[-9.297,5.337,2.012],
    [-4.051,6.647,1.54],[-3.24,6.74,1.26],[11.259,2.89,2.16],[10.829,4.302,1.57],
    [3.509,6.332,1.615],[11.624,1.33,1.42],[2.995,-1.312,1.352],[-2.77,-1.308,1.032]
  ];
  for(const [j,[x,z,h]] of sites.entries()){
    frame([x,.047,z],r()*TAU,h);
    const hue=["#215f6a","#007160","#1f6271"][j%3];
    b.cyl("#673e42",[0,.141,0],.059,.072,.27,null,5);
    b.rock(snow,[0,.036,0],[.351,.132,.346]);
    for(let i=0;i<3;i++){
      const radius=.309-.047*i,at=.355+.205*i,rot=[0,.31*i,0];
      b.cone(hue,[0,at,0],radius,.473,7,rot);
      b.cone(i===2?snow:"#dcf0ff",[0,at+.081,0],.924*radius,.441,7,rot);
      if(j%3!==1)continue;
      for(let k=0;k<4;k++){
        const a=k*turn+i*.67;
        lit.rock([lamp,"#ff6655","#c6fff3"][k%3],[.91*radius*Math.sin(a),at-.149,.91*radius*Math.cos(a)],[.044,.044,.044]);
      }
    }
  }
}
function hill(kit){
  const {b,frame}=kit;
  frame();
  const r=random(489);
  for(let i=-3;i<=3;i++){
    const x=i*2.79,z=-6.22,y=.783+r()*.938,roll=r()*.2;
    b.rock("#8fb4c9",[x,.073,z],[1.924,y,1.109],[0,.101,roll]);
    b.rock(snow,[x,.32,z],[1.948,y*.927,1.19],[0,.101,roll]);
  }
  for(const [x,z] of [[-5.32,-.95],[5.39,-.83],[-11.56,3.492],[-9.665,6.225],[2.261,6.58]]){
    for(let i=0;i<3;i++)b.rock("#edfaff",[x+r()*.67,.111,z+r()*.39],[.216+r()*.344,.157+r()*.336,.246+r()*.321]);
  }
}
export function deck(root,tick){
  const kit=assembly(root);
  cake(kit.b,kit.lit);railway(kit);hill(kit);firs(kit);
  kit.finish();
  const line=new T.Group();
  line.position.y=.07;line.scale.setScalar(size);root.add(line);
  train(line,tick);
}
// Smooth stop by the front platform. The couplers and both wheel trucks
// follow the track centerline, even while the car itself spans a corner.
export function service(t){
  const u=(t+1.07)/21.5;
  return 20.3+(u-Math.sin(u*TAU)/TAU)*circuit;
}
