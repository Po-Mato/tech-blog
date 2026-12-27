import * as T from "../flight/engine.js";
import {release} from "../flight/geometry.js";
import {lensFor} from "../base/lens.js";
import {aimAt} from "../aerial/view.js";
import {neighbors} from "./neighbors.js";
import {service,deck} from "./deck.js";
import {village,garden,station} from "./borough.js";
import {pipes,plant,lampRow} from "./plant.js";

export function lens(w,h,pose=[0,1.73,0,0,.539,22.86,14.21,.75]){
  return lensFor(pose,w,h,pose[7]);
}
function build(){
  const root=new T.Group(),tick=[];
  deck(root,tick);
  village(root,tick);garden(root,tick);station(root,tick);
  pipes(root,tick);plant(root,tick);lampRow(root,tick);neighbors(root,tick);
  let last=0;
  function move(t,settings){
    const dt=Math.min(.15,Math.max(0,t-last));last=t;
    const s={...settings,track:service(t)};
    for(const step of tick)step(t,s,dt);
  }
  return {root,move,release:()=>release(root)};
}
export function hardware(canvas,context){
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true,powerPreference:"high-performance"});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.15,420);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.autoUpdate=false;
  const key=new T.DirectionalLight(0xfff0d5,2.02);
  key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-17,right:17,top:17,bottom:-17,near:2,far:96});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias=-.00024;key.shadow.normalBias=.036;key.shadow.radius=2.4;
  const rim=new T.DirectionalLight(0xf5fbff,1.01);
  const fill=new T.HemisphereLight(0xcce2ff,0xaebddd,1.623);
  const world=build();
  scene.add(key,rim,fill,world.root);
  let prior=-1;
  function render(s,t,w,h,pose){
    const v=lens(w,h,pose);
    if(prior!==s.hour){
      const {night,warm}=s;
      key.position.fromArray(s.dir).multiplyScalar(42);key.color.set(s.key);
      key.intensity=1.819+1.164*warm+.114*night;
      fill.color.set(s.fill);fill.groundColor.set(s.bottom);
      fill.intensity=1.559+.288*warm-.421*night;
      rim.position.set(-.77,.79,-1.33);
      rim.color.set(s.rim);rim.intensity=.712+.432*warm+.112*night;
      renderer.shadowMap.needsUpdate=true;prior=s.hour;
    }
    world.move(t,s);
    if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false);
    aimAt(camera,v);renderer.render(scene,camera);
    return v;
  }
  function dispose(){
    world.release();key.shadow.dispose();renderer.dispose();renderer.forceContextLoss();
  }
  return {render,dispose,count:()=>({...renderer.info.render})};
}
export function software(canvas,{buffer,models}){
  const raster=buffer(canvas),draw=models(raster);
  const world=build(),k=.206;
  world.root.scale.setScalar(k);
  function render(s,t,w,h,pose){
    const v=lens(w,h,pose);
    world.move(t,s);raster.begin(w,h);
    const scaled={...v.lens,pos:v.lens.pos.map(n=>n*k)};
    const tone={...s,night:.665+.335*s.night,swatch:{...s.swatch,
      key:s.swatch.key.map(value=>value*(.62+.38*s.night))}};
    draw(world.root,tone,{width:w,height:h,lens:scaled,sx:w*.5,sy:h*.5,fx:v.focal,fy:v.focal});
    raster.end(()=>{});
    return v;
  }
  return {render,dispose:world.release,count:()=>({})};
}
