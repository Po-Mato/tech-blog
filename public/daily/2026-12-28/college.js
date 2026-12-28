// Public KHU International notice, slides 2–6. The denominator for a
// ballot excludes associate members. This only illustrates opening rules.
import {nm,people} from "./logic.js?v=95768e3d3efb";
import {esc,icon} from "./design.js?v=e67d708053a9";

export function review(v,values){
 const {items,min,other}=v.colleges;
 const maxima=[...items.map(item=>item[1]),other];
 if(values.length!==maxima.length||maxima.some((m,i)=>!Number.isSafeInteger(values[i])||values[i]<0||values[i]>m))return null;
 const qualified=items.map(([, ,q],i)=>values[i]>=q);
 const count=qualified.filter(Boolean).length;
 const total=values.reduce((s,n)=>s+n,0);
 return {total,count,qualified,whole:total>=v.q,spread:count>=min,enough:total>=v.q&&count>=min};
}
const scenarios=[
 ["전체만 충족",[500,100,120,200,120,100,60,90,100,25]],
 ["단과대만 충족",[349,70,105,120,202,0,0,0,0,0]],
 ["두 조건 충족",[500,100,120,200,202,100,60,60,60,13]]
];
export function collegePanel({rows,sources}){
 const v=rows.find(r=>r.colleges);
 const c=v.colleges;
 return `<details id="colleges">
 <summary><span>경희대 국제캠퍼스 <b>두 가지 개회 조건</b></span>${icon("down",18)}</summary>
 <div class="college-lab"><div class="college-sample">
 <p>총원이 같아도 단과대별 출석이 다르면 어떻게 될까요? 세 가지 예시를 고르거나 가상의 숫자를 바꿔 보세요.</p>
 <div class="college-buttons">${scenarios.map(([label],i)=>`<button data-preset="${i}" aria-pressed="${i===0}">${label}</button>`).join("")}</div>
 <div id="college-check" role="status" aria-atomic="true"></div>
 <p class="fine">가상 예시입니다. 출석에는 준회원도 포함되므로 표결에 필요한 찬성 수는 여기서 계산하지 않습니다.</p>
 <a class="under" href="${esc(sources["o-khu-global0"].url)}" target="_blank" rel="noopener noreferrer">국제캠퍼스 총학생회 공고 · 2~6장 ${icon("out",14)}<span class="sr">새 창</span></a>
 </div>
 <div class="college-grid">
 <div class="college-head"><span>소속</span><span>가상 출석</span><span>최소 인원</span></div>
 ${[...c.items,["기타 소속",c.other,null]].map(([name,max,target],i)=>`<div class="college-row">
 <label for="college-${i}">${esc(name)}<small>회원 ${people(max)}</small></label>
 <input id="college-${i}" aria-describedby="limit-${i}" value="${scenarios[0][1][i]}" inputmode="numeric" min="0" max="${max}" type="number" step="1" required>
 <span id="limit-${i}">${target?people(target):"전체만"}</span></div>`).join("")}
 <button id="college-back">판정 보기 ${icon("top",15)}</button>
 </div></div></details>`;
}
export function wireColleges(model,jump){
 const v=model.rows.find(r=>r.colleges);
 const panel=document.getElementById("colleges"),out=document.getElementById("college-check");
 const inputs=[...panel.querySelectorAll("input")],buttons=[...panel.querySelectorAll("[data-preset]")];
 function render(){
  const ns=inputs.map(el=>el.valueAsNumber);
  const r=review(v,ns);
  for(const [i,b]of buttons.entries())b.setAttribute("aria-pressed",String(scenarios[i][1].every((n,j)=>n===ns[j])));
  for(const [i,el]of inputs.entries()){
   el.setAttribute("aria-invalid",String(!el.validity.valid));
   el.closest(".college-row").classList.toggle("enough",!!r?.qualified[i]);
  }
  if(!r){out.textContent="각 소속의 회원 수 이하인 0 이상의 정수를 입력하세요.";return;}
  const print=(b,label,n,m)=>`<div><span>${b?icon("check",15):icon("minus",15)} ${label}</span><b>${nm(n)} / 최소 ${nm(m)}</b></div>`;
  out.innerHTML=`<h3>${r.enough?"두 조건 모두 충족":!r.whole&&!r.spread?"두 조건 모두 미달":!r.whole?"전체 출석 미달":"단과대 수 미달"}</h3>
   ${print(r.whole,"전체 인원 (명)",r.total,v.q)}
   ${print(r.spread,"충족 단과대 (곳)",r.count,v.colleges.min)}`;
 }
 buttons.forEach((b,i)=>b.onclick=()=>{
   inputs.forEach((el,j)=>el.value=scenarios[i][1][j]);render();
 });
 for(const el of inputs)el.oninput=render;
 panel.querySelector("#college-back").onclick=()=>{jump("colleges");panel.querySelector("summary").focus({preventScroll:true});};
 render();
 return function open(){
   panel.open=true;requestAnimationFrame(()=>{jump("colleges");panel.querySelector("summary").focus({preventScroll:true});});
 };
}
