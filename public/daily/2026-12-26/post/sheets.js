import {CANONICAL} from "../model.js";
import {routes,custom,address,brief,usable,usableTimes,assemble} from "./routes.js";
import {$,set,text,icon,bearing,deg,wind,hour} from "./labels.js";

const confirmText="진행 중인 점수는 사라집니다. 이 판을 끝내고 새로 시작할까요?";
const copy=icon("share"),next=icon("right");
const detail=`
  <h3>실제 기상청 관측값</h3>
  <p>2026년 12월 25일과 26일, 전국 97곳의 같은 시각을 짝지었습니다. 두 날 모두 기온·체감온도·풍향·풍속이 기록된 2,318쌍을 써요. 풍향은 바람이 불어오는 방향이고, 화살표는 바람이 미는 쪽입니다. 정온일 때 방향을 정하지 않고 가로 이동을 0으로 둡니다.</p>
  <h3>게임에서 정한 낙하 규칙</h3>
  <p>높이 16m에서 출발해 초당 120단계로 중력과 저항을 계산해요. 지상 관측 풍속의 32%를 가상의 바람으로 쓰고, 낙하산을 펼치면 이 바람을 더 잘 따라갑니다. 위치는 25cm마다 선택할 수 있어요.</p>
  <p>기압이 같다고 두고 기온으로 공기 밀도의 비율을 근사합니다. 찬 공기에서는 낙하산의 저항이 커져요. 체감온도는 비교용으로만 보여줘요. 눈밭과 건물은 가상의 무대예요.</p>
  <h3>점수와 동점</h3>
  <p>26일 착지점이 중앙에서 50cm 이내면 80점입니다. 착지 거리는 1cm 단위로 반올림해요. 50cm를 넘으면 초과 거리 12.5cm당 1점을 뺍니다. 감점은 올림하고 최저 착지 점수는 0점이에요. 높이 8m에서 소포의 기준점이 금빛 고리 중심을 1.15m 이내로 지나면 우표 20점을 더 받아요. 고리는 그날 관측값으로 가능한 경로 중 하나에 놓여요.</p>
  <p>두 시도 중 점수가 높은 소포 하나가 남아요. 동점이면 중앙에 더 가까운 쪽을 고릅니다. 대결은 각 지점의 최고점을 더하고, 동점이면 채택한 소포의 오차 합이 작은 쪽이 이겨요. 오차 합도 같으면 무승부예요.</p>
  <p>관측값을 그대로 적용한 실제 비행 예측은 할 수 없어요. 가상 높이와 낙하 규칙은 이 게임 안에서만 쓰입니다.</p>`;
const how=`
  <ol class="pc-how">
    <li><b>첫 소포를 내려보세요.</b><p>파란 점은 25일에 중앙을 맞혔던 투하 자리예요. <b>소포 놓기</b>를 누르면 26일 바람에 어디로 가는지 보여요.</p></li>
    <li><b>두 번째 기회엔 바람을 읽어요.</b><p>화살표는 소포가 밀려갈 방향입니다. 눈밭을 누르거나 드론을 끌어서 조정하세요. 천천히 떨어질수록 바람을 오래 타요.</p></li>
    <li><b>중앙 80점과 우표 20점</b><p>중앙에서 50cm 안으로 넣고, 하늘에서는 금빛 고리를 통과하세요. 지점마다 두 점수 중 더 높은 하나가 남아요.</p></li>
  </ol>
  <div class="pc-helpbox">
    <p>점선은 25일, 실선은 26일 경로예요. 결과에서 재생 버튼을 누르거나 시간 막대를 움직여 보세요.</p>
    <p>방향키는 25cm, Shift와 방향키는 1m씩 움직입니다. 투하장에 초점을 놓고 스페이스를 누르면 배달합니다.</p>
    <p>${icon("fullscreen")} 큰 화면에서 놀 수 있고, 카메라 버튼으로 낙하를 따라가거나 눈밭을 고정해 볼 수 있어요.</p>
  </div>
  <button id="pc-how-more" class="pc-quiet">관측값과 계산 방법${next}</button>`;

function placeList(stations,r){
  return r.pairs.map(([id,h])=>`<span>${stations.find(s=>s.id===id).name} ${hour(h)}</span>`).join("");
}

