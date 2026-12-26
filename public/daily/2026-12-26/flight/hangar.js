import {time,display} from "../model.js";
import {draw} from "../paint.js";
import {models,hangarLink} from "../fleet.js";
import {icon} from "./panel.js?v=9";
import {missions,routeFor,routeHash} from "./missions.js";
import {liveries,progress} from "./pilot.js?v=7";
import {badge} from "./software.js?v=9";
import {turntable} from "./turntable.js";

const two=i=>String(i).padStart(2,"0");
const $=key=>document.getElementById("h-"+key);
const paints=models.map(({name},frame)=>liveries.map(p=>({...p,frame,model:name})));
export function finishFor(frame,skin){return paints[frame][skin]}

function poster(canvas,color){
  const c=canvas.getContext("2d"),d=draw(c);
  c.clearRect(0,0,canvas.width,canvas.height);
  d.at(120,55,.514,-.063,()=>badge(d,color,.36));
}

function markup(){
  const aircraft=models.map((m,i)=>'<button data-frame="'+i+'"><canvas width="240" height="108" aria-hidden="true"></canvas><span>'+m.name+'</span><i></i></button>').join("");
  const colors=liveries.map((p,i)=>'<button class="f-palette" data-paint="'+i+'"><i style="--body:'+p.body+';--stripe:'+p.stripe+';--accent-paint:'+p.accent+'"></i><span>'+p.name+'</span><small></small></button>').join("");
  const buttons=["기본","정면","옆면","위","후면"].map((name,i)=>'<button data-angle="'+i+'">'+name+'</button>').join("");
  return '<div class="h-layout">'+
    '<div class="h-preview">'+
      '<div class="h-screen">'+
        '<div class="h-grid" aria-hidden="true"></div>'+
        '<div class="h-ident"><span id="h-code"></span><strong id="h-name"></strong><span id="h-type"></span><span id="h-flag"></span></div>'+
        '<div id="h-pad" role="img" aria-describedby="h-mode"></div>'+
        '<div class="h-reading"><span id="h-mode"></span><span id="h-angle" aria-hidden="true"></span></div>'+
      '</div>'+
      '<div class="h-view" role="group" aria-label="기체를 보는 각도">'+buttons+
        '<button id="h-spin" aria-pressed="false"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 5 0 1 1 9 5H8m3 3-3-3 3-3M12 3v7"/></svg><span>자동 회전</span></button></div>'+
      '<div id="h-fleet" role="group" aria-label="기체 미리 보기">'+aircraft+'</div>'+
    '</div>'+
    '<div class="h-spec">'+
      '<div class="h-part"><h3 id="h-kit"></h3><p id="h-note"></p></div>'+
      '<a id="h-mission"><div><b id="h-port"></b><span>임무 열기 '+icon("right")+'</span></div><div id="h-weather"></div></a>'+
      '<div class="h-skins"><h3>도색 <span id="h-colors"></span></h3><span id="h-earned"></span></div>'+
      '<div id="f-liveries" role="group" aria-label="도색 미리 보기">'+colors+'</div>'+
      '<p class="h-hint">관제탑에서 기체를, 비행 임무에서 도색을 얻어요. 성능은 모두 같아요.</p>'+
    '</div>'+
  '</div>'+
  '<div class="h-foot"><div id="h-selection" role="status" aria-atomic="true"></div>'+
    '<button id="h-apply">'+icon("check")+'<span></span></button>'+
    '<a id="h-next"><span></span>'+icon("right")+'</a></div>';
}

