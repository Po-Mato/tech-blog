import * as T from "../flight/engine.js";
import {aircraft} from "../flight/aircraft.js?v=9";
import {release} from "../flight/geometry.js";
import {architecture} from "./rigs.js";
import {atmosphere} from "./glow.js";
import {imprint} from "./imprint.js";
import {grove} from "./grove.js";
import {aimAt} from "./view.js";
import {sunHint} from "./season.js";
import {earthVertex,earthFragment,planetVertex,planetFragment} from "./shaders.js";

function model(world){
  const {site,land,light}=world;
  const {swatch:c,dir,night,warm}=light;
  const layer=imprint(world);
  const params={press:layer,twilight:warm,night,ray:dir,clock:0,phase:world.plan.seed%83,
    skyTop:c.zenith,blue:c.blue,haze:c.haze,veil:c.veil,cloud:c.cloud,cloudShade:c.cloudShade,sun:c.sun,
    foam:c.foam,gloss:c.snow,rim:c.coast,light:c.key,
    plane:new T.Vector3(),middle:site.length/2,extents:new T.Vector2(site.width*.5,site.reach*.5)};
  const uniforms=Object.fromEntries(Object.entries(params).map(([k,value])=>[k,{value}]));
  const material=(vertexShader,fragmentShader,more)=>new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,...more});
  const dome=new T.Mesh(new T.SphereGeometry(350,36,18),material(planetVertex,planetFragment,{side:T.DoubleSide,depthWrite:false}));
  dome.renderOrder=-4;dome.frustumCulled=false;
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.BufferAttribute(land.points,3));
  geometry.setAttribute("pigment",new T.BufferAttribute(land.albedo,3));
  geometry.setAttribute("terrain",new T.BufferAttribute(land.layer,3));
  geometry.setIndex(new T.BufferAttribute(land.faces,1));
  const terrain=new T.Mesh(geometry,material(earthVertex,earthFragment,{side:T.DoubleSide}));
  const stage=new T.Group();
  stage.add(dome,terrain);
  const forest=grove(world);stage.add(forest.root);
  const town=architecture(world);stage.add(town.root);
  const air=atmosphere(world);stage.add(air.root);
  function next(camera,frame,v,paint,h){
    air.draw(frame,paint,h*.5*camera.projectionMatrix.elements[5]);
    forest.draw(v);town.tick(frame.clock);
    const {clock,plane}=frame;
    dome.position.copy(camera.position);
    uniforms.clock.value=clock;
    uniforms.plane.value.fromArray(plane.pos);
  }
  return {stage,next,clear:()=>{layer.dispose();release(stage)}};
}

export function engine(canvas,context){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(56,1,.15,500);
  const renderer=new T.WebGLRenderer({canvas,context,alpha:false,antialias:true,powerPreference:"high-performance"});
  const key=new T.DirectionalLight(0xfff0d5,2.46);
  const rim=new T.DirectionalLight(0xcde8ff,1.35);
  const fill=new T.HemisphereLight(0xe6f3ff,0xb4cee0,1.82);
  scene.add(key,rim,fill);
  let craft,paint,earth,active;
  function show(world,skin){
    if(active!==world){
      earth?.clear();
      active=world;earth=model(world);scene.add(earth.stage);
      const {theme:t,night,warm,dir}=world.light;
      const power=sunHint(world.light);
      key.position.fromArray(dir);key.intensity=power.key;
      key.color.set(t.key);
      fill.color.set(night>.5?"#abbffb":warm>.5?"#eeeeff":"#f4fdff");
      fill.groundColor.set(t.fill);fill.intensity=power.sky;
      scene.fog=new T.Fog(t.haze,26,132);
      rim.intensity=power.rim;rim.color.set(night>.5?"#ffbd98":warm>.5?"#ffdbb1":"#ffffff");
    }
    if(skin!==paint){
      if(craft)release(craft.root);
      paint=skin;craft=aircraft(paint);scene.add(craft.root);
    }
  }
  function render(world,skin,frame,v,w,h,region){
    show(world,skin);
    if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false);
    aimAt(camera,v,region);
    rim.position.copy(camera.position).sub(new T.Vector3().fromArray(v.lens.aim)).normalize();
    rim.position.y+=.25;
    earth.next(camera,frame,v,skin,h);
    const {pos,pitch,heading,roll,spin}=frame.plane;
    craft.root.position.fromArray(pos);
    craft.root.rotation.set(pitch,heading,roll,"YXZ");craft.spin(spin);
    renderer.render(scene,camera);
  }
  function close(){
    if(craft)release(craft.root);
    earth?.clear();
    earth=active=craft=paint=null;
    renderer.dispose();
  }
  return {render,close};
}
