import {stamp} from "./logic.js?v=d0492f8527b4";

// Compare publication times. The wall clock never decides an outcome.
export function editionState(value,asOf) {
 const at=value.trim();
 if(!/^20\d\d-(?:0[1-9]|1[012])-(?:0[1-9]|[12]\d|3[01])T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d\+09:00$/.test(at))throw Error("edition");
 const t=Date.parse(at),day=new Date(t+9*3600000).toISOString().slice(0,10);
 if(!Number.isFinite(t)||day!==at.slice(0,10))throw Error("edition day");
 return {at,state:at===asOf?"same":at>asOf?"new":"stale"};
}
// Use the edition in the open tab, even if several releases have elapsed.
export function compareFragment(asOf){
 return "#ledger?"+new URLSearchParams({since:asOf.slice(8,16).replace("T","-")});
}
export function wireEdition(edition,fragment){
 const button=document.querySelector("#edition-check"),output=document.querySelector("#edition-reply");
 const status=output.querySelector("[role=status]"),open=output.querySelector("#edition-open"),diff=output.querySelector("#edition-diff");
 function destination(at,hash=fragment()){
   const url=new URL(location.pathname,location.origin);
   url.searchParams.set("v",at.replace(/\D/g,"").slice(0,14));
   url.hash=hash;
   return String(url);
 }
 button.onclick=async()=>{
  if(button.disabled)return;
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
  button.disabled=true;
  output.classList.add("active");
  for(const a of [open,diff]){a.hidden=true;a.onclick=null;a.removeAttribute("href");}
  status.textContent="공개판과 비교 중입니다.";
  try{
   const response=await fetch("./edition.txt?check="+Date.now(),{
    cache:"no-store",mode:"same-origin",credentials:"omit",redirect:"error",referrerPolicy:"no-referrer",signal:controller.signal
   });
   if(!response.ok)throw Error("edition status");
   const item=editionState(await response.text(),edition.asOf);
   if(item.state==="new"){
    status.textContent=stamp(item.at)+"에 자료가 갱신됐습니다.";
    diff.href=destination(item.at,compareFragment(edition.asOf));diff.hidden=false;
    diff.setAttribute("aria-label",stamp(edition.asOf)+" 판 이후 달라진 28일 소집 기록만 보기");
    open.href=destination(item.at);open.hidden=false;
    open.onclick=()=>{open.href=destination(item.at);};
   }else if(item.state==="same"){
    status.textContent="지금 보고 있는 기록이 최신 공개판입니다.";
   }else status.textContent="공개판이 갱신 중입니다. 잠시 뒤 다시 확인해 주세요.";
  }catch{
   status.textContent="새 기록을 확인할 수 없습니다. 연결 상태를 확인해 주세요.";
  }finally{
   clearTimeout(timer);button.disabled=false;
  }
 };
}
