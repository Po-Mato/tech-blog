import {fileLimit,loadFile,message,pack} from "./transfer.js";
import {preview,apply,valid,temporary} from "./restore.js";
import {summarize} from "./ledger.js";
import {icon,number} from "./panel.js";

const $=id=>document.getElementById("z-"+id);
const action=(id,text,primary=false)=>`<button id="z-${id}" ${primary?'class="z-main"':""}>${text}</button>`;
const details=`<details><summary>어떤 기록을 옮기나요?</summary>
  <p>비행 최고점과 경로, 도장, 관제탑 항로, 사진의 구도와 점수, 발전소 배분과 받은 편지를 옮길 수 있어요. 미완성 항로와 교대도 담습니다.</p>
  <p>같은 판은 더 좋은 기록을 남겨요. 기기에서 진행하던 퍼즐은 그대로 이어 해요. 비행 횟수는 두 값 중 큰 쪽을 써요. 자유 기록은 이 기기를 우선해 비행 40개, 촬영 구간 24개, 교대 12개까지 남겨요. 도장은 모두 합쳐요.</p>
  <p>열차 답안, 소리, 고른 기체와 도색, 조회수는 옮기지 않아요. 사진은 게임을 재현하는 숫자로만 담아요. 포스터는 별도 이미지예요.</p>
  <p>파일은 이 브라우저에서만 읽어요. 다른 사람에게 보내면 그 사람이 점수와 플레이 경로를 볼 수 있어요.</p>
</details>`;
function home(empty,session){
  return `<p>한파 지도 · 2026년 12월 26일</p>
    ${session?'<p class="z-caution">이 탭을 닫으면 일부 기록이 사라질 수 있어요. 먼저 파일로 저장하세요.</p>':""}
    <div class="z-choose">
      <div><b>${icon("save")}이 기기에서 내보내기</b>
      <p>${empty?"저장할 기록이 아직 없어요. 게임을 시작한 뒤 다시 열어 보세요.":"파일을 저장하고 이어 할 기기로 직접 옮겨 주세요."}</p>
      <button id="z-save" ${empty?"disabled":""}>기록 파일 저장</button></div>
      <div><b>${icon("swap")}이 기기에 가져오기</b>
      <p>옮겨 온 기록과 이 기기 기록을 먼저 비교해요. 합치려면 한 번 더 확인해요.</p>
      ${action("choose","파일 불러오기",true)}</div>
    </div>
    <p class="z-minor">JSON · ${fileLimit/1024}KB 이하 · 서버로 보내지 않아요.</p>
    ${details}`;
}
const fields=[
  ["flight","비행 기록"],["flights","비행 횟수"],["stamps","관측소 도장"],["hours","비행 시간대"],
  ["tower","관제탑 성공"],["plans","보관 항로"],["hearth","교대 성공"],["drafts","진행 중 교대"],["aerial","사진"]
];
function changed({added,current,combined}){
  const updates=[["flight","비행"],["tower","관제탑"],["hearth","발전소"],["aerial","사진"]]
    .map(([k,title])=>[title,added[k]-(combined[k]-current[k])]).filter(([,n])=>n>0);
  if(updates.length)return "이미 있던 기록 중 "+updates.map(([title,n])=>title+" "+n+"건").join(", ")+"의 최고 기록도 바뀌어요.";
  if(combined.drafts>current.drafts||combined.plans>current.plans)return "옮긴 항로나 교대는 각 게임에서 이어 할 수 있어요.";
  return "같은 관측소의 도장과 중복된 기록은 한 번만 세요.";
}
function skipped(omit){
  const list=Object.entries({flight:"비행",hearth:"교대",aerial:"촬영 구간"})
    .filter(([id])=>omit[id]).map(([id,name])=>name+" "+omit[id]+"개");
  return list.length?`<p class="z-caution">이 기기에 자유 기록을 보관할 자리가 부족해 파일의 ${list.join(", ")}를 건너뛰어요. 도장은 모두 합쳐요.</p>`:"";
}
const date=value=>new Intl.DateTimeFormat("ko-KR",{year:"numeric",month:"numeric",day:"numeric",
  hour:"2-digit",minute:"2-digit",hourCycle:"h23",timeZone:"Asia/Seoul"}).format(new Date(value));
