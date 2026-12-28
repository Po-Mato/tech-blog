// Reconstruct the December 28 record, including the Uiwang lead-in.
// No client clock, extrapolation, or conversion of declarations into votes.
import {moment,sig,stamp,currentStage,phase,displayName,terminal} from "./logic.js?v=cb9b93dbff6c";

export const bandNames={
 decided:"가결·부결", other:"그 외 결론", seen:"진행 확인", pending:"결과 미확인", later:"예정"
};
export const bands=Object.keys(bandNames);
export function classify(row,cut){
 const stage=currentStage(row);
 if(stage==="passed"||stage==="rejected")return "decided";
 if(terminal.includes(stage))return "other";
 if(stage!=="call")return "seen";
 return moment(row.day+" "+row.time)>moment(cut)?"later":"pending";
}
export function eventStamp(e){
 if(e.date.length===2)return sig(e.date)+" · 시각 미상";
 return sig(e.date)+(e.approx?"께":"")+(e.observed?" · 화면 확인":e.report?" · 보도·게시":"");
}
export function compileTape(rows,asOf){
 const cut=stamp(asOf).slice(3);
 const parts=new Map();
 function put(date,item){
    if(moment(date)>moment(cut))return;
    if(!parts.has(date))parts.set(date,[]);
    parts.get(date).push(item);
 }
 for(const v of rows){
    put(v.day+" "+v.time,{id:v.id,call:true});
    for(const [n,e] of v.events.entries()){
      // A day-only notice gets no invented midnight. Show it at the end.
      if(e.date.length===2)continue;
      put(e.date,{id:v.id,n});
    }
 }
 // "As checked" is a checkpoint, never the asserted time of a meeting.
 if(!parts.has(cut))parts.set(cut,[]);
 return [...parts].sort(([a],[b])=>moment(a)-moment(b)).map(([date,items])=>({
   date,items,final:date===cut,
   calls:items.filter(i=>i.call),events:items.filter(i=>!i.call)
 }));
}
export function snapshot(rows,frame){
 const cut=frame.date;
 const date="2026-12-"+cut.replace(" ","T")+":00+09:00";
 const list=rows.map(v=>{
   const events=v.events.filter(e=>e.date.length===2?frame.final:moment(e.date)<=moment(cut));
   const row={...v,events};
   return {...row,state:phase(row,date),band:classify(row,cut)};
 });
 const day=list.filter(v=>v.day===28);
 const counts=Object.fromEntries(bands.map(k=>[k,day.filter(v=>v.band===k).length]));
 const focus=new Set(frame.items.map(i=>i.id));
 return {list,day,counts,focus};
}
export function latestNotes(rows){
 const all=rows.flatMap(row=>row.events.map(e=>({row,e})));
 return all.sort((a,b)=>moment(b.e.date)-moment(a.e.date)||displayName(a.row).localeCompare(displayName(b.row),"ko"));
}
export function tapeTitle(frame,rows){
 const count=frame.events.length, calls=frame.calls.length;
 if(!count&&!calls)return "이 판의 마지막 확인";
 if(count){
   const {id,n}=frame.events[0],v=rows.find(r=>r.id===id);
   return displayName(v)+(v.events[n].observed?" 화면 확인":v.events[n].report?" 보도·게시":" 기록")+(count>1?" 외 "+(count-1)+"건":"")+(calls?" · 공고 "+calls+"건":"");
 }
 if(calls===1)return displayName(rows.find(r=>r.id===frame.calls[0].id))+" 소집 시각";
 return calls+"개 소집·입장 공고의 시각";
}

// A scoped replay crops the explanatory cards but keeps the nationwide
// snapshot at that instant. Items from a simultaneous meeting never leak in.
export function focusTape(full,rows,scope){
 if(!scope)return full;
 const byId=new Map(rows.map(v=>[v.id,v]));
 if(!["milestones","calls"].includes(scope)&&!byId.has(scope))return full;
 function matches(i){
   if(scope==="calls")return i.call;
   if(scope!=="milestones")return i.id===scope;
   if(i.call)return false;
   const e=byId.get(i.id).events[i.n];
   return terminal.includes(e.stage)||["opened","recess","quorum"].includes(e.stage)||e.stage==="follow"&&!!e.outcome;
 }
 const frames=[];
 for(const f of full){
   const items=f.items.filter(matches);
   if(!items.length)continue;
   frames.push({...f,items,calls:items.filter(i=>i.call),events:items.filter(i=>!i.call),scope});
 }
 return frames;
}
export function replayChoices(frames,rows){
 const seen=new Set(frames.flatMap(f=>f.items.map(i=>i.id)));
 return rows.filter(v=>seen.has(v.id)).map(v=>({id:v.id,label:displayName(v)}))
    .sort((a,b)=>a.label.localeCompare(b.label,"ko"));
}
