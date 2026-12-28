import {displayName,people,calc,quorum,ruleText,nm} from "./logic.js?v=a4f192a8cdbd";
import {esc,icon} from "./design.js?v=0242dd75d3e4";

export function startCompare(list,jump){
 const $=sel=>document.querySelector(sel);
 const input=$("#attend"),slider=$("#slider");
 const defaults=["kaist","gangneung"];
 let ids=defaults.slice(),n=510,step=0;
 const selectOptions=[...list].sort((a,b)=>displayName(a).localeCompare(displayName(b),"ko")).map(v=>`<option value="${v.id}">${esc(displayName(v))}</option>`).join("");
 const byId=id=>list.find(v=>v.id===id);
 function build(){
  $("#pair").innerHTML=[0,1].map(i=>`<div class="comparison">
    <select aria-label="비교할 ${i?"두":"첫"} 번째 학교" id="school-${i}">${selectOptions}</select>
    <div id="result-${i}"></div></div>`).join("");
  ids.forEach((id,i)=>{
    const el=$("#school-"+i);el.value=id;
    el.onchange=()=>{
     if(el.value===ids[1-i])ids[1-i]=ids[i];
     ids[i]=el.value;$("#school-"+(1-i)).value=ids[1-i];
     update();
    };
  });
  update();
 }
 function result(v,max){
   const {need,gap,minYes,outside}=calc(v,n);
   const thresholds=v.disputed?[]:[v.q,v.voteFloor].filter(a=>a!=null);
   const title=need==null?"판정 보류":need?people(need)+" 부족":v.colleges?"전체 인원 기준 충족":"개회 인원 충족";
   const text=outside?"공고상 전체 인원 "+people(v.base)+"보다 큽니다.":typeof v.disputed==="string"?v.disputed:v.disputed?"공고에 적힌 인원과 비율 계산이 한 명 달라 판정을 보류합니다.":need==null?v.choice?"회칙 적용 조건을 확인해야 합니다.":"고정 인원을 확인할 수 없습니다.":
     v.colleges?"전체 "+people(v.q)+"와 별개로 9개 단과대 중 5곳이 기준을 충족해야 합니다. 준회원은 의결권이 없습니다.":
     need?"개회하려면 "+people(v.q)+" 이상 필요합니다.":
     gap?"의결 기준까지 출석 "+people(gap)+"이 더 필요합니다.":
     v.consult?"학생 의견 수렴 절차입니다.":minYes==null?"최소 찬성 수는 원문에서 확인하세요.":"가결에 필요한 찬성은 최소 "+people(minYes)+"입니다.";
   const percent=a=>Math.min(100,100*a/max)+"%";
   const meter=thresholds.length?`<div class="measure" aria-hidden="true"><div style="width:${percent(n)}"></div>${thresholds.map(t=>`<i style="left:${percent(t)}"></i>`).join("")}</div>`:"";
   return {title,text,html:`<div class="verdict ${need===0&&!v.colleges?"met":""}"><h3>${title}</h3><p>${text}</p></div>
   ${meter}
   <dl><div><dt>개회 출석</dt><dd>${quorum(v)}</dd></div>
   ${v.voteFloor?`<div><dt>의결 출석</dt><dd>${people(v.voteFloor)}</dd></div>`:""}
   <div><dt>찬성 요건</dt><dd>${v.consult?"의견 수렴":ruleText(v)}</dd></div></dl>
   <div class="toolrow">${thresholds.map(t=>`<button data-n="${t}">${people(t)} 대입</button>`).join("")}
   ${v.colleges?`<button data-colleges>단과대별 실험 ${icon("down",13)}</button>`:""}<button data-action="open" data-id="${v.id}">공고 ${icon("out",13)}</button></div>`};
 }
 function update(){
   const pair=ids.map(byId);
   const max=Math.max(100,n,...pair.flatMap(v=>[v.q??0,v.voteFloor??0]));
   const summary=pair.map((v,i)=>{
     const r=result(v,max*1.12);
     $("#result-"+i).innerHTML=r.html;
     return displayName(v)+" "+r.title+". "+r.text;
   });
   $("#formula").textContent=nm(n)+"명 전원에게 의결권이 있다고 가정 · 출석 과반수는 "+people(Math.floor(n/2)+1)+", 3분의 2 이상은 "+people(Math.ceil(n*2/3))+"부터입니다.";
   if(!n)$("#formula").textContent="출석이 0명이면 개회 여부를 먼저 확인해야 합니다.";
   const hidden=document.createElement("span");hidden.className="sr";hidden.textContent=" "+summary.join(". ");$("#formula").append(hidden);
   input.value=n;slider.max=Math.max(n,4000);slider.value=n;
   document.querySelectorAll("[data-delta]").forEach(b=>b.disabled=n+Number(b.dataset.delta)<0||n+Number(b.dataset.delta)>99999);
 }
 function set(value){
   n=Math.min(99999,Math.max(0,Math.trunc(value)||0));
   update();
 }
 slider.oninput=()=>set(slider.valueAsNumber);
 input.oninput=()=>{if(input.value!==""&&input.validity.valid)set(input.valueAsNumber);};
 input.onchange=()=>set(input.valueAsNumber);
 $("#compare").addEventListener("click",ev=>{
   const b=ev.target.closest("button");if(!b)return;
   if(b.hasAttribute("data-colleges")){
      $("#colleges").open=true;jump("colleges");$("#colleges summary").focus({preventScroll:true});
   }
   if(b.dataset.delta)set(n+Number(b.dataset.delta));
   if(b.dataset.n){
     const area=b.closest(".comparison");set(b.dataset.n);
     area.querySelector('[data-n="'+b.dataset.n+'"]').focus({preventScroll:true});
   }
   if(b.id==="restore"){ids=defaults.slice();step=0;n=510;build();}
 });
 build();
 return id=>{
   if(!ids.includes(id)){ids[step]=id;step=1-step;build();}
   jump("compare");
 };
}
