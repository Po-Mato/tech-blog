import * as T from "./engine.js";
import {aircraft} from "./aircraft.js?v=9";
import {release} from "./geometry.js";
import {distance,envelope,lens} from "./orbit.js";

const limits=new Map();
export function measure(node){
  node.updateMatrixWorld(true);
  const vertex=new T.Vector3(),points=[];
  node.traverse(object=>{
    const field=object.geometry?.attributes?.position;
    if(!field)return;
    for(let i=0;i<field.count;i++){
      vertex.fromBufferAttribute(field,i).applyMatrix4(object.matrixWorld);
      points.push(vertex.x,vertex.y,vertex.z);
    }
  });
  return points;
}
export function exhibit(canvas){
  const context=canvas.getContext("webgl2",{alpha:true,antialias:true,powerPreference:"low-power"});
  if(!context)throw Error("No WebGL2 context");
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(21,1,.1,80);
  camera.position.z=distance;
  const key=new T.DirectionalLight(0xffefdc,2.46);
  const rim=new T.DirectionalLight(0x99edff,1.56);
  const sky=new T.HemisphereLight(0xeef7ff,0x9bb8e9,2.04);
  key.position.set(-4,8,6);rim.position.set(5,3,-5);scene.add(key,rim,sky);
  let ship,paint,bounds,w=0,h=0;
  function load(colors){
    if(paint===colors)return;
    if(ship)release(ship.root);
    ship=aircraft(colors);paint=colors;
    const id=colors.frame||0;
    if(!limits.has(id))limits.set(id,envelope(measure(ship.root)));
    bounds=limits.get(id);
    scene.add(ship.root);
  }
  function render(pose,width,height,pixel=1){
    const x=Math.max(1,Math.round(width*pixel)),y=Math.max(1,Math.round(height*pixel));
    if(w!==x||h!==y){
      w=x;h=y;
      renderer.setSize(w,h,false);
    }
    const {yaw,pitch,phase}=pose;
    const framing=lens(bounds,pitch,w/h);
    camera.aspect=w/h;
    camera.fov=framing.degrees;
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9]=framing.shift;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    ship.root.rotation.set(pitch,yaw,0,"XYZ");
    ship.spin(phase);
    renderer.render(scene,camera);
  }
  function close(){
    if(ship)release(ship.root);
    renderer.dispose();
    if(!context.isContextLost())renderer.forceContextLoss();
  }
  return {load,render,close};
}