function planTable(plan){
  const {current,file,combined}=plan;
  const lines=fields.map(([k,name])=>{
    const changed=current[k]!==combined[k];
    return `<tr><th scope="row">${name}</th><td>${number(current[k])}</td><td>${number(file[k])}</td>
      <td${changed?' class="z-increase"':""}>${number(combined[k])}</td></tr>`;
  });
  return `<table><caption>자유 모드 포함 · 파일을 저장한 시각<br>${date(plan.created)} (한국 시간)</caption>
    <thead><tr><th scope="col">기록</th><th scope="col">이 기기</th><th scope="col">파일</th><th scope="col">합친 뒤</th></tr></thead>
    <tbody>${lines.join("")}</tbody></table>`;
}
function proposal(plan){
  const any=plan.changed.length>0;
  return `<p>${any?"더 좋은 점수와 이 기기에서 진행 중인 퍼즐을 남겨요. 아직 바뀐 기록은 없어요.":"이 파일에서 더 합칠 기록이 없어요. 이 기기의 기록은 그대로예요."}</p>
    ${planTable(plan)}
    ${any?`<p id="z-changes">${changed(plan)}</p>`:""}
    ${skipped(plan.skipped)}
    <div class="z-actions">
      ${action("cancel",any?"취소":"닫기")}
      ${any?action(plan.disk?"apply":"memory",plan.disk?"기록 합치기":"이 탭에만 합치기",true):action("again","다른 파일 선택",true)}
    </div>
    ${any&&!plan.disk?'<p class="z-caution">기기 저장이 차단됐어요. 이 탭에서만 쓸 수 있고 새로고침하면 사라져요.</p>':""}`;
}
function download({name,encoded}){
  const file=new Blob([encoded],{type:"application/json"});
  const url=URL.createObjectURL(file);
  const link=document.createElement("a");
  try{
    link.href=url;link.download=name;
    document.body.append(link);link.click();
  }finally{
    link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
}
export function transfer(shelf,refresh){
  const modal=$("dialog"),body=$("content"),input=$("file"),alert=$("feedback");
  let task=0,plan=null,pending=false;
  function notice(text="",error=false){
    alert.dataset.error=String(error);
    alert.textContent=text;
    if(text&&alert.getBoundingClientRect().bottom>modal.getBoundingClientRect().bottom){
      alert.scrollIntoView({block:"nearest",behavior:"instant"});
    }
  }
  function page(title,html,start){
    pending=false;
    notice();
    body.innerHTML=html;
    $("dialog-title").textContent=title;
    modal.dataset.step=start;
    if(!modal.open)modal.showModal();
    modal.scrollTop=0;
    $("dialog-title").focus({preventScroll:true});
  }
  function open(){
    ++task;plan=null;
    const counts=summarize(shelf.read(),shelf.stations);
    page("기록 옮기기",home(!Object.values(counts).some(Boolean),temporary(shelf)),"choose");
  }
  function stop(){
    ++task;pending=false;plan=null;
    input.value="";
    if(modal.open)modal.close();
  }
  const current=id=>id===task&&modal.open&&document.body.dataset.page==="locker";
  function limit(t){
    pending=true;
    for(const b of body.querySelectorAll("button"))b.disabled=true;
    notice(t);
  }
  async function save(){
    const id=++task;
    limit("파일을 만들고 있어요.");
    try{
      const result=await pack(shelf.read(),shelf);
      if(!current(id))return;
      download(result);
      notice("기록 파일을 만들었어요. 다운로드한 JSON 파일을 확인하세요.");
    }catch(err){if(current(id))notice(message(err,"save"),true)}
    finally{
      if(current(id)){
        pending=false;
        for(const b of body.querySelectorAll("button"))b.disabled=false;
        $("save")?.focus({preventScroll:true});
      }
    }
  }
  async function read(file){
    if(!file||pending||!modal.open)return;
    const id=++task;plan=null;
    limit("기록을 확인하고 있어요.");
    try{
      const next=await loadFile(file,shelf);
      if(!current(id))return;
      plan=preview(shelf,next);
      page("합치기 미리보기",proposal(plan),"preview");
    }catch(err){
      if(!current(id))return;
      open();
      notice(message(err),true);
      $("choose").focus({preventScroll:true});
    }
  }
  function confirm(memory){
    if(!plan)return;
    try{
      if(!apply(shelf,plan,{memory}))return;
    }catch(err){
      if(err?.code==="write"&&!memory&&valid(shelf,plan)){
        page("저장 공간 확인",`<p>${message(err)}</p>
          <p>기기 기록은 바뀌지 않았어요. 이 탭에서만 합치면 새로고침하거나 탭을 닫을 때 사라질 수 있어요.</p>
          <div class="z-actions">${action("cancel","취소")}${action("memory","이 탭에만 합치기",true)}</div>`,"limited");
      }else{
        open();
        notice(message(err,"write"),true);
        refresh();
      }
      return;
    }
    const skip=skipped(plan.skipped);
    plan=null;
    const stats=refresh();
    page(memory?"이 탭에 합쳤어요":"기록을 합쳤어요",`
      <p id="z-result">미션 ${stats.count}개 완료 · 관측소 도장 ${stats.stamps.places}개</p>
      <p>${memory?"창을 닫거나 새로고침하기 전에 합친 기록을 파일로 저장해 두세요.":"이 브라우저에서 게임을 이어 할 수 있어요."}</p>
      ${skip}<div class="z-actions">${action("done","내 기록 보기",true)}</div>`,"done");
  }
  const handlers={
    save,apply:()=>confirm(false),memory:()=>confirm(true),
    choose:()=>input.click(),again:()=>input.click(),cancel:stop,done:stop
  };
  body.addEventListener("click",event=>{
    const b=event.target.closest("button");
    if(b&&!pending)handlers[b.id.slice(2)]?.();
  });
  input.onchange=()=>{
    const file=input.files?.[0];input.value="";
    void read(file);
  };
  modal.addEventListener("close",()=>{if(!modal.open)stop()});
  return {open,stop};
}
