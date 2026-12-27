import {chapters,filmName,matched,facts} from "./book.js";
import {el,icon,stamp,still,two} from "./frame.js";
import {time} from "../model.js";

export const verb=["지도","소포","촬영","난방","비행","열차"];
const visuals=["layers","mail","camera","bolt","fly","train"];
export const extra=[
  "지도에서 푸른 점은 영하, 노란 점은 0°C 이상이에요. 파주는 26일 아침 7시 기온이 없어 이틀 비교에서 빠졌어요.",
  "낙하산이 우체국 표적에서 멀어져요. 전날과 같은 위치에서 던진 두 소포의 착지점을 선으로 연결했어요.",
  "비행기가 능선을 따라 강릉 쪽으로 날아가요. 고갯마루를 배경으로 항공 사진 한 장이 남아요.",
  "마을과 온실, 역으로 이어지는 배관에 불이 들어와요. 건물마다 쓸 열이 3칸씩 표시돼요.",
  "26일의 조종 기록을 25일의 초속 24.0m 북북서풍에도 적용했어요. 색이 찬 네모는 지난 고리, 짧은 선은 놓친 고리예요.",
  "불빛을 켠 열차가 기지의 마지막 굽이를 돌아요. 밤 9시 지도에서 정확히 0°C인 성산은 영하로 세지 않아요."
];
export const sounds=[
  "현악기 위로 종이 울리고 바람이 지나가요. 통통 튀는 세 음이 이어져요.",
  "종이가 스치고 첫 소포가 툭 떨어져요. 바람이 커졌다가 두 번째 소포가 닿자 두 음이 울려요.",
  "엔진과 프로펠러 사이로 높아지는 선율, 초점 신호와 셔터 소리가 들려요.",
  "현을 튕기고 작은 타악기가 울려요. 왼쪽부터 밸브 세 개가 차례로 열려요.",
  "바람 사이로 엔진이 울리고 고리를 통과할 때마다 짧은 종소리가 나요.",
  "덜컹거리는 바퀴와 기적이 멀어지며 처음의 선율이 돌아와요. 높은 종 두 번으로 끝나요."
];
const walk=["아침 7시 비교 지도 열기","새벽 4시 한 번 더 배달","대관령 아침 사진 촬영","서울 첫 스위치 고르기","고산 시범 비행 분석","마지막 역 문제 풀기"];
function article(ch){
  return `<article>
    <div class="cf-read-hero"><img src="${still(ch)}" alt="" width="960" height="540">
      <div><small>${two(ch.n)}  ·  ${stamp(ch.start)}</small><h4>${ch.title}</h4><p>${ch.intro}</p></div>
    </div>
    <p>${ch.lines.join(" ")}</p><p>${extra[ch.index]}</p>
    <p class="cf-sound-line">${icon("wave")}<span class="sr">소리 </span>${sounds[ch.index]}</p>
    <div><button data-select="${ch.index}">${icon("film")}장면 선택</button><a href="${ch.url}">${walk[ch.index]}${icon("right")}</a></div>
  </article>`;
}
export function script(ch,go){
  const dlg=el("pages");
  if(!dlg.childElementCount){
    dlg.innerHTML=`<div class="dialog-head"><h3 id="cf-pages-title">전체 해설</h3>
      <button id="cf-shut" aria-label="해설 닫기">${icon("close")}</button></div>
      <div class="cf-copy">
        <h4>${filmName}</h4>
        <p>말소리 없이 종소리와 현악기, 바람과 기차 소리로 이어지는 72초 단편입니다. 그림으로도 여섯 장면을 따라갈 수 있어요.</p>
        ${chapters.map(article).join("")}
      </div>`;
    el("shut").onclick=()=>dlg.close();
    dlg.addEventListener("click",e=>{
      const btn=e.target.closest("[data-select]");
      if(btn){dlg.close();go(+btn.dataset.select)}
      else if(e.target.closest("a"))dlg.close();
    });
  }
  dlg.showModal();dlg.scrollTop=0;
  const block=dlg.querySelectorAll("article")[ch.index];
  if(ch.index)dlg.scrollTop+=block.getBoundingClientRect().top-dlg.getBoundingClientRect().top-82;
}
export function detail(ch){
  const launch=el("enter");
  el("tag").textContent=two(ch.n)+" / 06   ·   "+ch.place+" "+time(ch.hour);
  el("chapter").textContent=ch.title;
  launch.innerHTML=icon(visuals[ch.index])+"<span>"+ch.action+"</span>"+icon("right");
  launch.href=ch.url;
  el("programme").href="film/?t="+ch.start;
  el("what").textContent=ch.intro;
  el("transcript").replaceChildren(...ch.lines.map(line=>{
    const row=document.createElement("p");row.textContent=line;return row;
  }));
}
export function locationData(ch,place,stations){
  const station=stations.find(s=>s.id===(place||ch.id));
  const rows=facts(station,ch.hour);
  el("place").textContent=station.name;
  el("pin").setAttribute("aria-label",station.name+" · 비교 지점 바꾸기");
  el("other").hidden=!place;
  el("location").textContent=time(ch.hour)+" 관측값";
  const head=`<caption class="sr">${station.name} ${time(ch.hour)} 이틀의 관측값</caption>
    <thead><tr><th scope="col">12월</th><th scope="col">기온</th><th scope="col">체감</th><th scope="col">바람</th></tr></thead>`;
  const content=rows.map(r=>`<tr><th scope="row"><a href="${r.map}" aria-label="${r.day}일 ${station.name} ${r.hour} 기온 지도">${r.day}일${icon("right")}</a></th>
    <td>${r.air}</td><td>${r.perceived}</td><td>${r.wind.replace(" m/s","m/s")}</td></tr>`).join("");
  el("data").innerHTML=head+"<tbody>"+content+"</tbody>";
  const foot=el("sources");
  const {rows:common,passed}=matched(stations,ch.hour);
  foot.innerHTML='<span>두 날 중 새로 영하가 된 지점 <b>'+passed.length+" / "+common.length+'곳</b></span>'+
    '<span>기상청 원표 '+rows.map(r=>'<a target="_blank" rel="noopener noreferrer" href="'+r.table+
      '" aria-label="기상청 12월 '+r.day+"일 "+r.hour+' 관측표, 새 창">'+r.day+"일"+icon("arrow")+"</a>").join("")+"</span>";
  if(!el("cast")){
    const link=document.createElement("a");link.id="cf-cast";foot.after(link);
  }
  el("cast").href="#cast/"+station.id+"/"+ch.hour+"/1/0";
  el("cast").innerHTML=icon("train")+"<span>"+station.name+" 16초 영상 만들기</span>"+icon("right");
  el("link").href=rows[1].map;
  el("link").innerHTML=icon("globe")+"<span>"+station.name+" 지도</span>";
}
