// Browser and build share the same definitions and arithmetic.
export const stages={
  call:"소집 공고",entry:"입장 확인",floor:"자유발언",scene:"현장 확인",waiting:"출석 확인",opened:"개회 확인",debate:"안건 심의",ballot:"표결 진행",recess:"정회",
  passed:"가결",rejected:"부결",opinion:"의견 수렴",adjourned:"미개회",deferred:"연기",
  cancelled:"취소",closed:"종료",follow:"후속 안건",note:"추가 확인",quorum:"정족수 충족",possible:"개회 가능 자막",rollcall:"개회 절차"
};
export const terminal=["passed","rejected","opinion","adjourned","deferred","cancelled","closed"];
// A follow-up delegation or a correction is not a result on the main motion.
export const mainEvent=v=>(v.events||[]).findLast(e=>e.stage!=="note"&&e.stage!=="follow");
// Keep the initial caption on the time axis. Only the revised return goes into result totals.
export const decision=e=>e?.superseded?null:["passed","rejected"].includes(e?.stage)?e.stage:
  e?.stage==="follow"&&["passed","rejected"].includes(e.outcome)?e.outcome:null;
export function stageTitle(e){
 const name=e.procedural?"절차 안건":stages[e.stage];
 if(e.superseded)return name+" · 첫 집계";
 return e.stage==="follow"&&decision(e)?name+" · "+stages[decision(e)]:name;
}
export const currentStage=v=>mainEvent(v)?.stage||"call";

// Follow the published agenda, not report order. In a full two-item agenda
// the secondary motion is unambiguous. Other secondary items need numbers.
export function agendaItems(v){
 const a=v.agenda;if(!a)return [];
 const list=a.items.map((title,i)=>({no:i+1,title,primary:i+1===(a.primary||1)}));
 for(const [index,e] of (v.events||[]).entries()){
   const outcome=decision(e);
   if(!outcome){
     // An advisory result is attached to its question for readers, without
     // entering either the formal result count or the turnout comparison.
     if(v.consult&&e.stage==="opinion")for(const poll of e.advisory||[]){
       const line=list[poll.item-1];
       if(line&&!line.outcome)Object.assign(line,{e,index,poll,step:null});
     }
     const step=a.step;
     if(step&&step.date===e.date&&e.refs?.includes(step.ref)){
       const line=list[step.no-1];
       if(line&&!line.outcome)Object.assign(line,{e,index,step:step.step});
     }
     continue;
   }
   const no=e.motionNo??(e.stage!=="follow"?a.primary||1:
     list.length===2&&!a.partial&&list[0].primary?2:0);
   if(list[no-1])Object.assign(list[no-1],{e,index,outcome,step:null});
 }
 return list;
}
export function secondaryStatus(v){
 if(v.day!==28)return "";
 const lines=agendaItems(v);
 if(!lines.some(l=>l.primary&&l.outcome))return "";
 const more=lines.filter(l=>!l.primary);
 if(!more.length)return "";
 return more.every(l=>l.outcome)?"covered":"pending";
}
// One current stage per call. A follow-up motion and a speaker at an
// open microphone cannot turn a call into two meetings or an opened session.
export const groupLabels={decided:"가결·부결",other:"그 외 결론",opened:"개회·심의",seen:"현장 확인",call:"공고만"};
export function groupFor(row){
 const s=currentStage(row);
 if(["passed","rejected"].includes(s))return "decided";
 if(terminal.includes(s))return "other";
 if(["opened","debate","ballot","recess"].includes(s))return "opened";
 return s==="call"?"call":"seen";
}
export const displayName=v=>v.name+(v.campus?" "+v.campus:"");
export const nm=n=>n==null?"미확인":n.toLocaleString("ko-KR");
export const people=n=>n==null?"미확인":nm(n)+"명";
export const mark=v=>v.day===27?"00:45":v.time;
export const stamp=t=>"12."+t.replace("T"," ").slice(8,16);
export const minutes=t=>Number(t.slice(0,2))*60+Number(t.slice(-2));
export const moment=s=>Number(s.slice(0,2))*1440+(s.length>2?minutes(s.slice(-5)):0);
export const sig=s=>s.split(" ").map((q,i)=>i?q:"12."+q).join(" ");
export const phase=(v,asOf)=>currentStage(v)!=="call"?stages[currentStage(v)]:
  moment(v.day+" "+v.time)<=moment(stamp(asOf).slice(3))?"결과 미확인":v.label?"입장 예정":"소집 예정";
