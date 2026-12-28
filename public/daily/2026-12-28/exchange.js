import {icon} from "./design.js?v=dadbb86dd923";

export function exchange(){
 return `<section class="spread js" id="switch" aria-labelledby="switchTitle">
 <div class="exchange-cover" id="switch-cover">
  <picture aria-hidden="true"><source media="(max-width:740px)" srcset="./art/booth-sm.webp"><img loading="lazy" decoding="async" width="1942" height="809" src="./art/booth.webp" alt=""></picture>
  <div class="exchange-in">
   <p class="exchange-label">회선 퍼즐 <i></i> 3단계 · 27판</p>
   <h2 id="switchTitle">시계탑 교환실</h2>
   <p>회선을 돌려 캠퍼스에 불을 켜세요.<br>자정을 넘긴 의왕에서 저녁 7시까지.</p>
   <div><button class="primary" id="switch-enter">첫 회선 열기 ${icon("arrow",17)}</button>
   <button id="switch-choose">판 선택 ${icon("list",16)}</button></div>
   <span id="switch-progress"></span>
  </div>
 </div>
 <div id="exchange" hidden></div>
 <span class="sr" id="exchange-msg" role="status"></span>
 </section>`;
}
const key="exchange1";
export function wireSwitch(model,options){
 const $=q=>document.querySelector(q);
 const enter=$("#switch-enter"),choose=$("#switch-choose"),main=$("#exchange");
 let ui=null,opening=0;
 function cover(){
   const progress=options.storage.get(key);
   const n=Array.isArray(progress?.rank)?progress.rank.slice(0,27).filter(v=>[1,2,3].includes(v)).length:0;
   const active=!!progress?.runs&&Object.keys(progress.runs).length>0;
   enter.innerHTML=(n===27?"다시 도전":active||n?"이어서 연결":"첫 회선 열기")+" "+icon("arrow",17);
   $("#switch-progress").textContent=active||n?"연결 완료 "+n+" / 27":"";
 }
 function hide(){
   opening++;
   ui?.pause();
   main.hidden=true;
   $("#switch-cover").hidden=false;
   enter.disabled=choose.disabled=false;
   cover();
 }
 async function open(code,menu=false){
   const token=++opening;
   options.interrupt();
   enter.disabled=choose.disabled=true;
   $("#exchange-msg").textContent="교환실을 불러옵니다.";
   try{
     const game=await import("./switch.js?v=89a876a9e177");
     if(token!==opening)return;
     if(!ui)ui=game.connect(main,model,{...options,key,close(){
        history.replaceState(null,"","#switch");
        hide();enter.focus({preventScroll:true});options.jump("switch");
     }});
     $("#switch-cover").hidden=true;main.hidden=false;
     ui.activate(code,menu);
     $("#exchange-msg").textContent="";
   }catch{
     if(token!==opening)return;
     hide();
     const error="교환실을 열지 못했습니다. 연결 상태를 확인하고 다시 열어 주세요.";
     $("#exchange-msg").textContent=error;options.notify(error);
   }finally{
     if(token===opening)enter.disabled=choose.disabled=false;
   }
 }
 enter.onclick=()=>open("");
 choose.onclick=()=>open("",true);
 cover();
 return {
  visit(hash){
   if(/^switch\/(0[1-9]|1\d|2[0-7])$/.test(hash)){open(hash);return true;}
   if(hash==="switch"&&!main.hidden){hide();options.jump("switch");return true;}
   opening++;enter.disabled=choose.disabled=false;
   return false;
  },
  clear(){
    options.storage.remove(key);
    ui?.destroy();ui=null;main.replaceChildren();hide();
    if(location.hash.startsWith("#switch/"))history.replaceState(null,"","#switch");
  }
 };
}
