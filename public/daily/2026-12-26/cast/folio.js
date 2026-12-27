import {paper,pageWidth,pageHeight,rail,concertLink} from "./paper.js";
import {cell,score,timing,noteName} from "./notes.js";
import {el,icon,press} from "./panel.js";
import {stamp,value} from "./story.js";

function controls(){
  return `<div class="cs-binding">
    <div>
      <div class="cs-book-title">
        <h3 id="cs-bookname"></h3>${icon("down")}
        <select id="cs-site" aria-label="다른 지점 악보 보기"></select>
      </div>
      <button id="cs-print">인쇄</button>
      <button id="cs-copy">${icon("save")}PNG<span> 저장</span></button>
      <button id="cs-fold" aria-label="악보 닫기">${icon("close")}</button>
    </div>
    <div>
      <button id="cs-perform"></button>
      <div id="cs-now-playing">
        <b></b><span></span><span></span>
      </div>
      <button id="cs-magnify"></button>
    </div>
    <p id="cs-help">악보의 시각을 누르면 거기서부터 연주해요.</p>
    <p id="cs-file-error" role="status"></p>
  </div>
  <div id="cs-holder" tabindex="0" role="region" aria-label="악보와 연주할 시각 선택" aria-describedby="cs-help">
    <div id="cs-notepaper"></div>
  </div>`;
}
function windows(notes){
  return Array.from({length:24},(_,h)=>{
    const {x,y,w,h:height}=rail(h);
    const caption=notes.slice(h*2,h*2+2).map(n=>(25+n.part)+"일 "+value(n.temperature)+" "+noteName(n.key)).join(", ");
    const style="left:"+x/pageWidth*100+"%;top:"+y/pageHeight*100+"%;width:"+w/pageWidth*100+"%;height:"+height/pageHeight*100+"%";
    return `<button style="${style}" class="cs-pair" data-bar="${h}" aria-label="${stamp(h)}부터 듣기 · ${caption}"></button>`;
  }).join("");
}
function png(s){
  const canvas=document.createElement("canvas");
  canvas.width=pageWidth*2;canvas.height=pageHeight*2;
  const ctx=canvas.getContext("2d");
  if(!ctx)throw Error("No canvas");
  ctx.scale(2,2);
  paper(s,ctx);
  return new Promise((ok,fail)=>canvas.toBlob(data=>data?ok(data):fail(Error("No PNG")),"image/png"))
    .finally(()=>{canvas.width=canvas.height=1});
}

