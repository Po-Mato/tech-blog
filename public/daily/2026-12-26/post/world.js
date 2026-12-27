import * as T from "../flight/engine.js";
import {release} from "../flight/geometry.js";
import {aimAt} from "../aerial/view.js";
import {carriers} from "./carriers.js";
import {plaza} from "./plaza.js";
import {township} from "./office.js";
import {parcels} from "./parcels.js";

export function build(){
  const root=new T.Group(),tick=[];
  plaza(root);township(root,tick);parcels(root,tick);carriers(root,tick);
  function move(t,model){
    for(const fn of tick)fn(t,model);
  }
  return {root,move,release:()=>release(root)};
}
export function hardware(canvas,context){
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true,powerPreference:"high-performance"});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,1.15,560);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.autoUpdate=false;
  const key=new T.DirectionalLight(0xfff0d5,2.02);
  key.castShadow=true;
  key.shadow.mapSize.set(1536,1536);
  Object.assign(key.shadow.camera,{left:-62,right:62,top:57,bottom:-57,near:3,far:244});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias=-.00019;key.shadow.normalBias=.076;key.shadow.radius=2.136;
  const rim=new T.DirectionalLight(0xf5fbff,1.01);
  const fill=new T.HemisphereLight(0xcce2ff,0xaebddd,1.623);
  const world=build();
  scene.add(key,rim,fill,world.root);
  let prior=-1;
  function render(model,t,v){
    const s=model.light,{w,h}=v;
    if(prior!==s.hour){
      const {night,warm}=s;
      key.position.fromArray(s.dir).multiplyScalar(121);key.color.set(s.key);
      key.intensity=1.669+1.211*warm+.151*night;
      fill.color.set(s.fill);fill.groundColor.set(s.bottom);
      fill.intensity=1.517+.349*warm-.246*night;
      rim.position.set(-.77,.79,-1.33);
      rim.color.set(s.rim);rim.intensity=.644+.431*warm+.099*night;
      renderer.shadowMap.needsUpdate=true;prior=s.hour;
    }
    world.move(t,model);
    if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false);
    aimAt(camera,v);renderer.render(scene,camera);
  }
  function dispose(){
    world.release();key.shadow.dispose();renderer.dispose();renderer.forceContextLoss();
  }
  return {render,dispose,count:()=>({...renderer.info.render})};
}
export function software(canvas,{buffer,models}){
  const raster=buffer(canvas),draw=models(raster);
  const world=build();
  function render(model,t,v){
    const s=model.light,{w,h}=v;
    const k=Math.min(.285,39/v.lens.distance);
    world.root.scale.setScalar(k);
    world.move(t,model);raster.begin(w,h);
    const scaled={...v.lens,pos:v.lens.pos.map(n=>n*k)};
    const tone={...s,night:.457+.353*s.night,swatch:{...s.swatch,
      key:s.swatch.key.map(value=>value*(.673+.327*s.night))}};
    draw(world.root,tone,{width:w,height:h,lens:scaled,sx:w*.5,sy:h*.5,fx:v.focal,fy:v.focal});
    raster.end(()=>{});
  }
  return {render,dispose:world.release,count:()=>({})};
}
