// Only stations with a temperature on both mornings enter either comparison.
// A programme is a choice of ordering over the original 97 scores, never a
// second copy of the observation data. The general collection includes Paju.
import {el,icon,press} from "./panel.js";
import {value,phrase,duration} from "./story.js";
import {noteName,pitch} from "./notes.js";

const pair=site=>{
  const a=site.prev[7]?.[0]??null,b=site.now[7]?.[0]??null;
  return {id:site.id,name:site.name,a,b,delta:a==null||b==null?null:b-a};
};
export function programmes(sites){
  const all=sites.map(pair);
  const both=all.filter(r=>r.delta!=null);
  return {
    drop:{name:"기온 급락",rows:both.slice().sort((a,b)=>a.delta-b.delta).slice(0,5),
      heading:"하루 새 가장 크게 떨어진 다섯 곳",
      detail:"두 날 모두 기록이 있는 "+both.length+"곳에서 오전 7시 기온이 많이 내려간 순서예요. 여덟 번째 박에서 두 음의 간격을 들어 보세요."},
    jeju:{name:"제주 네 곳",rows:both.filter(r=>r.b>0).sort((a,b)=>a.b-b.b),
      heading:"영상에 머문 제주의 아침",
      detail:"26일 오전 7시에 기온이 0°C보다 높았던 곳은 모두 제주에 있었어요. 이날 7시 기온이 낮은 곳부터 연주합니다."},
    all:{name:"전국 97곳",rows:all,heading:"강릉부터 흑산도까지",
      detail:"한 지점에 16초씩, 가나다순으로 이어져요. 파주는 26일 05~12시 관측이 없어 두 번째 음을 여덟 번 쉽니다."}
  };
}
export const recitalURL=s=>"#cast/album/"+s.cycle+"/"+(s.track+1)+"/"+s.train;
export function trackState(library,cycle,track,train){
  if(!Object.hasOwn(library,cycle)||!Number.isInteger(track)||![0,1,2].includes(train))return null;
  const row=library[cycle].rows[track];
  return row?{id:row.id,cycle,track,train,hour:7,music:true,metric:0}:null;
}
export function readRecital(library,fragment){
  const m=/^#cast\/album\/(drop|jeju|all)\/([1-9]\d?)\/([0-2])$/.exec(fragment);
  return m&&trackState(library,m[1],+m[2]-1,+m[3]);
}
export function lengthLabel(count){
  const t=count*duration;
  return Math.floor(t/60)+"분"+(t%60?" "+t%60+"초":"");
}
const pad=n=>String(n).padStart(2,"0");
const bed=(v,day)=>`<span><span class="sr">${day}일 </span>${v==null?"없음":value(v)}</span>`;
function line(r,i){
  const caption=r.delta==null?"비교 제외":phrase(r.delta);
  return `<li><button data-cs-track="${i}" aria-description="기온차 ${caption}">
    <i>${pad(i+1)}</i><b>${r.name}<span class="sr">부터 듣기, 오전 7시</span></b>${bed(r.a,25)}${bed(r.b,26)}
    <strong>${r.delta==null?"—":value(r.delta)}</strong>${icon("play")}</button></li>`;
}
export function recital(library,choose,listen,solo){
  const panels=["programmes","conductor","setlist"].map(id=>el(id));
  let prior="",position=-1,tracks=[];
  const tabs=Object.entries(library).map(([id,q])=>{
    const button=document.createElement("button");
    button.dataset.programme=id;
    button.innerHTML=`<b>${q.name}</b><span>${q.rows.length}곡 · ${lengthLabel(q.rows.length)}</span>`;
    button.onclick=()=>choose(id,0,false);
    el("programmes").append(button);
    return button;
  });
  el("previous-song").onclick=()=>choose(prior,position-1,false);
  el("following-song").onclick=()=>choose(prior,position+1,false);
  el("restart").onclick=()=>choose(prior,0,true);
  el("solo").onclick=solo;
  el("morning").onclick=listen;
  el("tracks").onclick=e=>{
    const b=e.target.closest("[data-cs-track]");
    if(b)choose(prior,Number(b.dataset.csTrack),true);
  };
  function set(s){
    const enabled=!!s.cycle;
    for(const panel of panels)panel.hidden=!enabled;
    if(!enabled)return;
    const q=library[s.cycle],rows=q.rows,r=rows[s.track];
    const list=el("tracks");
    if(prior!==s.cycle){
      for(const tab of tabs)press(tab,tab.dataset.programme===s.cycle);
      el("set-name").textContent=q.heading;
      el("set-intro").textContent=q.detail;
      list.innerHTML=rows.map(line).join("");
      tracks=[...list.querySelectorAll("button")];
      prior=s.cycle;
    }
    position=s.track;
    tracks.forEach((btn,i)=>{
      if(position===i)btn.setAttribute("aria-current","step");
      else btn.removeAttribute("aria-current");
    });
    const item=tracks[position];
    list.scrollTop=item.offsetTop-(list.clientHeight-item.offsetHeight)/2;
    el("previous-song").disabled=position===0;
    el("following-song").disabled=position===rows.length-1;
    el("artist").textContent=r.name;
    el("index").textContent=pad(position+1)+" / "+pad(rows.length);
    el("chord").textContent=noteName(pitch(r.a))+" → "+noteName(pitch(r.b));
    el("morning").setAttribute("title",r.name+" 오전 7시부터 듣기");
  }
  return {set};
}
