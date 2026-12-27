import {rank} from "./score.js";
import {routes} from "./routes.js";
import {$,set,text,icon,met,titleOf,wind,difference,references} from "./labels.js";

export function greeting(view){
  const {outcome,kind,books,course,team}=view;
  if(kind==="solo")return rank(books[0].score,course.max);
  if(!outcome)return "무승부";
  if(kind==="duel")return outcome>0?"내가 이겼어요":"친구가 이겼어요";
  return team[outcome>0?0:1]+" 승리";
}
function reason(view){
  const {books,kind,course}=view;
  if(kind==="solo")return "총 "+course.legs.length+"곳 · 보낸 소포 "+books[0].throws.length+"개";
  if(books[0].score!==books[1].score)return Math.abs(books[0].score-books[1].score)+"점 차이";
  if(books[0].error===books[1].error)return "점수와 오차 합이 모두 같아요";
  return "같은 점수 · 오차 합 "+met(Math.abs(books[0].error-books[1].error))+" 차이";
}
export function subject(view){
  const {card,books,course}=view;
  const rows=books[card].best;
  const at=rows.reduce((a,row,i)=>row.points>rows[a].points?i:a,0);
  const drop=rows[at];
  return {...view,leg:course.legs[at],aim:drop.input,round:at,drop,free:false,shown:false};
}
const owner=(kind,team,card)=>card===0&&kind!=="local"?"내":team[card]+"의";

export function finish(view,shot,actions){
  const {course,books,card,team,kind}=view;
  const record=books[card],who=owner(kind,team,card),label=rank(record.score,course.max);
  const one=books.length===1;
  const target=subject(view);
  const pair=target.leg;
  const grade=greeting(view);
  const players=books.map((book,i)=>`<button id="pc-card-${i}" aria-pressed="${i===card}">
    <span><b>${team[i]}</b><strong>${book.score}점</strong></span>
    <small>오차 합 ${met(book.error)}</small></button>`).join("");
  const tour=course.number?routes[course.number%routes.length]:null;
  set("results",`
    <div class="pc-prize">
      <div>
        <span>${course.title} · ${reason(view)}</span>
        <h3 id="pc-conclusion" tabindex="-1">${grade}</h3>
      </div>
      <div id="pc-print">
        <div id="pc-memory"></div>
        <span>${titleOf(pair)} · ${wind(pair.now)}</span>
      </div>
      <div id="pc-tally">
        <strong>${record.score} <small>/ ${course.max}점</small></strong>
        <span><b>${one?met(record.error)+" 오차 합":team[card]+" · "+label}</b>
        <small>${icon("letter")} 금빛 우표 ${record.stamps}장</small></span>
      </div>
    </div>
    <div class="pc-scores">
      ${one?"":`<div class="pc-players" role="group" aria-label="살펴볼 사람">${players}</div>`}
      <div class="pc-summary"><strong>${who} 배달</strong><span>소포를 눌러 다시 보기</span></div>
      <div class="pc-rounds">
        ${course.legs.map((leg,i)=>`<div class="pc-round">
          <span><strong>${leg.station.name}</strong><small>${String(leg.hour).padStart(2,"0")}:00</small></span>
          ${record.throws.slice(2*i,2*i+2).map((tx,k)=>{
            const win=tx===record.best[i],index=2*i+k;
            return `<button data-watch="${index}" class="${win?"pc-won":""}" >
              <span>${icon("play")}${k+1}차 <b>${tx.points}점</b></span>
              <small>${win?icon("checkmark"):""}${met(tx.error)}</small><span class="sr">${titleOf(leg)} ${win?"채택":""} 다시 보기</span></button>`;
          }).join("")}
        </div>`).join("")}
      </div>
      <p class="pc-rules-note">${icon("checkmark")}지점마다 더 높은 기록 하나씩 합산해요.</p>
      <div class="pc-row">
        <button class="pc-primary" id="pc-copy-result">${icon("share")}${who} 도전 링크</button>
        <button id="pc-png">${icon("save")}도전장 PNG</button>
      </div>
      <div class="pc-share-info">
        <button id="pc-show-qr" aria-haspopup="dialog"><svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zm7 0v4m-7 3h2m3 0h2"/></svg>QR 보기</button>
        <span>선택한 사람의 투하 위치와 낙하산이 공유돼요.</span>
      </div>
      <div class="pc-row">
        <button id="pc-again">${icon("reset")}다시 도전</button>
        <button id="pc-onward">${tour?tour.number+"번 코스":"다른 코스"}${icon("right")}</button>
      </div>
    </div>`);
  const capture=shot(target);
  if(capture){
    capture.setAttribute("role","img");capture.setAttribute("aria-label",titleOf(pair)+" 소포의 낙하 장면");
    $("memory").append(capture);
  }else set("memory",`<img alt="" src="art/post.webp">`);
  set("record",difference(pair));set("data",references(pair));
  text("spoken",grade+" · "+reason(view)+" · "+books.map((v,i)=>team[i]+" "+v.score+"점").join(", "));
  if(!one)team.forEach((_,i)=>{$("card-"+i).onclick=()=>actions.pick(i)});
  for(const btn of $("results").querySelectorAll("[data-watch]")){
    btn.onclick=()=>actions.watch(card,+btn.dataset.watch);
  }
  $("again").onclick=actions.again;
  $("onward").onclick=()=>actions.next(tour?.tag);
  $("copy-result").onclick=actions.share;
  $("show-qr").onclick=actions.qr;
  $("png").onclick=e=>actions.download(e.currentTarget,capture);
}