export function folio(player,stations,pick){
  const book=document.createElement("dialog");
  book.id="cs-book";book.setAttribute("aria-labelledby","cs-bookname");
  book.innerHTML=controls();el("app").append(book);
  const surface=el("notepaper"),viewport=el("holder"),now=el("now-playing"),play=el("perform");
  const site=el("site");
  for(const s of stations)site.add(new Option(s.name,s.id+""));
  const pressReady=el("copy"),magnifier=el("magnify");
  const printed=document.createElement("div");
  printed.id="cs-printout";printed.setAttribute("aria-hidden","true");
  document.body.append(printed);
  let tale,notes,pairs=[],current=-1,wide=false,lastMode="",generation=0;
  const visible=()=>book.open;
  function follow(h,forced=false){
    if(!book.open)return;
    const box=pairs[h].getBoundingClientRect(),window=viewport.getBoundingClientRect();
    const inView=box.left>=window.left&&box.right<=window.right&&box.top>=window.top&&box.bottom<=window.bottom;
    if(!forced&&inView)return;
    viewport.scrollLeft+=box.left+box.width/2-window.left-viewport.clientWidth/2;
    viewport.scrollTop+=box.top+box.height/2-window.top-viewport.clientHeight/2;
  }
  function zoom(on,move=true){
    wide=on;
    viewport.classList.toggle("cs-zoom",on);
    press(magnifier,on);
    magnifier.textContent=on?"축소":"확대";
    if(move)follow(current>>1,true);
  }
  function cue(t,running,audible){
    if(!book.open||!tale)return;
    const mode=running?"일시정지":t>=16?"다시 연주":"연주";
    if(lastMode!==mode){
      play.textContent=mode;lastMode=mode;
      play.dataset.playing=running?"yes":"no";
    }
    if(running&&!audible&&el("file-error").hidden)notice("소리를 불러오지 못했어요. 악보로 계속 볼 수 있어요.");
    const index=cell(t);
    if(index===current&&t<16)return;
    if(current>=0)pairs[current>>1].removeAttribute("aria-current");
    const prev=current;
    current=index;
    const h=current>>1;
    pairs[h].setAttribute("aria-current","time");
    pairs[h].dataset.voice=t>=16?"end":current%2;
    now.querySelector("b").textContent=stamp(h);
    for(const [i,n] of now.querySelectorAll("span").entries()){
      const r=notes[h*2+i];
      n.classList.toggle("cs-active",t<16&&i===current%2);
      n.textContent=(i+25)+"일 "+value(r.temperature)+" "+noteName(r.key);
    }
    if(running&&(prev>>1)!==h&&!matchMedia("(prefers-reduced-motion: reduce)").matches)follow(h);
  }
  function open(s){
    ++generation;
    const opened=book.open;
    player.pause();tale=s;notes=score(s.site);current=-1;
    site.value=s.site.id;
    const page=paper(s);
    surface.innerHTML=page+windows(notes);
    printed.innerHTML=page;
    const link=document.createElement("a");
    link.href=concertLink(s);link.setAttribute("aria-label",s.name+" 기온 오르골 열기");
    printed.append(link);
    pairs=[...surface.querySelectorAll("[data-bar]")];
    el("bookname").textContent=s.name+" 기온 악보";
    el("file-error").textContent="";el("file-error").hidden=true;pressReady.disabled=false;
    if(!opened){zoom(false,false);book.showModal()}
    document.body.classList.add("cs-paper-open");
    cue(player.position(),false,true);
    if(!opened){
      viewport.scrollTop=0;viewport.scrollLeft=0;
      play.focus({preventScroll:true});
    }
    if(opened||current>0)follow(current>>1);
  }
  function close(){
    if(!tale)return;
    ++generation;
    if(book.open)book.close();
    document.body.classList.remove("cs-paper-open");
    player.pause();tale=null;notes=null;
    pairs=[];current=-1;lastMode="";
    surface.replaceChildren();printed.replaceChildren();
  }
  function listen(h){
    el("file-error").textContent="";el("file-error").hidden=true;
    player.listen(h===undefined?player.position():timing(h,0));
  }
  function notice(msg){el("file-error").hidden=false;el("file-error").textContent=msg}
  site.onfocus=()=>player.pause();
  site.onchange=()=>{
    const id=+site.value;
    if(tale&&id!==tale.id&&stations.some(s=>s.id===id))open(pick(id));
  };
  el("fold").onclick=close;
  book.oncancel=e=>{e.preventDefault();close()};
  book.onclose=()=>{if(!book.open)close()};
  book.addEventListener("click",e=>{
    if(e.target!==book)return;
    const r=book.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
  });
  play.onclick=()=>{if(play.dataset.playing==="yes")player.pause();else listen()};
  magnifier.onclick=()=>zoom(!wide);
  surface.onclick=e=>{
    const b=e.target.closest("[data-bar]");
    if(b)listen(+b.dataset.bar);
  };
  surface.onkeydown=e=>{
    const h=+e.target.dataset.bar;
    if(!Number.isInteger(h))return;
    const shift={ArrowLeft:-1,ArrowRight:1,ArrowUp:-6,ArrowDown:6,Home:-23,End:23};
    if(!Object.hasOwn(shift,e.key))return;
    e.preventDefault();if(play.dataset.playing==="yes")player.pause();
    const n=Math.min(23,Math.max(0,h+shift[e.key]));
    pairs[n].focus({preventScroll:true});follow(n);
  };
  el("print").onclick=()=>{
    player.pause();
    try{window.print()}catch{notice("인쇄 창을 열 수 없어요. PNG로 저장해 주세요.")}
  };
  pressReady.onclick=async()=>{
    const n=generation,s=tale;
    player.pause();pressReady.disabled=true;
    try{
      if(document.fonts)await document.fonts.ready;
      if(n!==generation)return;
      const image=await png(s);
      if(n!==generation)return;
      const a=document.createElement("a");
      a.href=URL.createObjectURL(image);a.download="20261226-"+s.name+"-기온악보-"+(s.train+1)+".png";
      document.body.append(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(a.href),60000);
    }catch{if(n===generation)notice("그림을 만들 수 없어요. 인쇄 메뉴에서 PDF로 저장해 주세요.")}
    finally{if(n===generation)pressReady.disabled=false}
  };
  return {open,close,cue,visible};
}
