import {loadTerrain} from "../terrain/raster.js";
import {liveries} from "../flight/liveries.js";
import {models} from "../fleet.js";
import {prepare} from "./survey.js";
import {build} from "./world.js";
import {projector} from "./view.js";
import {pose,frameIn} from "./exposure.js";
import {get} from "./panel.js";

const paint=models.map(({name},frame)=>liveries.map(l=>({...l,frame,model:name})));
export const finish=s=>paint[s.frame][s.skin];
export function rig({update,fail}){
  let renderer=null,kind="",target=get("world"),active,site,plan,level=1,revision=0;
  let softwareOnly=false,loading=false;
  function swap(){
    const previous=target;
    previous.removeEventListener("webglcontextlost",lost);
    try{renderer?.close()}catch{/* The graphics context may already be gone. */}
    renderer=null;
    target=previous.cloneNode(false);
    target.removeAttribute("width");target.removeAttribute("height");previous.replaceWith(target);
    delete get("window").dataset.renderer;
    kind="";
  }
  function recovered(){
    softwareOnly=true;swap();void show(plan);
  }
  function lost(event){
    event.preventDefault();
    if(plan&&kind==="webgl")recovered();
  }
  async function init(id){
    if(renderer)return;
    if(!softwareOnly&&typeof WebGL2RenderingContext!=="undefined"){
      try{
        const {engine}=await import("./engine.js");
        if(revision!==id)return;
        const gl=target.getContext("webgl2",{alpha:false,antialias:true,powerPreference:"high-performance"});
        if(gl){
          renderer=engine(target,gl);
          target.addEventListener("webglcontextlost",lost);
          kind="webgl";
          return;
        }
      }catch{swap()}
    }
    const {software}=await import("./software.js");
    if(revision!==id)return;
    kind="canvas";renderer=software(target);
  }
  async function show(next){
    const id=++revision;
    plan=next;loading=true;
    try{
      const [read]=await Promise.all([loadTerrain(plan.tr),init(id)]);
      if(id!==revision)return;
      level=kind==="canvas"?0:1;
      if(!site||site.tr.left.id!==plan.a||site.tr.right.id!==plan.b||site.level!==level){
        const available=await prepare(plan,read,level,()=>id===revision);
        if(!available||id!==revision)return;
        site=available;
      }
      if(active?.plan.tag!==plan.tag||active.site!==site)active=build(plan,site);
      if(revision!==id)return;
      loading=false;
      update(active,kind);
    }catch(e){if(revision===id){loading=false;fail(e)}}
  }
  async function preparePrint(next,valid){
    const id=revision;
    const current=()=>id===revision&&valid();
    if(!active||!current()||loading||!renderer)return null;
    if(next.tag===active.plan.tag)return active;
    let field=site;
    if(next.a!==active.plan.a||next.b!==active.plan.b){
      const read=await loadTerrain(next.tr);
      if(!current())return null;
      field=await prepare(next,read,level,current);
    }
    return field&&current()?build(next,field):null;
  }
  function display(settings,extent=null,sceneWorld=active,angle=null){
    if(!active||loading||!renderer)return null;
    const {clientWidth:w,clientHeight:h}=get("window");
    if(!extent&&(!w||!h))return null;
    const scene=pose(sceneWorld,settings);
    if(angle){scene.lens=angle.lens;scene.clock=angle.clock}
    const view=projector(scene.lens,extent?1600:w,extent?1000:h);
    const glass=extent?frameIn(view,settings):null;
    const ratio=kind==="canvas"?1:Math.min(2,Math.max(1.1,devicePixelRatio||1),Math.sqrt(1300000/(w*h)));
    const width=extent||Math.round(w*ratio),height=extent?extent*.75:Math.round(h*ratio);
    try{
      renderer.render(sceneWorld,finish(settings),scene,view,width,height,glass);
    }catch(error){
      if(kind==="webgl"){recovered();return null}
      fail(error);return null;
    }
    get("window").dataset.renderer=kind;
    return {scene,view,kind};
  }
  function render(settings,width=1200,sceneWorld=active,angle=null){
    if(!display(settings,width,sceneWorld,angle))return null;
    const canvas=document.createElement("canvas");
    canvas.width=width;canvas.height=width*.75;
    canvas.getContext("2d").drawImage(target,0,0,width,width*.75);
    return canvas;
  }
  function close(){
    revision++;active=site=plan=null;loading=false;
    if(renderer)swap();
  }
  return {show,display,render,close,preparePrint};
}
