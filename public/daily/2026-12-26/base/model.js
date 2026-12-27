import * as T from "../flight/engine.js";
import {release} from "../flight/geometry.js";
import {apron,markers} from "./landing.js";
import {tracks} from "./footprints.js";
import {lamps} from "./lamps.js";
import {groundCrew} from "./crew.js";
import {village} from "./village.js";
import {station} from "./station.js";
import {train,platforms} from "./rail.js";
import {post} from "./post.js";
import {hangar,studio} from "./buildings.js";
import {base} from "./foundation.js";
import {beacon,power,windsock} from "./landmarks.js";
import {angles,lensFor} from "./lens.js";
import {aimAt} from "../aerial/view.js";

function build(profile){
  const root=new T.Group(),tick=[];
  base(root);
  beacon(root,profile,tick);
  hangar(root,profile,tick);studio(root,profile);
  power(root,tick);
  windsock(root,tick);
  post(root,profile,tick);
  village(root);groundCrew(root,tick);
  train(root,tick);platforms(root);station(root,tick);
  apron(root,profile,tick);markers(root,profile);
  const evening=[];
  root.traverse(obj=>{if(obj.material?.userData?.dusk)evening.push(obj.material)});
  let last=0;
  function update(t,s){
    const dt=Math.min(.17,Math.max(0,t-last));last=t;
    for(const step of tick)step(t,s,dt);
    const glow=.67+s.warm*.22+s.night*.61;
    for(const m of evening)m.color.setScalar(glow);
  }
  return {root,update,close:()=>release(root)};
}

export function hardware(canvas,context,profile){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,1,.16,460);
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true,powerPreference:"high-performance"});
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.autoUpdate=false;
  const key=new T.DirectionalLight(0xfff0d5,2.38);
  key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:2,far:95});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias=-.00024;key.shadow.normalBias=.052;key.shadow.radius=2.7;
  const rim=new T.DirectionalLight(0xe8ffff,1.10);
  const fill=new T.HemisphereLight(0xcce2ff,0xaebddd,1.82);
  scene.add(key,rim,fill);
  const model=build(profile);scene.add(model.root);
  const highlight=tracks(model.root),light=lamps(model.root,profile);
  let season;
  function render(view,s,t,w,h){
    const v=lensFor(view.params??angles.field,w,h,view.zoom);
    if(season?.hour!==s.hour){
      const {night,warm}=s;
      highlight(s);
      key.position.fromArray(s.dir).multiplyScalar(45);key.color.set(s.key);
      key.intensity=1.795+1.16*warm+.42*night;
      fill.color.set(s.fill);fill.groundColor.set(s.bottom);fill.intensity=1.54+.21*warm-.44*night;
      rim.position.set(-.73,.68,-1.27);
      rim.color.set(s.rim);rim.intensity=.647+.45*warm+.01*night;
      renderer.shadowMap.needsUpdate=true;season=s;
    }
    model.update(t,s);
    if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false);
    aimAt(camera,v);light(v,t,s);
    renderer.render(scene,camera);
    return v;
  }
  function dispose(){
    model.close();key.shadow.dispose();renderer.dispose();renderer.forceContextLoss();
  }
  return {render,dispose,draws:()=>({...renderer.info.render})};
}

export function software(canvas,profile,{buffer,models}){
  const raster=buffer(canvas),draw=models(raster);
  const model=build(profile);
  const k=.195;
  model.root.scale.setScalar(k);
  function render(view,s,t,w,h){
    const v=lensFor(view.params??angles.field,w,h,view.zoom);
    model.update(t,s);
    raster.begin(w,h);
    const lens={...v.lens,pos:v.lens.pos.map(n=>n*k)};
    draw(model.root,s,{width:w,height:h,lens,sx:w*.5,sy:h*.5,fx:v.focal,fy:v.focal});
    raster.end(()=>{});
    return v;
  }
  return {render,dispose:model.close,draws:()=>({})};
}
