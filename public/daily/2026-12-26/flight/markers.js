import * as T from "./engine.js";
import {Batch,glow,solid,release} from "./geometry.js";
import {TAU} from "../paint.js";
import {position} from "./course.js";

function gate(heat){
  const g=new Batch(),light=new Batch();
  const bright=heat?"#fff276":"#6ffff9",base=heat?"#ff6d0c":"#00bde8",frame=heat?"#743017":"#0b366d";
  const r=new T.Group();
  g.tube(frame,[0,0,0],1.055,.106,undefined,TAU,44);
  light.tube(base,[0,0,.034],1.01,.093,undefined,TAU,48);
  light.tube(bright,[0,0,.11],1.021,.039,undefined,TAU,44);
  light.tube(frame,[0,0,.05],.91,.021,undefined,TAU,44);
  for(let j=0;j<4;j++){
    const a=j*TAU/4+.7854;
    const points=(angle,size,z)=>[Math.cos(angle)*size,Math.sin(angle)*size,z];
    g.box(frame,points(a,1.09,0),[.24,.27,.18],[0,0,a]);
    light.box("#fffef3",points(a,1.096,.12),[.151,.091,.066],[0,0,a]);
    light.tube("#f9ffff",[0,0,.064],1.071,.076,[0,0,a+.126],.347,7);
  }
  const rim=g.mesh(solid()),glare=light.mesh(glow());
  r.add(rim,glare);
  return {r,glare,rim};
}
function storm(){
  const core=new Batch(),glimmer=new Batch();
  const group=new T.Group();
  core.rock("#3a236b",[0,0,0],[.932,.909,.947],undefined,0);
  for(let j=0;j<9;j++){
    const a=j*TAU/9;
    core.cone(j%2?"#fb5775":"#cb2b59",[.89*Math.sin(a),.89*Math.cos(a),0],.205,.61,5,[0,0,-a]);
  }
  glimmer.tube("#ff4d52",[0,0,.079],1.09,.047,undefined,TAU,24);
  glimmer.tube("#ff827f",[0,0,.033],.92,.046,[0,0,.52],2.6,15);
  glimmer.tube("#ff7966",[0,0,.034],.92,.046,[0,0,3.67],2.6,15);
  const disk=core.mesh(solid()),ring=glimmer.mesh(glow());
  group.add(disk,ring);
  return {r:group,disk,ring};
}
function pool(source,count,root){
  const group=new T.Group();root.add(group);
  return Array.from({length:count},(_,index)=>{
    const item=index?source.r.clone():source.r;group.add(item);return item;
  });
}
export function obstacles(scene){
  const root=new T.Group();scene.add(root);
  const plain=pool(gate(false),5,root),heat=pool(gate(true),3,root),bad=pool(storm(),8,root);
  function update(r,v,t){
    root.visible=!!r;if(!r)return;
    const {rings,hazards}=r.course;
    for(const group of [plain,heat,bad])for(const item of group)item.visible=false;
    let blue=0,warm=0,storms=0;
    for(let i=r.next;i<rings.length;i++){
      const g=rings[i],z=g.at-r.distance;
      if(z>127)break;
      const model=g.heat?heat[warm++]:plain[blue++];
      if(!model)continue;
      model.visible=true;
      const [x,y]=position(g,r.time);
      model.position.set(x*v.ux,y*v.uy,-z);
      model.scale.set(v.ux*g.rx,v.uy*g.ry,2.8);
      for(const m of model.children)m.rotation.z=g.phase+t*(g.heat?.72:.421);
    }
    for(let i=r.threat;i<hazards.length;i++){
      const g=hazards[i],z=g.at-r.distance;
      if(z>110||storms===bad.length)break;
      const model=bad[storms++],[x,y]=position(g,r.time);
      model.visible=true;
      model.position.set(x*v.ux,y*v.uy,-z);
      model.scale.set(v.ux*g.rx,v.uy*g.ry,1.27);
      model.children[0].rotation.z=t*1.234+g.phase;
      model.children[1].rotation.z=-t*1.34-g.phase;
    }
  }
  return {update,dispose:()=>release(root)};
}
