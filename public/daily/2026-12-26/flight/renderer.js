import * as T from "./engine.js";
import {aircraft} from "./aircraft.js?v=9";
import {obstacles} from "./markers.js";
import {scenery} from "./scenery.js?v=5";
import {skyLayer,colorsFor} from "./sky.js";
import {craftSize,hero} from "./view.js";
import {previousPoint} from "./simulation.js?v=5";
import {release} from "./geometry.js";

function setProjection(camera,v){
  const {d,hh,aspect,horizon,cx,cy}=v;
  camera.fov=2*Math.atan(hh/d)*180/Math.PI;
  camera.aspect=aspect;
  camera.position.set(cx,cy,d);
  camera.updateProjectionMatrix();
  camera.projectionMatrix.elements[9]=horizon*2-1;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}
export function hardware(canvas,context){
  const renderer=new T.WebGLRenderer({canvas,context,alpha:false,antialias:true,powerPreference:"high-performance"});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.127,264);
  const light=new T.DirectionalLight(0xfff1dc,2.43);
  const bounce=new T.DirectionalLight(0xffe4c6,.77);
  const ambient=new T.HemisphereLight(0xeaf6ff,0xb1bde3,1.91);
  light.position.set(-5,10,5);bounce.position.set(5,1.5,-7);
  scene.add(light,bounce,ambient);
  const gates=obstacles(scene);
  let world,plane,previous,paint,course,palette,ratio,lastSize,sky;
  function load(current,colors){
    if(course!==current){
      course=current;
      world?.dispose();lastSize="";
      const p=palette=colorsFor(course);
      scene.fog=new T.Fog(p.fog,45,217);
      world=scenery(scene,course,p);
      ambient.color.set(p.night?"#aac9ff":p.twilight?"#eee0fb":"#ebf5ff");
      ambient.groundColor.set(p.night?"#7167bd":"#a3aed2");
      ambient.intensity=p.night?1.59:2.02;
      light.color.set(p.night?"#94caff":p.twilight?"#ffd0a6":"#fff1de");
      light.position.set(p.sunset?6:-5,10,5);
      light.intensity=p.night?1.04:2.11;
      bounce.color.set(p.night?"#ffab83":p.twilight?"#ffaa69":"#ecfdff");
      bounce.intensity=p.night?1.48:.852;
    }
    if(paint!==colors){
      if(plane)release(plane.root);
      if(previous)release(previous.root);
      paint=colors;plane=aircraft(colors);previous=aircraft(colors,true);
      scene.add(plane.root,previous.root);
    }
  }
  function resize(v,pixel,width=v.width,height=v.height){
    const k=v.width+"/"+v.height+"/"+v.horizon;
    if(k!==lastSize){
      lastSize=k;
      sky?.dispose();
      sky=new T.CanvasTexture(skyLayer(course,v));sky.colorSpace=T.SRGBColorSpace;
      sky.anisotropy=1;sky.minFilter=T.LinearFilter;sky.generateMipmaps=false;
      scene.background=sky;
    }
    if(ratio!==pixel||canvas.width!==Math.floor(width*pixel)||canvas.height!==Math.floor(height*pixel)){
      ratio=pixel;renderer.setPixelRatio(pixel);renderer.setSize(width,height,false);
    }
  }
  function frame(v,r,t,trace,pixel){
    resize(v,pixel);
    drawScene(v,r,t,trace);
  }
  function drawScene(v,r,t,trace,peer){
    setProjection(camera,v);
    world.update(r?.distance||0,r?.time??t,r?.course.weather?.speed,peer);
    gates.update(r,v,t);
    const ship=plane.root;
    if(!r){
      const {x,y,size,pitch,yaw,roll}=hero(v,t);
      ship.position.set(x,y,0);
      ship.rotation.set(pitch+.253,yaw,roll,"ZXY");ship.scale.setScalar(size);
    }else{
      ship.position.set(r.x*v.ux,r.y*v.uy,0);
      ship.rotation.set(r.pitch-.046,-r.vx*.052-r.wind*.031,r.bank,"YXZ");
      ship.scale.setScalar(craftSize(v));
    }
    plane.spin(t*(r?.boost>0?14:37));
    ship.visible=!r||r.freeze<.36||Math.floor(t*14)%4!==1;
    const pt=r&&trace&&previousPoint(trace,r.distance);
    previous.root.visible=!!(pt&&Math.hypot(pt.x-r.x,pt.y-r.y)>.153);
    if(previous.root.visible){
      previous.root.position.set(pt.x*v.ux,pt.y*v.uy,-.24);
      previous.root.scale.copy(ship.scale);
    }
    renderer.render(scene,camera);
  }
  // Same route, palette and models for both conditions. Reuse the context
  // and constrain clears, depth and projection independently to each pane.
  function split({width,height,panes},pixel){
    resize(panes[0].view,pixel,width,height);
    renderer.setClearColor(0x071b34,1);
    renderer.clear();
    renderer.setScissorTest(true);
    try{
      panes.forEach(({x,y,view:v,frame:r},i)=>{
        const top=height-y-v.height;
        renderer.setViewport(x,top,v.width,v.height);
        renderer.setScissor(x,top,v.width,v.height);
        drawScene(v,r,r.time,null,panes[1-i].frame.distance);
      });
    }finally{
      renderer.setScissorTest(false);
      renderer.setViewport(0,0,width,height);
    }
  }
  function dispose(){
    world?.dispose();gates.dispose();sky?.dispose();release(scene);
    renderer.dispose();
  }
  function info(){return {...renderer.info.render,...renderer.info.memory,night:palette?.night}}
  return {frame,split,load,dispose,info,kind:"webgl"};
}
