import {frameView,viewSize} from "./view.js";
import {display,windName} from "../model.js";
import {frameAt,latest,outcome} from "./review-data.js?v=7";

export function panelLayout(width,height){
  const stack=width<615&&height>=width*.68||height>=width*.93;
  const gap=4;
  const w=stack?width:Math.max(1,Math.floor((width-gap)/2));
  const h=stack?Math.max(1,Math.floor((height-gap)/2)):height;
  return {stack,w,h,positions:[[0,0],[stack?0:width-w,stack?height-h:0]]};
}

export function paneMarkup(){
  const tile='<div class="v-pane"><div class="v-caption"><b></b><span></span></div>'+
    '<div class="v-result"><span></span><b></b></div></div>';
  return '<div id="v-arena" hidden>'+tile+tile+'</div>';
}
function put(el,value){if(el.textContent!==value)el.textContent=value}
function describe(el,t,r){
  const {weather:w}=t.course;
  const caption=el.firstElementChild,row=el.lastElementChild;
  const label=t.id==="still"?"무풍":windName(w.dir)+" "+display(w.speed," m/s");
  put(caption.firstElementChild,t.title);
  put(caption.lastElementChild,display(w.air,"°C")+" · "+label);
  const gate=latest(t,r.elapsed);
  const held=r.elapsed>=t.duration-.00001;
  const score=outcome(gate);
  const detail=held?r.status==="landed"?"도착":r.status==="cold"?"열 소진":"조작 기록 끝":
    !gate?"첫 고리로 이동 중":gate.num+"번 · "+["놓침","통과","정중앙"][score];
  const note=row.firstElementChild;
  note.classList.toggle("v-missed",score===0&&!held);
  put(note,detail);
  put(row.lastElementChild,"고리 "+r.caught+"개 · 열 "+Math.ceil(r.energy)+"%");
}
export function dual(root,request){
  const arena=document.getElementById("v-arena"),skies=document.getElementById("f-skies");
  const tiles=[...arena.children],parent=skies.parentElement;
  let layout,open=false;
  function measure(){
    const width=arena.clientWidth,height=arena.clientHeight;
    if(!width||!height||width===layout?.width&&height===layout?.height)return;
    const {stack,w,h,positions}=panelLayout(width,height);
    arena.dataset.axis=stack?"vertical":"horizontal";
    layout={width,height,size:viewSize(w,h),positions};
    for(const [i,tile] of tiles.entries()){
      const [x,y]=positions[i];
      Object.assign(tile.style,{left:x+"px",top:y+"px",width:w+"px",height:h+"px"});
    }
  }
  const observer=new ResizeObserver(()=>{
    if(!open)return;
    measure();request();
  });
  function toggle(show){
    if(show===open)return;
    open=show;layout=null;
    arena.hidden=!open;root.classList.toggle("v-dual",open);
    if(open){
      arena.prepend(skies);measure();observer.observe(arena);
    }else{
      observer.disconnect();parent.prepend(skies);
    }
  }
  function split(own,test,t,b){
    if(!open)return null;
    if(!layout)measure();
    if(!layout)return null;
    const {width,height,size,positions}=layout,a=frameAt(own,t);
    const panes=[a,b].map((frame,i)=>{
      const view=frameView(size,frame.x,frame.y);
      const [x,y]=positions[i];
      describe(tiles[i],i?test:own,frame);
      return {x,y,view,frame};
    });
    return {width,height,panes};
  }
  return {toggle,split,open:()=>open};
}
