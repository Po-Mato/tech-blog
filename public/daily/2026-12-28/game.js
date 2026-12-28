import {icon,sourceList,esc} from "./design.js?v=dadbb86dd923";
import {displayName} from "./logic.js?v=95768e3d3efb";

// A puzzle is about reading one specific source. No points depend on a
// reader's position on an agenda, or on guessing an eventual result.
export const puzzles=[
 ["knut","날짜선","27일 19시 소집. 23시 45분께 개회. 28일 0시 45분께 첫 안건 가결.","표결을 어느 날짜에 실을까요?",
  "27일 소집, 28일 첫 안건 가결","27일 소집과 동시에 안건 가결","28일 저녁 소집해 첫 안건 가결",
  "총회를 소집한 날짜와 결정이 나온 날짜가 다릅니다. 시간표의 0시 45분은 연합뉴스 보도 기준입니다.","ut nu"],
 ["knut","개표표","투표 429명. 찬성 406명, 반대 0명, 기권 23명.","숫자가 빠지지 않은 제목은?",
  "찬성 406명, 반대 없이 기권 23명","투표자 429명 만장일치로 찬성","총 406명 표결, 기권 없이 전원 찬성",
  "406과 23을 더하면 429입니다. 반대표가 없어도 기권이 있으면 전원 찬성으로 쓸 수 없습니다.","ut nu"],
 ["kaist","이중 기준","개회 정족수 510명. 의결 시에는 638명 이상 출석과 출석 과반수 찬성 필요.","가상으로 600명이 참석했다면?",
  "개회 기준 충족, 의결에는 출석 38명 부족","개회 인원이 38명 부족해 시작 불가","개회하고 301명 찬성이면 바로 가결",
  "개회와 의결에 서로 다른 출석 기준이 있습니다. 회의 시작이 가능해도 638명을 채워야 의결할 수 있습니다.","o-kaist0 ka"],
 ["kaist","과반수","의결에는 출석 회원 과반수의 찬성이 필요합니다. 가상의 출석 인원은 638명입니다.","필요한 최소 찬성 인원은?",
  "320명 이상 찬성","319명 이상 찬성","510명 이상 찬성",
  "과반수는 절반을 넘어야 합니다. 638명의 절반이 정확히 319명이므로 한 명을 더합니다.","o-kaist0"],
 ["hufs","표결 주체","22일 확대운영위원회에서 총회 소집 요구에 45표 찬성. 28일 글로벌캠퍼스 총회 소집.","45표가 가리키는 것은?",
  "확대운영위원회의 총회 소집 요구","글로벌캠퍼스 학생총회의 최종 의결","서울캠퍼스 학생총회의 최종 의결",
  "절차와 참여 주체가 다릅니다. 총회를 열자는 요구에 찬성한 표를 본회의 결과에 더할 수 없습니다.","o-hufs-global1 o-hufs-global0"],
 ["samcheok","의결 효력","삼척과 도계가 공동 진행. 이번 표결은 학생들의 의견 수렴 절차이며 이후 절차는 별도로 진행.","공고에 맞는 표현은?",
  "삼척·도계 공동 총회에서 학생 의견 수렴","양 캠퍼스가 각각 최종 의결 완료","강원대 전체 캠퍼스가 한 자리에서 결정",
  "한 번의 공동 총회입니다. 의견 수렴 절차라고 밝힌 경우 정식 의결로 집계하지 않습니다.","o-kangwon-samcheok0 o-kangwon-samcheok1"],
 ["deu","정정 공고","정정 안내에 야외음악당으로 장소 변경. 기준 인원 13,526명의 4분의 1 이상 참석 필요.","고쳐 쓴 개회 기준은?",
  "야외음악당, 최소 3,382명","야외음악당, 최소 3,381명","야외음악당, 최소 1,353명",
  "13,526을 4로 나누면 3,381.5입니다. 정족수는 적어도 그 수 이상이어야 하므로 다음 정수까지 올립니다.","o-dongeui1 o-dongeui0"],
 ["sku","입장 시간","소집 연서명 874명. 공고상 개회에 1,600명 필요. 18시부터 입장 시작.","18시의 뜻은?",
  "학생들의 입장 시작 예정 시각","874명이 출석해 개회한 시각","1,600명의 표결이 끝난 시각",
  "입장, 출석 확인, 개회와 표결은 순서가 다른 일입니다. 연서명과 개회 정족수도 따로 읽습니다.","o-skuniv0"],
 ["knu","사전 신청","27일 사전 신청은 4,000명에 도달. 당일 정족수 2,000명.","이 자료만으로 확인되는 내용은?",
  "사전 신청은 개회 기준의 두 배","당일 현장에 4,000명 출석 확인","2,000명이 안건에 찬성",
  "사전 신청자 수는 참석 의향입니다. 당일 실제로 출석했는지와 무엇에 투표했는지는 다른 자료로 확인해야 합니다.","maeil o-knu0"],
 ["inu","연서명","23일 총회 소집 요구 연서에 참여한 사람은 1,021명. 개회에 필요한 참석 인원은 1,000명.","1,021명은 무엇을 뜻하나요?",
  "총회 소집을 요청한 연서 참여자","총회 참석을 확인한 입장자","안건 표결에 참여한 투표자",
  "서명은 총회를 소집하는 절차입니다. 서명과 출석은 각각 확인합니다.","o-inu0 o-inu1"],
 ["khu","시간표","국제캠퍼스에서 16시부터 입장과 출석 등록. 공고상 소집 시각은 18시. 서울은 별도 개최.","시간표에 넣을 문장은?",
  "국제캠퍼스 16시 입장, 18시 소집","서울·국제캠퍼스 16시 동시 개회","국제캠퍼스 18시 표결 완료",
  "입장 시각과 소집 시각을 구분하고 학교 이름이 같더라도 캠퍼스를 확인합니다.","o-khu-global0 o-khu-global1"],
 ["smuseoul","장소 변경","서울캠퍼스 총회는 테니스장에서 체육관으로 변경. 비대면 병행. 천안은 별도 공고.","마지막 공고에 맞는 교정은?",
  "서울 체육관, 온라인 병행","서울 테니스장, 대면만 진행","서울·천안 모두 같은 체육관",
  "첫 공고를 정정한 자료가 있으면 적용 범위와 날짜를 다시 확인합니다.","o-smu-seoul1 o-smu-seoul0"],
 ["dhu","조건부 기준","규정 개정 여부에 따라 기존 3,606명 또는 개정 시 722명이 기준. 어느 규정이 적용되는지 아직 확인 전인 상황.","확인 전의 정족수 표기는?",
  "두 기준과 적용 조건을 함께 명시","더 낮은 722명만 확정해 표기","두 인원을 합쳐 4,328명으로 표기",
  "서로 다른 가정의 수치는 합산하거나 편의에 따라 고르지 않습니다. 적용 규정을 확인할 때까지 조건을 보존합니다.","o-dhu1 o-dhu0"],
 ["gangneung","의결 조건","477명부터 개회. 의결에는 출석 회원 3분의 2 이상 찬성이 필요. 가상의 출석 인원은 480명입니다.","필요한 최소 찬성 수는?",
  "320명","241명","318명",
  "이 기준의 분모는 실제 출석 인원입니다. 480명의 3분의 2는 320명입니다. 최소 개회 기준 477명을 분모로 쓰지 않습니다.","o-kangwon-gangneung0"],
 ["ginue","올림 처리","28일 입장 공지의 재학생은 2,238명. 5분의 1 이상 출석이 필요합니다. 정오 사전 조사 참여는 310명.","개회 가능한 최소 출석 인원은?",
  "448명","449명","310명",
  "2,238명의 5분의 1은 447.6명이므로 최소 448명입니다. 정오 공지의 449명은 28일 입장 안내로 바뀌었습니다.","giu28 giu12"],
 ["knue","참석 방식","공고에서 비대면 참여는 사전 신청자로 한정. 전체 학우 6분의 1인 372명 이상 참석 필요.","공고에 맞는 설명은?",
  "사전 신청자의 비대면 참여를 포함","개회 인원은 현장 참석자만 집계","사전 신청 없이도 전원 온라인 참석",
  "참석 형식과 등록 조건은 별도입니다. 공고는 비대면 참여가 가능한 범위를 제한했습니다.","o-knue2 o-knue0"],
 ["mokpo","시점 확인","13시 소집, 13시 1분 출석 20명. 개회 기준 522명. 당시 자유발언 진행 중.","13시 1분에 근거를 두고 쓸 수 있는 문장은?",
  "소집 직후 20명 출석, 개회 전 자유발언","표결 결과 찬성 20명으로 부결","최종 출석 20명으로 총회 무산",
  "출석은 특정 시점에 관측한 수치입니다. 뒤의 개회 여부와 표결 수는 추가 근거로 따로 확인합니다.","mp20"],
 ["chosun","사전 조사","27일 15시 기준 사전 조사에서 529명이 참석 의향을 밝혔습니다. 소집은 28일 15시입니다.","529명의 의미를 정확히 전한 문장은?",
  "총회 하루 전까지 529명이 참여 의사 표시","총회 개회 시점의 현장 인원은 529명","529명이 규탄 안건에 찬성표를 행사",
  "참여 의향은 출석과 투표와는 따로 집계합니다. 조사가 이뤄진 시점도 함께 쓰는 편이 명확합니다.","midgj"],
 ["smucheonan","캠퍼스 대조","서울과 천안 모두 18시 30분 소집. 후속 행동을 맡길 대상은 서울 공고에 차기 중앙운영위원회, 천안 공고에 총학생회로 적혀 있습니다.","천안 공고의 두 번째 안건을 고르세요.",
  "후속 행동을 총학생회에 맡길지 결정","후속 행동을 차기 중앙운영위원회에 위임","두 캠퍼스 총회를 한 곳에서 열지 논의",
  "시각과 학교가 같아도 두 캠퍼스의 공고는 다릅니다. 천안과 서울의 자료를 한 번씩 확인해 보세요.","o-smu-cheonan0 o-smu-seoul0"],
 ["inu","안건 묶음","1·2호는 탄핵소추 관련 결의와 후속 대응, 3·4호는 교원 임용 관련 결의와 요구안입니다.","안건 구성을 어떻게 전할까요?",
  "탄핵소추 관련 두 건과 교원 임용 관련 두 건","단일 결의에 네 차례 연속 투표","네 가지 안건 모두가 탄핵소추 관련 결의",
  "학교가 발표한 의사일정에서 안건을 하나씩 구분합니다. 같은 총회에서도 안건마다 심의와 결론이 달라질 수 있습니다.","o-inu1 o-inu0"],
 ["koreatech","위임 범위","총회 공고에서 의결 이후의 후속 조치 권한을 총학생회 및 중앙운영위원회에 맡길지 묻습니다.","공고의 범위를 그대로 살린 제목은?",
  "총학생회와 중앙운영위원회에 위임 여부 논의","학생회장 한 명에게 모든 권한 위임 확정","중앙운영위원회가 총회를 대신해 모든 안건 결정",
  "위임의 대상과 맡기는 권한, 그리고 확정됐는지를 구분합니다. 여기서 근거는 안건을 소개한 공고입니다.","o-koreatech0"],
 ["syu","권한 확인","공고에는 학생총회에 한시적으로 심의·의결 권한을 줄지 정하는 의안이 다른 안건과 함께 적혀 있습니다.","한시적이라는 조건을 보존한 문장은?",
  "총회 권한을 한시적으로 부여할지 논의","총회의 영구적인 권한 확대 이미 확정","한시적 의결권을 모든 대학에 일괄 적용",
  "한시적으로 권한을 부여할지 묻는 안건이 있다는 사실만 확인했습니다. 적용 기간과 적용 대상을 넓혀 쓰지 않습니다.","o-syu0"],
 ["knu","두 결의","첫 안건은 탄핵소추에 관해, 둘째는 학생들의 자주적인 의사표명에 대한 왜곡과 정치적 이용에 관해 묻습니다.","두 번째 안건을 무엇으로 요약할까요?",
  "학생 의사표명 왜곡과 정치적 이용에 관한 결의","첫 안건의 찬반 결과를 한 번 더 집계","다른 대학 회의에 대응 권한을 위임",
  "여러 대학에 있는 위임 안건을 다른 공고에 그대로 적용할 수 없습니다. 각 대학의 상정 안건을 확인합니다.","o-knu0 o-knu1"],
 ["daegu","작성·발표 권한","두 번째 안건은 시국선언문 작성과 발표 권한을 운영위원회에 맡길지 묻습니다.","공고로 확인한 사실은?",
  "작성과 발표 권한의 위임 여부가 안건에 포함","공고와 함께 시국선언문 발표도 완료","총학생회가 전체 대학의 선언문을 일괄 작성",
  "작성과 발표를 맡길지 논의한다는 공고만으로 실제 발표가 있었다고 할 수 없습니다. 발표가 이뤄졌는지는 별도 자료가 필요합니다.","o-daegu1"]
];
export const checkRound=s=>s&&Array.isArray(s.ids)&&s.ids.length>0&&s.ids.length<=puzzles.length&&
  new Set(s.ids).size===s.ids.length&&s.ids.every(i=>Number.isInteger(i)&&i>=0&&i<puzzles.length)&&
  Array.isArray(s.order)&&s.order.length===s.ids.length&&s.order.every(a=>Array.isArray(a)&&a.length===3&&[0,1,2].every(n=>a.includes(n)))&&
  Array.isArray(s.answers)&&s.answers.every(n=>[0,1,2].includes(n))&&Number.isInteger(s.i)&&s.i>=0&&s.i<=s.ids.length&&
  s.i<=s.answers.length&&s.answers.length<=Math.min(s.i+1,s.ids.length);
