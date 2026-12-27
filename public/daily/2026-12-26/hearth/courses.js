
import {config,chapters,acts,numberLabel} from "./chapters.js";
import {select,grades,optionsTag,interval,shortTime} from "./routes.js";
import {clock,actual,moments,dayNumber,gaps,clockHour} from "./weather.js";
import {icon,starLine} from "./panel.js";
import {temp} from "./board.js";

const choose=(key,body,extra="")=>'<button data-ht-go="'+key+'" '+extra+'>'+body+'</button>';
export function book(stations,journal,current,day=26){
  const all=journal.summary(),paired=day===25;
  const scores=paired?all.twins:all.scores;
  const campaign=chapters.map(c=>select(stations,c.tag+(paired?"/25":"")));
  const set=i=>campaign.filter(c=>c.act===i);
  function tile(c){
    const s=stations.find(item=>item.id===c.id);
    const mark=scores[c.number-1],picked=current?.tag===c.tag;
    const v=actual(s,c.start+c.focus);
    const more=mark.step?mark.step+" / "+c.count+"시간":"체감 "+temp(v.feel);
    return choose(c.tag,`<b>${numberLabel(c.number)}</b>
      <span><strong>${s.name} · ${c.title}</strong>
      <small>${clockHour(c.start)}–${clockHour(c.start+c.count-1)}시 · ${more}</small></span>
      ${mark.stars?starLine(mark.stars):mark.step?'<em>이어하기</em>':icon("right")}`,
      picked?'aria-current="true"':"");
  }
  const tabs=[26,25].map(n=>`<button data-ht-chapters="${n}" aria-pressed="${n===day}">${n}일 <span>${n===26?all.count:all.paired}/16</span></button>`);
  return `<div class="ht-scroll">
    <div class="ht-bookmark">
      <div>${icon("star")} <b>${all.stars}</b> / 96</div>
      <div>두 날 완주 <b>${all.both}</b> / 16</div>
      <div>최고점 <b>${all.crowns}</b> / 32</div>
    </div>
    <button class="ht-more" data-ht-act="letters">${icon("letter")}우편함 · 편지 ${all.paired+all.count}/32${icon("right")}</button>
    <p>${all.both===16?"열여섯 마을의 이틀을 모두 밝혔어요. 창문을 밝히고 남은 별을 모아 보세요.":"26일 한파 속에서 열여섯 마을을 밝혀 보세요. 같은 장의 25일 교대는 날씨만 달라요."}</p>
    <div class="ht-tabs" role="group" aria-label="이야기의 날짜">${tabs.join("")}</div>
    ${acts.map(([name,lead,desc],i)=>`<section class="ht-book-section">
      <h4>${i+1}부 · ${name}<span>${lead}</span></h4><p>${desc}</p>
      <div class="ht-courses">${set(i).map(tile).join("")}</div></section>`).join("")}
    <button class="ht-more" data-ht-act="free">${icon("globe")}전국 97곳 자유 교대${icon("right")}</button>
  </div>`;
}
export function ranges(station,start=0,count=48){
  const out=[];
  let begin=start;
  for(let i=start;i<=start+count;i++){
    if(i===start+count||!actual(station,i)){
      if(i-begin>=4)out.push({start:begin,count:i-begin});
      begin=i+1;
    }
  }
  return out;
}
export function settings(c){
  return {id:c.id,start:c.number?24:c.start,count:c.number?24:c.count,grade:c.grade??"normal"};
}
export function changePeriod(draft,key,value){
  let {start,count}=draft;
  if(key==="hour")start=24*Math.floor(start/24)+value;
  if(key==="day")start=24*(value-25)+start%24;
  if(key==="count")count=value;
  start=Math.min(44,Math.max(0,start));
  count=Math.max(4,Math.min(48-start,count));
  return {...draft,start,count};
}
function opt(name,items,value,label){
  return `<label>${label}<select id="ht-${name}" data-ht-field="${name}">
    ${items.map(([n,word])=>'<option value="'+n+'" '+(n===value?'selected':'')+'>'+word+'</option>').join("")}
  </select></label>`;
}
function customs(stations,journal){
  const recent=journal.data.list.filter(v=>v.key.startsWith("s/"));
  if(!recent.length)return "";
  const cards=recent.map(item=>{
    const choice=select(stations,item.key),s=stations.find(v=>v.id===choice.id);
    return choose(item.key,'<span><strong>'+s.name+" · "+choice.title+'</strong><small>'+interval(choice)+'</small></span>'+icon("right"));
  });
  return '<details class="ht-recent"><summary>최근 자유 교대 '+cards.length+'개</summary><div class="ht-courses">'+cards.join("")+'</div></details>';
}
export function free(stations,journal,draft){
  const {id,start,count,grade}=draft,day=dayNumber(start);
  const station=stations.find(s=>s.id===id);
  const missing=gaps(station,start,count);
  const presets=[[24,24,"26일 하루"],[0,24,"25일 하루"],[0,48,"이틀 48시간"]];
  const hourItems=Array.from({length:day===25?24:21},(_,i)=>[i,clockHour(i)+"시"]);
  const counts=Array.from({length:45-start},(_,i)=>[i+4,i+4+"시간"]);
  const gradeInfo=grades.find(([v])=>v===grade);
  const period=start<24&&start+count<=24?[0,24]:start>=24?[24,24]:[0,48];
  const valid=ranges(station,...period);
  const list=moments(station,start,count,config(16));
  const min=list?.reduce((a,v)=>a.feel<=v.feel?a:v);
  const describe=missing.length?`<div class="ht-missing">
    <b>${clock(missing[0])}${missing.length===1?"":" 외 "+(missing.length-1)+"시간"} · 관측값이 부족해요.</b>
    <p>비어 있는 시간은 채우지 않아요. 이어지는 구간 중 하나를 고르세요.</p>
    ${valid.map(v=>'<button data-ht-span="'+v.start+"-"+v.count+'">'+shortTime(v)+" · "+v.count+"시간"+icon("right")+"</button>").join("")}</div>`:
    `<div class="ht-configured"><b>${station.name} · ${interval(draft)}</b>
    <p>가장 낮은 체감온도 ${temp(min.feel)} · ${clock(min.k)}</p></div>`;
  return `<div class="ht-scroll">
    <p>97개 관측 지점의 4~48시간을 선택하세요. 주민 부탁, 순서 전환, 축전지와 배관 점검이 모두 적용돼요.</p>
    <button id="ht-find" data-ht-act="find" class="ht-find">${icon("pin")}${station.name}<small>지점 바꾸기</small>${icon("search")}</button>
    <div class="ht-tabs" role="group" aria-label="기간 바로 선택">
      ${presets.map(([k,n,name])=>`<button data-ht-span="${k}-${n}" aria-pressed="${k===start&&n===count}">${name}</button>`).join("")}
    </div>
    <div class="ht-fields">
      ${opt("day",[[25,"12월 25일"],[26,"12월 26일"]],day,"시작 날짜")}
      ${opt("hour",hourItems,start%24,"시각")}
      ${opt("count",counts,count,"길이")}
    </div>
    <h4>기본 발전량</h4>
    <div class="ht-tabs" role="group" aria-label="발전기 난이도">
    ${grades.map(([key,name])=>`<button data-ht-grade="${key}" aria-pressed="${key===grade}">${name}</button>`).join("")}</div>
    <p>${gradeInfo[2]}</p>
    ${describe}
    ${choose(optionsTag(draft),(journal.data.list.some(v=>v.key===optionsTag(draft))?"저장한 교대 열기":count+"시간 교대 시작")+icon("right"),'id="ht-deploy" class="ht-primary" '+(missing.length?'disabled':''))}
    <p class="ht-foot">발전기는 두 시간에 열을 6 이상 만들어요. 그중 완주할 수 있는 가장 낮은 출력이 ‘한계’예요. 매시간 바람이 만드는 열은 따로 더합니다.</p>
    <p class="ht-foot">가능한 날짜 범위는 25일 0시부터 26일 23시까지예요. 최소 네 시간이 남도록 선택 범위를 조정해요. 최근 자유 교대 12개가 이 브라우저에 남아요.</p>
    ${customs(stations,journal)}
  </div>`;
}
