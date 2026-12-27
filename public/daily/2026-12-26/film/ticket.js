import {compose} from "./print.js";
import {questions,tally} from "./questions.js";
import {chapters,facts,link} from "./book.js";
import {el,icon,still,two} from "./frame.js";

let serial=0;
function tiles(answers){
  return chapters.map((ch,i)=>{
    const answer=answers[i],hit=answer===questions[i].right;
    const word=answer===null?"":hit?"정답":"다시 보기";
    return `<button data-print="${i}" aria-pressed="false">
      <img src="${still(ch)}" alt="" width="960" height="540">
      <span>${two(ch.n)} ${ch.title}</span>
      <i data-correct="${hit}">${word}</i>
    </button>`;
  }).join("");
}
export function show({index,place,stations,answers,chapter}){
  const popup=el("pass"),score=tally(answers),tag=++serial;
  const vintage=score.done?"6개 장면 중 "+score.correct.length+"개 정답":
    score.seen?score.seen+"문제 참여 · "+score.correct.length+"개 정답":"여섯 장면으로 만드는 기념표";
  popup.innerHTML=`<div class="dialog-head"><h3 id="cf-pass-title">한파 극장 기념표</h3>
    <button id="cf-put" aria-label="기념표 닫기" autofocus>${icon("close")}</button></div>
    <div id="cf-print">
      <div id="cf-proof" aria-busy="true"></div>
      <div id="cf-ink">
        <h4>${vintage}</h4>
        <p>사진을 골라 보세요. QR에는 장면과 고른 지점만 담겨요.</p>
        <div id="cf-films" role="group" aria-label="기념표 사진 선택">${tiles(answers)}</div>
        <label id="cf-check" ${score.seen?"":"hidden"}><input type="checkbox" id="cf-points-on" ${score.seen?"checked":""}>그림에 퀴즈 기록 넣기</label>
        <div class="cf-voucher">
          <button id="cf-view">${icon("film")}이 장면 보기</button>
          <button id="cf-save" class="cf-hot" disabled>${icon("save")}PNG 저장</button>
        </div>
        <p id="cf-status" role="status"></p>
      </div>
    </div>`;
  let current=index,render=0,design;
  const proof=el("proof"),pick=el("films"),save=el("save");
  const output=el("status");
  async function preview(i){
    current=i;design=null;save.disabled=true;
    proof.setAttribute("aria-busy","true");
    output.textContent="";const rev=++render;
    const ch=chapters[i];
    const station=stations.find(s=>s.id===(place||ch.id));
    const print=score.seen>0&&el("points-on").checked;
    const source=pick.querySelector('[data-print="'+i+'"] img');
    for(const button of pick.children)button.setAttribute("aria-pressed",String(+button.dataset.print===i));
    let photo=source;
    try{
      await document.fonts.ready;
      await source.decode();
      if(source.hasAttribute("data-unavailable"))photo=null;
    }catch{photo=null}
    if(!popup.open||rev!==render||tag!==serial)return;
    try{
      design=compose(i,place,station,answers,print,photo);
      const {canvas}=design;
      const twoDays=facts(station,ch.hour).map(r=>r.day+"일 기온 "+r.air+", 체감 "+r.perceived).join(". ");
      const summary=ch.title+" · "+station.name+" "+twoDays+(print?". "+vintage:"");
      canvas.setAttribute("role","img");canvas.setAttribute("aria-label",summary);
      proof.replaceChildren(canvas);proof.dataset.route=link(i,place);
      output.textContent=photo?"": "사진을 불러오지 못해 눈꽃으로 꾸몄어요.";
      save.disabled=false;
    }catch{proof.replaceChildren();output.textContent="그림을 만들지 못했습니다. 장면의 공유 링크를 이용해 주세요."}
    proof.setAttribute("aria-busy","false");
  }
  el("put").onclick=()=>popup.close();
  el("view").onclick=()=>{popup.close();chapter(current)};
  el("points-on").onchange=()=>void preview(current);
  pick.onclick=e=>{
    const btn=e.target.closest("button[data-print]");
    if(btn)void preview(+btn.dataset.print);
  };
  save.onclick=async()=>{
    if(!design||save.disabled)return;
    const target=design;
    save.disabled=true;
    try{
      await target.save();
      if(target===design)output.textContent="브라우저에 PNG 저장을 요청했어요.";
    }catch{if(target===design)output.textContent="저장하지 못했어요. 다시 시도해 주세요."}
    finally{if(design===target)save.disabled=false}
  };
  popup.onclose=()=>{
    if(tag===serial&&!popup.open){render++;design=null;popup.replaceChildren()}
  };
  popup.showModal();popup.scrollTop=0;void preview(index);
}