function shuffle(list){
 const work=list.slice();
 for(let i=list.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [work[i],work[j]]=[work[j],work[i]];
 }
 return work;
}
function begin(pool){
 const ids=pool||shuffle(puzzles.map((_,i)=>i)).slice(0,6);
 return {ids,answers:[],i:0,order:ids.map(()=>shuffle([0,1,2]))};
}
export function startGame(el,{rows,sources},storage){
 let s=storage.get("desk3");
 if(!checkRound(s))s=begin();
 const write=()=>storage.set("desk3",s);
 function render(focus){
   const {ids,i,answers,order}=s;
   const score=answers.filter(n=>n===0).length,done=i===ids.length;
   const progress=ids.map((id,j)=>`<i class="${j===i?"here":j>=answers.length?"blank":answers[j]===0?"good":"error"}"></i>`).join("");
   const header=`<div class="game-bar"><span>제 ${String(Math.min(ids.length,i+1)).padStart(2,"0")} 면 / ${ids.length}</span><div class="trail">${progress}</div><span>정확 <strong>${score}</strong></span></div>`;
   if(done){
    const wrong=ids.filter((id,j)=>answers[j]!==0);
    el.innerHTML=header+`<div class="finale"><div class="label">편집 마감</div><h3 tabindex="-1">${wrong.length?wrong.length+"건 다시 읽기":"모든 문장을 바로잡았습니다"}</h3><p>총 ${ids.length}문제 중 ${score}문제를 맞혔습니다.</p>
    <div class="toolrow">${wrong.length?'<button data-game="retry">틀린 문장만 다시 풀기</button>':""}<button data-game="new">새 여섯 문제 ${icon("repeat",15)}</button><button data-game="all">전체 ${puzzles.length}문제</button>
     <button data-action="page" data-id="${[...new Set(ids.map(j=>puzzles[j][0]))].slice(0,3).join(",")}">${icon("page",16)}교열한 학교로 1면 만들기</button></div>
    <ul>${ids.map((id,j)=>`<li>${answers[j]===0?icon("check"):icon("pencil")}<span>${esc(puzzles[id][4])}</span><button data-action="open" data-id="${puzzles[id][0]}">근거 ${icon("out",13)}</button></li>`).join("")}</ul></div>`;
   }else{
    const p=puzzles[ids[i]];
    const v=rows.find(v=>v.id===p[0]),answered=answers.length>i;
    el.innerHTML=header+`<div class="game-body">
    <div class="memo"><div class="label">${icon("pencil",16)}취재 수첩 · ${esc(p[1])}</div><h3>${esc(displayName(v))}</h3><p>${esc(p[2])}</p>${sourceList(p[8].split(" "),sources)}</div>
    <div class="choices" data-nosnippet><h3 tabindex="-1">${esc(p[3])}</h3>
    <p class="warning">오류가 섞인 보기 세 개 중 하나를 고르세요.</p>
    ${order[i].map((id,j)=>`<button data-choice="${id}" ${answered?"disabled":""} class="${answered?id===0?"correct":answers[i]===id?"incorrect":"":""}"><i>${String.fromCharCode(65+j)}</i>${esc(p[4+id])}${answered&&id===0?icon("check",18):""}</button>`).join("")}
    </div></div>
    ${answered?`<div class="explain"><div><h4 tabindex="-1">${answers[i]===0?"정확합니다.":"여기를 고쳐 주세요."} <span>${esc(p[4])}</span></h4><p>${esc(p[7])}</p></div><button class="solid" data-game="next">${i===ids.length-1?"결과 보기":"다음 문제"} ${icon("arrow")}</button></div>`:""}
    `;
   }
   if(focus){
    const node=el.querySelector(".explain h4")||el.querySelector("h3[tabindex]");
    node.focus({preventScroll:true});
    const read=el.querySelector(".explain")||el;
    if(read.getBoundingClientRect().bottom>window.innerHeight-10||read.getBoundingClientRect().top<0)read.scrollIntoView({block:el.querySelector(".explain")?"nearest":"start"});
   }
 }
 el.addEventListener("click",e=>{
   const button=e.target.closest("button");
   if(!button)return;
   const {game,choice}=button.dataset;
   if(choice!=null&&s.i===s.answers.length&&s.i<s.ids.length)s.answers.push(Number(choice));
   else if(game==="next"&&s.answers.length===s.i+1)s.i++;
   else if(game==="retry")s=begin(s.ids.filter((id,j)=>s.answers[j]!==0));
   else if(game==="new")s=begin();
   else if(game==="all")s=begin(puzzles.map((_,i)=>i));
   else return;
   write();render(true);
 });
 render(false);
 return ()=>{s=begin();render(false);};
}