export function sheets({stations,find,view,replace,pause,hash}){
  const box=$("dialog"),paper=$("sheet");
  const bind=(id,fn)=>{$(id).onclick=fn};
  const close=()=>{if(box.open)box.close()};
  let builder;
  function show(title,body,page,keep=false){
    pause();
    const base=keep?box.scrollTop:0;
    box.dataset.sheet=page;
    text("dialog-title",title);
    set("sheet",body);
    if(!box.open)box.showModal();
    else if(!keep)$("dialog-title").focus({preventScroll:true});
    box.scrollTop=base;
  }
  function instructions(){
    show("바람 우체국 이용 방법",how,"help");
    bind("how-more",rules);
  }
  function rules(){
    show("바람과 점수 계산",detail+`<button id="pc-how-back" class="pc-quiet">${icon("back")}게임 방법</button>`,"rules");
    bind("how-back",instructions);
  }
  function choose(course,kind,friend=null){
    const v=view();
    const enter=()=>{close();replace(course,kind,friend)};
    if(v.fresh||v.phase==="end"||v.origin==="end"){enter();return}
    show("새로 시작할까요?",`<p>${confirmText}</p>
      <div class="pc-row"><button id="pc-cancel">이어서 하기</button>
      <button id="pc-confirm" class="pc-primary">새로 시작</button></div>`,"reset");
    bind("cancel",close);bind("confirm",enter);
  }
  function again(){
    const {course,kind,books}=view();
    choose(course,kind,kind==="duel"?books[1].throws.map(s=>s.input):null);
  }
  function standard(course){
    choose(course,view().kind==="local"?"local":"solo");
  }
  function list(){
    show("배송 코스",`<div class="pc-design">
      <span>${icon("wind")}97곳 · 두 날의 바람 2,318쌍</span>
      <button id="pc-create">직접 만들기 ${next}</button></div>
      <div class="pc-routes">${routes.map(r=>`
        <button data-route="${r.tag}" ${view().course.tag===r.tag?'aria-current="true"':""}>
          <span><b>${r.tag.padStart(2,"0")}</b><strong>${r.title}</strong>${next}</span>
          <span>${r.story}</span><small>${placeList(stations,r)}</small>
        </button>`).join("")}</div>`,"routes");
    bind("create",customize);
    for(const btn of paper.querySelectorAll("[data-route]")){
      btn.onclick=()=>standard(assemble(stations,btn.dataset.route));
    }
  }
  function match(){
    const v=view();
    const option=(name,body,id,symbol)=>`<button id="pc-${id}" class="pc-option" ${v.kind===id?'aria-current="true"':""}>
      ${symbol}<span><strong>${name}</strong><small>${body}</small></span>${next}</button>`;
    show("같이 놀기",`
      <p>${brief(v.course)} · ${v.course.legs.length}곳에서 각각 두 번씩 배달해요.</p>
      ${option("혼자 도전","한 판을 마치면 친구에게 내 기록을 보낼 수 있어요.","solo",icon("target"))}
      ${option("한 기기에서 둘이 대결","A가 모두 끝내고 B에게 넘겨요. 두 사람이 마칠 때까지 A의 점수는 가려져요.","local",icon("swap"))}
      ${option(v.phase==="end"?"도전장 보내기":"코스 공유","링크를 받은 친구가 같은 조건에서 따로 플레이해요.","remote",copy)}
      <p>가입 없이 점수를 겨뤄요. 서버 순위는 없어요. 새로고침하면 현재 판이 끝납니다.</p>`,"match");
    for(const id of ["solo","local"])bind(id,()=>choose(v.course,id));
    bind("remote",()=>manual(v.phase==="end"?null:address(v.course.tag)));
  }

  function customize(){
    const v=view(),{leg,course}=v;
    const pairs=course.legs.length===3?course.pairs.map(p=>p.slice()):
      [course.pairs[0].slice(),...routes[0].pairs.filter(([id])=>id!==leg.station.id).slice(0,2)];
    builder={pairs,count:course.legs.length===3?3:1,index:course.legs.length===3?v.round:0};
    editor();
  }
  function editor(focus){
    const {index,pairs,count}=builder;
    const [id,at]=pairs[index],s=stations.find(a=>a.id===id);
    const missing=s.now.flatMap((_,h)=>usable(s,h)?[]:[hour(h)]);
    const name=k=>stations.find(a=>a.id===pairs[k][0]).name;
    const setting=[1,3].map(n=>`<button id="pc-n-${n}" aria-pressed="${n===count}">${n===1?"한 곳":"세 곳"}</button>`).join("");
    show("나의 배송길",`
      <div class="pc-maker"><h3>배송할 곳</h3><div>${setting}</div></div>
      <div class="pc-itinerary" role="group" aria-label="편집할 배송지">
        ${pairs.slice(0,count).map(([,h],j)=>`<button id="pc-step-${j}" aria-pressed="${index===j}"><b>${j+1}. ${name(j)}</b>${hour(h)}</button>`).join("")}
      </div>
      <button id="pc-station" aria-haspopup="dialog">${icon("search")}${s.name} · 지점 변경${next}</button>
      <p>12월 25일과 26일의 같은 시각을 고르세요.</p>
      <div class="pc-times" role="group" aria-label="관측 시각">
      ${s.now.map((row,h)=>`<button id="pc-h-${h}" aria-pressed="${h===at}" ${usable(s,h)?"":"disabled"}>${hour(h)}</button>`).join("")}
      </div>
      ${missing.length?`<p class="pc-missing">${missing.join(" · ")} 기록이 불완전해 선택할 수 없어요.</p>`:""}
      <div class="pc-pair">${[s.prev[at],s.now[at]].map((row,i)=>`<span><b>${25+i}일</b> ${deg(row[0])} ${bearing(row)} ${wind(row)}</span>`).join("")}</div>
      <div class="pc-row"><button id="pc-change">추천 코스</button><button class="pc-primary" id="pc-go">${count===1?"한 곳":"세 곳"} 시작${next}</button></div>`,
      "builder",!!focus);
    if(focus)$(focus)?.focus({preventScroll:true});
    bind("change",list);
    bind("go",()=>standard(assemble(stations,custom(pairs.slice(0,count)))));
    for(const n of [1,3]){
      bind("n-"+n,()=>{
        builder.count=n;builder.index=Math.min(index,n-1);editor("n-"+n);
      });
    }
    for(let j=0;j<count;j++)bind("step-"+j,()=>{builder.index=j;editor("step-"+j)});
    for(let h=0;h<24;h++)bind("h-"+h,()=>{
      if(usable(s,h)){builder.pairs[index]=[id,h];editor("h-"+h)}
    });
    bind("station",()=>{
      find({title:"배달 지점 · 26일 바람",current:id,view:{day:"now",metric:2,hour:at,id},
        done(value){
          if(!box.open||box.dataset.sheet!=="builder")return;
          const choice=stations.find(s=>s.id===value);
          const times=usableTimes(choice);
          if(!times.length)return;
          const h=times.sort((x,y)=>Math.abs(at-x)-Math.abs(at-y))[0];
          builder.pairs[index]=[value,h];editor("station");
          if(h!==at){
            const p=paper.querySelector(".pc-missing");
            if(p){
              p.textContent+=" 가장 가까운 "+hour(h)+"로 옮겼어요.";
              p.setAttribute("role","status");
            }
          }
        }
      });
    });
  }
  function manual(link){
    const target=link||hash();
    const duel=target.includes("/v1/");
    const url=CANONICAL+target;
    show(duel?"친구에게 도전장":"코스 공유",`
      <p>${duel?"선택한 사람의 투하 위치와 낙하산 선택을 링크에 담았어요. 받은 사람이 같은 바람에서 점수를 겨룰 수 있어요.":"관측 지점과 시각만 담은 링크입니다. 친구도 처음부터 시작해요."}</p>
      <div id="pc-code"><span>QR을 준비하고 있어요.</span></div>
      <label for="pc-url" class="sr">공유 주소</label>
      <input id="pc-url" type="text" readonly>
      <button class="pc-primary" id="pc-copy">${copy}주소 복사</button><p role="status" id="pc-copy-message"></p>`,"share");
    const code=$("code");
    import("../card.js?v=12").then(({card})=>{
      if(!code.isConnected)return;
      const art=card(576,576);
      art.qr(target,288,288,576);
      const canvas=art.c.canvas;
      canvas.setAttribute("role","img");
      canvas.setAttribute("aria-label",(duel?"도전장":"코스")+" 링크 QR 코드");
      code.replaceChildren(canvas);
    }).catch(()=>{if(code.isConnected)code.hidden=true});
    const input=$("url");input.value=url;
    if(!matchMedia("(pointer:coarse)").matches){
      input.focus({preventScroll:true});input.select();
    }
    input.onclick=()=>input.select();
    bind("copy",async()=>{
      input.select();
      try{
        await navigator.clipboard.writeText(url);
        if(input.isConnected)text("copy-message","주소를 복사했어요.");
      }catch{
        if(input.isConnected){
          input.focus();input.select();
          text("copy-message","선택한 주소를 복사해 주세요.");
        }
      }
    });
  }
  return {instructions,rules,again,list,match,customize,choose,manual,standard,close};
}