export const quorum=v=>v.q!=null?people(v.q)+(v.colleges?" + 단과대":v.disputed?" ("+(v.qSource||"공고")+")":""):v.choice|| (v.ratio?"정회원 "+v.ratio+"분의 1":"인원 미확인");
export const ruleText=v=>v.proxy?"위임장 제외 · 참석자 과반수":v.colleges?"출석 과반수 (의장 안내 확인)":v.rule==="major"?"출석 과반수":v.rule==="two"?"출석 3분의 2 이상":"원문 확인";
export function calc(v,n){
  if(!Number.isSafeInteger(n)||n<0||n>99999)return null;
  const outside=v.base!=null&&n>v.base;
  const hold=outside||!!v.disputed;
  const need=v.q==null||hold?null:Math.max(0,v.q-n);
  const floor=v.voteFloor??v.q;
  const gap=floor==null||hold?null:Math.max(0,floor-n);
  const minYes=gap!==0||v.colleges||v.proxy?null:v.rule==="major"?Math.floor(n/2)+1:v.rule==="two"?Math.ceil(n*2/3):null;
  return {need,gap,minYes,outside};
}
const consonants="ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
const clean=s=>s.normalize("NFC").toLowerCase().replaceAll("대학교","대").replaceAll("캠퍼스","").replace(/[^a-z가-힣0-9ㄱ-ㅎ]/g,"");
const initials=s=>[...s].map(c=>c>="가"&&c<="힣"?consonants[Math.floor((c.charCodeAt(0)-44032)/588)]:c).join("");
function keywords(v){
  // Concatenating unrelated words creates nonexistent names such as
  // "대구대" from the area 대구 and city 대구 of a different school.
  const aliases=[v.alias,v.aka].filter(Boolean).flatMap(s=>s.split(/\s+/));
  const fields=[displayName(v),v.name,v.area,v.city,...aliases,v.place,v.name+v.campus+"캠",v.campus+"캠"];
  fields.push(v.name+v.area);
  if(v.city!==v.area)fields.push(v.name+v.city);
  if(v.area!==v.city)fields.push(v.area+v.city);
  if(v.campus==="삼척·도계")fields.push("강원대 도계","강원대학교 삼척");
  if(v.id==="hufs")fields.push("한국외국어대 글로벌","외대 글캠","외대 글로벌");
  if(v.id==="kaist")fields.push("카이스트","한국과학기술대");
  if(v.name.startsWith("국립"))fields.push(v.name.slice(2)+v.campus);
  return fields.map(clean).filter(Boolean);
}
export function decorate(row){
 const terms=keywords(row);
 return {...row,terms:terms.concat(terms.map(initials))};
}
export function search(row,q){
 const terms=row.terms||decorate(row).terms;
 // The historical name 강릉원주대 contains both city names. Searching either
 // city's current campus must not leak the other campus's proceedings.
 const pair=row.id==="gangneung"||row.id==="wonju";
 if(!q.trim())return true;
 if(!clean(q))return false;
 return q.trim().split(/\s+/).every(s=>{
   const part=clean(s);
   if(pair){
    const old=part.replace(/^국립/,"");
    if(["강릉원주","강릉원주대","ㄱㄹㅇㅈ","ㄱㄹㅇㅈㄷ"].includes(old))return true;
    const site=old.replace(/^(?:강릉원주대|강원대)/,"").replace(/캠$/,"");
    if(["강릉","원주","ㄱㄹ","ㅇㅈ"].includes(site))return site===row.campus||site===initials(row.campus);
   }
   // Short English school codes denote whole aliases (KNU ≠ KNUE).
   if(/^[a-z]{2,4}$/.test(part))return terms.includes(part);
   if(/^[가-힣]+대$/.test(part)){
    const names=[row.name,...(row.alias||"").split(/\s+/)].map(clean);
    return names.some(s=>s.endsWith(part));
   }
   return terms.some(v=>v.includes(part));
 });
}
export function matches(v,{q="",slot="",area="",type=""}={}){
 if(slot&&slot!==mark(v)||area&&area!==v.area)return false;
 if(type==="day"&&v.day!==28)return false;
 if(type.startsWith("stage-")&&(v.day!==28||groupFor(v)!==type.slice(6)))return false;
 if(type==="known"&&v.q==null)return false;
 if(type==="joint"&&!v.hybrid)return false;
 if(type==="agendas"&&!v.agenda)return false;
 if((type==="covered"||type==="pending")&&secondaryStatus(v)!==type)return false;
 if(type==="delegation"&&!v.agenda?.to)return false;
 if(type==="extras"&&!v.agenda?.other)return false;
 if(type==="end"&&!terminal.includes(currentStage(v)))return false;
 if(type==="votes"&&!v.events?.some(e=>e.vote))return false;
 if(type==="open"&&!["entry","floor","waiting","scene","opened","debate","ballot","recess","quorum","possible","rollcall"].includes(currentStage(v)))return false;
 if(type==="check"&&currentStage(v)!=="call")return false;
 return search(v,q);
}
export function timeSpots(list){
 return [...new Set(list.map(mark))].sort().map(at=>({at,rows:list.filter(v=>mark(v)===at)}));
}
export function totals(list){
 const day=list.filter(v=>v.day===28);
 return {calls:day.length,schools:new Set(day.map(v=>v.school)).size,thresholds:day.filter(v=>v.q!=null).length,
   decisions:day.filter(v=>["passed","rejected"].includes(currentStage(v))).length,
   unheld:day.filter(v=>currentStage(v)==="adjourned").length,
   news:day.filter(v=>currentStage(v)!=="call").length};
}
export const voteLabel={yes:"찬성",no:"반대",abstain:"기권",invalid:"무효",abstainInvalid:"기권·무효 합계",other:"그 외",unknown:"세부 미확인"};
export const countLabel=e=>(e.basis||"출석")+" "+people(e.attendance)+(e.estimated?" 안팎":"");
export function voteParts(v){
 const rows=Object.entries(voteLabel).filter(([key])=>Number.isSafeInteger(v[key])).map(([key,name])=>({key,name,count:v[key]}));
 const rest=v.total-rows.reduce((n,r)=>n+r.count,0);
 if(rest>0)rows.push({key:"unknown",name:"세부 미확인",count:rest});
 return rows;
}
export function clockPose(at){
 const m=minutes(at);
 return [m*.5%360,m*6%360];
}
export function project(v){
 return {x:236+(v.lon-127.65)*100*Math.cos(35.93*Math.PI/180),y:285+(35.93-v.lat)*100};
}
// The edition cover is a snapshot, separate from the nine historical time slots.
export function frontPage(list,edition){
 const {calls,schools,news,decisions}=totals(list);
 return {at:"edition",time:edition.asOf.slice(11,16),when:stamp(edition.asOf),
   title:schools+"개 대학의",line:"학생총회",period:"night",
   copy:"28일 소집 "+calls+"건 중 "+news+"건의 경과와\n"+decisions+"곳의 표결 결과를 확인했습니다.",
   cta:"전국 지도 보기",href:"#replay/latest?view=map"};
}
export function scheduleFor(at,n){
 const list={
   "00:45":["자정을 넘긴","학생총회","전날 저녁 소집된 국립한국교통대 총회.\\n자정을 넘겨 429명이 표결에 참여했습니다.","의왕의 기록 보기"],
   "13:00":["오후 한 시,","여덟 곳의 공고","강릉에서 무안까지. 같은 시각 소집된\\n여덟 곳의 공고를 나란히 살펴보세요."],
   "14:00":["세 곳의","오후 두 시","충주, 춘천, 부여. 서로 다른 세 도시에서\\n오후 두 시에 총회를 소집했습니다."],
   "15:00":["회칙에 따라","달라지는 숫자","대구한의대가 공지한 두 가지 개회 기준.\\n어떤 조건에서 숫자가 달라질까요?"],
   "16:00":["서명과 출석은","어떻게 다를까","경인교대 인천과 연세대 미래. 각 캠퍼스의\\n소집 절차와 개회 기준을 읽어 보세요."],
   "17:00":["시작하는 수,","결정하는 수","KAIST는 510명으로 문을 열 수 있지만\\n의결하려면 638명 이상이 필요합니다."],
   "18:00":["하루 중 가장","붐비는 시간","총회와 입장 공고 14건이 겹칩니다.\\n강원대 세 곳과 부산 세 곳도 포함됩니다."],
   "18:30":["사전 신청과","당일 출석","14시 48분 경북대 사전 신청은 4,502명.\\n개회에는 현장 출석 2,000명이 필요합니다."],
   "19:00":["저녁 일곱 시,","두 개의 강당","부산가톨릭대와 한국교원대. 한쪽은\\n현장과 온라인 출석을 함께 셉니다."]
 };
 const [title,line,copy,cta]=list[at];
 return {title,line,copy:copy.replace("\\n","\n"),cta:cta||nm(n)+"곳 모아 보기",period:at<"06:00"||at>="18:00"?"night":at>="16:00"?"dusk":"day"};
}

