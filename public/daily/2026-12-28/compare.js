import {displayName,people,calc,quorum,ruleText,nm} from "./logic.js?v=95768e3d3efb";
import {esc,icon,privateSource} from "./design.js?v=e67d708053a9";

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
     v.proxy?"위임장은 개회 인원에만 더합니다. 위임장 수를 알아야 직접 참석 인원을 구분할 수 있습니다.":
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
   ${v.disputed?`<button data-action="basis" data-id="${v.id}">출처별 숫자 ${icon("down",14)}</button>`:""}
   ${v.proxy?`<button data-action="proxy">위임장 수 바꾸기 ${icon("down",13)}</button>`:""}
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

// Values are transcribed separately so a corrected caption never silently
// replaces the numbers a reader saw. These are not inputs to calc().
export const variants={
 cup:["소집 공고와 현장 보도",[
   [641,"총학생회 공고","재적생의 6분의 1 이상","o-busan-catholic0"],
   [637,"뉴스1","22시 30분 기준 참석 328명","bus2315"],
   [637,"뉴스1","22시 54분 기준 참석 301명","bus2324"]
 ]],
 kwangwoon:["공고와 중계",[
   [770,"총학생회 공고","재학생 7,693명의 10분의 1 이상","o-kwangwoon0"],
   [767,"대학 방송","18시 28분 개회 선언 자막","kwuniv"]
 ]],
 daegu:["공고와 중계",[
   [1463,"총학생회 안내","재학생 14,627명의 10분의 1 이상","o-daegu1"],
   [1433,"학생총회 방송","18시 31분 재석 173명과 함께 표시","dulive"]
 ]],
 sku:["같은 공고 안의 차이",[
   [1600,"총학생회 공고","본문의 개회 인원","o-skuniv0"],
   [1601,"비율로 계산","재학생 4,801명의 3분의 1을 올림","o-skuniv0"]
 ]],
 hufs:["공고와 중계",[
   [425,"총학생회 공고","정회원 15분의 1 이상","o-hufs-global0"],
   [430,"외대교육방송","14시 5분에 확인한 자유발언 자막","fbs28"],
   [431,"외대교육방송","18시 31분에 확인한 정회 이후 자막","fbs28"]
 ]],
 mju:["총학생회 안내와 시각별 자막",[
   [1050,"총학생회 안내","29일 0시 30분 재적 5,247명 · 출석의원 1,149명과 현재 의원 1,139명","mju054"],
   [1045,"총학생회 안내","28일 18시 30분 재적 5,221명","igmju1830"],
   [1042,"명지대 방송","14시 기준 정족수","mbs28"],
   [1034,"명지대 방송","14시 30분 기준 정족수","mbs28"],
   [1044,"명지대 방송","16시 기준 정족수","mbs28"],
   [1044,"뉴스1","17시 기준 정족수","gyn1"],
   [1046,"명지대 방송","19시 30분부터 21시 사이 정족수","mbs28"],
   [1047,"명지대 방송","21시 30분 기준 정족수","mbs28"],
   [1048,"명지대 방송","22시 30분 자막 · 출석의원 932명","mbs28"],
   [1049,"명지대 방송","23시·23시 30분 자막 · 출석의원 987명에서 1,044명으로 변경","mbs28"],
   [1050,"명지대 방송","29일 0시 46분 화면 · 출석의원 1,126명과 현재 의원 1,007명","mbs28"]
 ]],
 chosun:["공고와 현장 보도",[
   [1687,"총학생회 안내","개회 정족수","o-chosun1"],
   [1678,"천지일보","1·8극장 현장 보도","cjcho1526"],
   [1687,"조선대 방송","16시 13분에 확인한 자막","cueb28"],
   [1687,"천지일보","23시 1분 후속 보도","cjcs23"]
 ]]
};

export function standardPanel({rows,sources}){
 const cases=rows.filter(v=>v.day===28&&v.disputed).sort((a,b)=>displayName(a).localeCompare(displayName(b),"ko"));
 const topic=v=>{
   const [why,items]=variants[v.id],nums=items.map(([n])=>n);
   const spread=Math.max(...nums)-Math.min(...nums);
   const name=esc(displayName(v));
   const row=([n,from,detail,key])=>{
     const source=sources[key];
     if(source.privateAt)return `<li><strong>${people(n)}</strong><div>${privateSource(source)}<span>${esc(detail)}</span></div></li>`;
     return `<li><strong>${people(n)}</strong><div><a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer" title="${esc(source.title)}">${esc(from)} ${icon("out",14)}<span class="sr"> ${name} ${people(n)}의 근거 · 새 창</span></a>
     <span>${esc(detail)}</span></div></li>`;
   };
   return `<article id="basis-${v.id}" class="basis-card" tabindex="-1" aria-label="${name} 개회 기준 대조">
    <div><h3>${name}</h3><span>${people(spread)} 차이</span></div>
    <p>${esc(why)}</p><ul>${items.map(row).join("")}</ul>
    <div class="basis-actions"><button data-action="open" data-id="${v.id}">학교 기록 ${icon("out",14)}</button>
    <button data-action="basis-link" data-id="${v.id}" aria-label="${name} 기준 비교 링크 복사">${icon("link",15)}링크 복사</button></div>
   </article>`;
 };
 return `<details id="basis">
 <summary><span>개회 기준이 왜 다를까요? <b>${cases.length}곳의 출처 대조</b></span>${icon("down",18)}</summary>
 <p>한 학교에서도 공고·보도·방송에 나온 숫자가 다를 수 있습니다. 차이는 가장 큰 값과 작은 값의 간격입니다. 각 출처를 눌러 원문을 확인하세요.</p>
 <p>표기가 엇갈린 곳은 자동 계산을 보류합니다. 개회 선언과 표결은 별도로 확인해 학교 기록에 남깁니다.</p>
 <div class="basis-matrix">${cases.map(topic).join("")}</div>
 <button data-action="collapse-basis">대조표 접기 ${icon("top",15)}</button>
 </details>`;
}