export function hangar({stations,team,book,reduced,show,apply,onClose,remember}){
  const bay=$("bay"),dialog=bay.closest("dialog");
  bay.innerHTML=markup();
  const count=document.createElement("span");count.id="h-count";
  dialog.querySelector(".dialog-head h2").after(count);
  const player=turntable(bay,reduced);
  const fleetButtons=[...bay.querySelectorAll("[data-frame]")],swatches=[...bay.querySelectorAll("[data-paint]")];
  let frame=0,skin=0,direct=false,opened=false;
  const hash=()=>direct&&dialog.open?hangarLink(frame):null;
  function refresh(){
    const m=models[frame],status=team.status(frame),pilot=book.data;
    const selected=team.active()===frame&&pilot.skin===skin;
    const unlocked=progress(pilot).count;
    count.textContent="기체 "+models.filter((_,i)=>team.status(i).open).length+" / "+models.length;
    $("code").textContent="Nº "+two(frame+1);
    $("name").textContent=m.name;$("type").textContent=m.kind;
    $("kit").textContent=m.kit;$("note").textContent=m.note;
    $("flag").textContent=selected?"사용 중":status.open?"보유":"미리 보기";
    $("flag").classList.toggle("locked",!status.open);
    const mission=missions[m.mission-1],port=stations.find(v=>v.id===mission.id);
    const [air,feel,wind]=port.now[mission.hour];
    $("mission").href=routeHash(routeFor(m.mission-1));
    $("port").textContent=port.name+" · 26일 "+time(mission.hour);
    $("weather").innerHTML="기온 <b>"+display(air,"°C")+"</b> 체감 <b>"+display(feel,"°C")+"</b> 풍속 <b>"+display(wind,"m/s")+"</b>";
    $("colors").textContent=liveries.filter(p=>unlocked>=p.count).length+" / "+liveries.length;
    $("earned").textContent="임무 "+unlocked+" / "+missions.length;
    for(const [i,b] of fleetButtons.entries()){
      const acquired=team.status(i).open;
      b.setAttribute("aria-pressed",i===frame);
      b.setAttribute("aria-label",models[i].name+" · "+(i===team.active()?"장착 중":acquired?"보유":"잠금 · 미리 보기"));
      b.querySelector("i").innerHTML=acquired?(i===team.active()?icon("check"):""):icon("lock");
      poster(b.querySelector("canvas"),finishFor(i,skin));
    }
    for(const [i,b] of swatches.entries()){
      const p=liveries[i];
      b.disabled=unlocked<p.count;
      b.setAttribute("aria-pressed",i===skin);
      b.querySelector("small").innerHTML=b.disabled?icon("lock")+"임무 "+p.count+"개":i===pilot.skin?"사용 중":i===skin?"미리 보기":"보유";
    }
    $("apply").hidden=!status.open;$("next").hidden=status.open;
    const complete=status.completed.length;
    const saved=team.stored()&&book.stored()&&team.log.stored();
    const title=status.open?m.name+" · "+liveries[skin].name:m.name+" · 관제탑 "+frame+"장 "+complete+"/6";
    const info=status.open?(direct?port.name+" · "+mission.title:selected?"현재 조합":"닫으면 원래 조합 유지"):"날짜 상관없이 한 번씩";
    $("selection").innerHTML="<strong>"+title+"</strong><small>"+(saved?info:"이 탭에서만 기록 유지")+"</small>";
    $("apply").querySelector("span").textContent=direct?"이 기체로 임무 열기":selected?"조종석으로":"적용하고 돌아가기";
    if(!status.open){
      $("next").href="#tower/"+status.missing[0]+"/26";
      $("next").querySelector("span").textContent="작전 "+two(status.missing[0])+" 시작";
    }
  }
  for(const [i,btn] of fleetButtons.entries())btn.onclick=()=>{
    frame=i;refresh();player.change(finishFor(frame,skin));if(direct)remember();
  };
  for(const [i,btn] of swatches.entries())btn.onclick=()=>{
    if(btn.disabled)return;
    skin=i;refresh();player.change(finishFor(frame,skin));
  };
  $("apply").onclick=()=>{
    if(!team.status(frame).open)return;
    if(apply(skin,frame,direct?routeFor(models[frame].mission-1):null))dialog.close();
    else refresh();
  };
  $("mission").addEventListener("click",e=>{
    if(!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.shiftKey&&location.hash===$("mission").hash)dialog.close();
  });
  dialog.addEventListener("close",()=>{
    // A navigation in the same task can replace an open deep link with another.
    if(dialog.open||!opened)return;
    opened=false;const shared=direct;direct=false;
    player.close();onClose(shared);
  });
  function open(index=null){
    direct=index!=null;
    frame=direct?index:team.active();skin=book.data.skin;
    refresh();opened=true;show("paints");
    void player.open(finishFor(frame,skin));
  }
  return {open,hash};
}