// Keep the source in the record even after a broadcaster limits access.
export function csvSource(s){
 return s.privateAt?s.by+" ("+sig(s.privateAt)+" 비공개 확인)":s.url;
}

// Time offsets belong to a single event in a verified replay. Reuse the
// canonical channel everywhere else, including live and DVR-only streams.
export function eventSource(sources,id,event){
 const s=sources[id],cue=event?.cue;
 if(!s?.archive||s.privateAt||s.kind!=="stream"||cue?.source!==id||
    !Number.isSafeInteger(cue.seconds)||cue.seconds<1||
    !/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/.test(s.url))return s;
 const t=cue.seconds;
 const clock=[Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(n=>String(n).padStart(2,"0")).join(":");
 return {...s,clock,url:s.url+"&t="+t+"s",by:s.by+" · "+clock,title:s.title+" · "+clock+"부터 보기"};
}

// The applicable headcount is evidence tied to this exact motion. Never
// borrow a quorum, opening count or a count from a different ballot.
export function voteBases(e){
 const {vote:v,presentAtVote:n,presentLabel:label}=e;
 if(!decision(e)||!v||!["재석","현장"].includes(label)||!Number.isSafeInteger(n)||n<=v.total)return null;
 const ballots=voteShare(v.yes,v.total),present=voteShare(v.yes,n);
 if(!ballots||!present)return null;
 return {n,label,ballots,present,difference:n-v.total};
}

// Express the share of a single motion's reported total. Round half up
// using integer arithmetic, preserving the difference between zero and a
// positive minority that would otherwise round to zero.
export function voteShare(n,total){
 if(!Number.isSafeInteger(total)||total<=0||!Number.isSafeInteger(n)||n<0||n>total)return "";
 if(n===0)return "0%";
 if(n===total)return "100%";
 const tenths=Math.floor((2000*n+total)/(2*total));
 if(tenths===0)return "0.1% 미만";
 if(tenths===1000)return "99.9% 초과";
 return (tenths/10).toFixed(1)+"%";
}

/* PDF viewers treat fragment links to the printed document as internal
   destinations. Link to its equivalent Pages URL to keep them clickable. */
export function printTarget(url,current){
 return String(current||"").split("#")[0].split("?")[0]===url?url+"index.html":url;
}
