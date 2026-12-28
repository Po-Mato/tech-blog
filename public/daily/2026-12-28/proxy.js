import {nm,people,voteShare} from "./logic.js?v=47810760375a";
import {esc,icon} from "./design.js?v=dc746c51ce91";

// Only the opening headcount changes. The recorded vote always has its own denominator.
export function attendanceCase(row,forms){
 const {direct,forms:limit}=row.proxy;
 if(!Number.isInteger(forms)||forms<0||forms>limit)return null;
 const count=direct+forms;
 return {count,margin:count-row.q};
}
export function readForms(row,value){
 if(!/^(0|[1-9]\d{0,4})$/.test(value)||!attendanceCase(row,Number(value)))return row.proxy.forms;
 return Number(value);
}
export function formHash(row,n){
 return n===row.proxy.forms?"#proxy":"#proxy?forms="+n;
}
const source=(item,label)=>`<a href="${esc(item.url)}" target="_blank" rel="noreferrer noopener">${esc(item.by)} · ${label} ${icon("out",13)}<span class="sr">새 창</span></a>`;

export function proxyPanel({rows,sources}){
 const row=rows.find(r=>r.proxy);
 const {direct,forms,ref}=row.proxy;
 const {vote,refs}=row.events.find(e=>e.stage==="passed"&&e.vote);
 const opening=direct+forms;
 const subtotal=vote.yes+vote.no+vote.abstain;
 const minimum=row.q-direct;
 const labels=[[0,"위임장 없이"],[minimum-1,"1명 부족"],[minimum,"기준 충족"],[forms,"개회 당시"]];
 return `<details id="proxy">
  <summary><span>광주교대 <b>개회 ${people(opening)}과 투표 ${nm(vote.total)}표</b></span>${icon("down",18)}</summary>
  <div class="proxy-grid">
  <div class="proxy-facts">
   <h3>개회와 표결은 따로 셉니다</h3>
   <p>위임장을 낸 학생은 개회 인원에 포함되며 투표권은 행사할 수 없습니다.</p>
   <dl>
    <div><dt>대면·온라인 참석</dt><dd>${people(direct)}</dd></div>
    <div><dt>위임장</dt><dd>+ ${nm(forms)}건</dd></div>
    <div><dt>개회 인원</dt><dd>${people(opening)}</dd></div>
   </dl>
   <h4>같은 찬성 69표, 비율이 다른 이유</h4>
   <p>찬성·반대·기권을 합친 ${nm(subtotal)}표에 무효 ${nm(vote.invalid)}표까지 더한 값이 이 사이트의 제1호 총투표수입니다.</p>
   <div class="proxy-tally"><span>찬성 ${nm(vote.yes)} + 반대 ${nm(vote.no)} + 기권 ${nm(vote.abstain)} + 무효 ${nm(vote.invalid)}</span><b>총 ${nm(vote.total)}표</b></div>
   <div class="proxy-rates">
     <div><span>무효 포함 · 뉴시스 집계</span><b>${voteShare(vote.yes,vote.total)}</b> <small>찬성 ${nm(vote.yes)}표 ÷ 총 ${nm(vote.total)}표</small></div>
     <div><span>연합뉴스 보도 기준</span><b>${voteShare(vote.yes,subtotal)}</b> <small>찬성 ${people(vote.yes)} ÷ 참여 ${people(subtotal)}</small></div>
   </div>
   <p>두 보도에서 찬성은 같습니다. 연합뉴스의 참여 인원은 찬성·반대·기권을 합한 수와 같습니다. 개회 때의 직접 참석 ${people(direct)}은 별도 시점의 집계입니다.</p>
   <div class="proxy-links">${source(sources[ref],"개회 인원")}${source(sources[refs[1]],"두 안건 가결")}${source(sources[refs[0]],"무효 포함")}${source(sources.gj603,"74명 기준")}</div>
  </div>
  <div class="proxy-lab">
   <h3>위임장이 더 적었다면?</h3>
   <p id="proxy-guide">직접 참석 ${people(direct)}은 그대로 두고 위임장 수만 줄여 보세요. 개회 기준은 ${people(row.q)}입니다.</p>
   <div id="proxy-output" role="status" aria-atomic="true"></div>
   <div class="proxy-scale" aria-hidden="true" style="--direct:${direct/opening*100}%;--goal:${row.q/opening*100}%"><i></i></div>
   <div class="proxy-key" aria-hidden="true"><span>직접 참석</span><span>위임장</span><span>개회 기준</span></div>
   <div class="proxy-range"><label for="proxy-forms">위임장</label><input type="range" min="0" max="${forms}" value="${forms}" step="1" id="proxy-forms" aria-describedby="proxy-guide"><span id="proxy-number" aria-hidden="true"></span></div>
   <div class="college-buttons">${labels.map(([n,label])=>`<button data-forms="${n}">${label}</button>`).join("")}</div>
   <p class="proxy-note">가상 계산은 개회 조건에만 적용합니다. 위임장 수로 찬성표를 추정하지 않습니다.</p>
   <button class="under" id="proxy-link">${icon("link",15)} 이 설정 링크 복사</button>
  </div>
 </div></details>`;
}
export function wireProxy({rows,edition},{jump,copy}){
 const row=rows.find(r=>r.proxy);
 const panel=document.getElementById("proxy");
 const input=panel.querySelector("input");
 const out=panel.querySelector("#proxy-output");
 const presets=panel.querySelectorAll("[data-forms]");
 function location(){
   return panel.open&&window.location.hash.split("?")[0]==="#proxy"?formHash(row,input.valueAsNumber):"";
 }
 function update(){
   const value=input.valueAsNumber;
   const {count,margin}=attendanceCase(row,value);
   const text=margin<0?people(-margin)+" 부족":margin===0?"정족수와 일치":people(margin)+" 초과";
   const desc=value===row.proxy.forms?"개회 당시":"가상 개회 인원";
   out.innerHTML=`<div><span>${desc}</span><strong>${people(count)}</strong></div><b>${text}</b>`;
   out.classList.toggle("short",margin<0);
   panel.querySelector(".proxy-scale").style.setProperty("--forms",value/(row.proxy.direct+row.proxy.forms)*100+"%");
   const label=nm(value)+"건";
   input.setAttribute("aria-valuetext",label);
   panel.querySelector("#proxy-number").textContent=label;
   for(const b of presets)b.setAttribute("aria-pressed",String(value===Number(b.dataset.forms)));
 }
 function move(){
  update();
  const hash=formHash(row,input.valueAsNumber);
  if(window.location.hash!==hash)history.replaceState(null,"",hash);
 }
 input.oninput=move;
 for(const b of presets)b.onclick=()=>{input.value=b.dataset.forms;move();};
 panel.querySelector("#proxy-link").onclick=()=>copy(edition.url+formHash(row,input.valueAsNumber));
 update();
 return {location,open(value){
  input.value=readForms(row,value);
  panel.open=true;update();
  requestAnimationFrame(()=>{jump("proxy");panel.querySelector("summary").focus({preventScroll:true});});
 }};
}
