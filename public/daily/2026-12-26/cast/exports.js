import {icon,el} from "./panel.js";
import {describe,stamp} from "./story.js";
import {compose} from "./reel.js";
import {melody} from "./notes.js";
import {bounded,movie,mp4Available,stop} from "./encode.js";

const formats={
  hd:["MP4","720 × 1280","16초 · 24프레임/초"],
  full:["MP4 고화질","1080 × 1920","16초 · 24프레임/초"],
  gif:["움직이는 GIF","360 × 640","16초 · 소리 없음"],
  picture:["엽서 PNG","1080 × 1920","기온과 바람 · 영상 QR"]
};
function settings(){
  return `<div class="cs-dialog-head">
    <h2 id="cs-dialog-title">내 파일 만들기</h2>
    <button id="cs-dismiss" aria-label="닫기">${icon("close")}</button>
  </div>
  <p id="cs-note"></p>
  <section id="cs-choose">
    <fieldset id="cs-options"><legend class="sr">파일 형식</legend>
    ${Object.entries(formats).map(([k,[label,size,extra]])=>`<label id="cs-row-${k}">
      <input name="cs-file" value="${k}" type="radio">
      <span><b>${label}</b><small>${extra}</small></span><span>${size}</span>
    </label>`).join("")}
    </fieldset>
    <p id="cs-compat" role="status"></p>
    <label id="cs-track"><input type="checkbox" id="cs-audio">음악 포함 <small id="cs-track-name">〈다음 역은 겨울〉</small></label>
    <button id="cs-make" class="cs-fill"></button>
    <p>파일은 이 브라우저에서 만들어요. 닫으면 작업이 취소됩니다.</p>
  </section>
  <section id="cs-busy" hidden>
    <h3 id="cs-progress-title" aria-live="polite">그림을 그리는 중</h3>
    <progress max="100" id="cs-progress" aria-label="파일 생성 진행률"></progress>
    <span id="cs-progress-num"></span>
    <p>완료될 때까지 이 화면을 열어 두세요.</p>
    <button id="cs-cancel">그만 만들기</button>
  </section>
  <section id="cs-done" hidden>
    <h3 id="cs-ready" aria-live="polite"></h3>
    <div id="cs-proof"></div>
    <button id="cs-swap" hidden></button>
    <div class="cs-delivery">
      <button id="cs-send">${icon("share")}공유</button>
      <a id="cs-download" class="cs-fill">${icon("save")}파일 다운로드</a>
    </div>
    <p id="cs-shared" role="status"></p>
    <button id="cs-again">다른 형식으로 만들기</button>
  </section>`;
}
function picture(render){
  const c=document.createElement("canvas");
  c.width=1080;c.height=1920;
  render(c,0,true);
  return new Promise((ok,fail)=>c.toBlob(b=>b?ok(b):fail(Error("PNG unavailable")),"image/png"));
}
function filename(s,format,music){
  const ext=format==="gif"?"gif":format==="picture"?"png":"mp4";
  const bits=s.music?["20261226",s.name,"기온오르골",s.train+1,format]:["20261226",s.name,String(s.hour).padStart(2,"0")+"시",s.label,s.train+1,format];
  if(ext==="png"&&s.music)bits.splice(3,0,stamp(s.hour));
  if(ext==="mp4"&&!music)bits.push("mute");
  return bits.join("-")+"."+ext;
}
export function files(){
  const dialog=el("dialog");
  dialog.innerHTML=settings();
  const inputs=[...el("options").querySelectorAll("input")];
  const checked=()=>inputs.find(b=>b.checked)?.value;
  const video=k=>k==="hd"||k==="full";
  const checkbox=el("audio");
  let gate,story,url,media,file,loading,issue;
  function offer(){
    if(!gate||gate.signal.aborted)return;
    const fmt=checked();
    const mp=video(fmt);
    el("track").hidden=!mp;
    el("make").disabled=loading||!fmt;
    el("make").textContent=loading?"지원 형식 확인 중":formats[fmt][0]+" 만들기";
    el("compat").textContent=issue||(
      loading?"이 브라우저에서 만들 수 있는 파일을 확인하고 있어요.":
      inputs[0].disabled?"이 브라우저에서는 GIF나 PNG로 저장할 수 있어요.":
      inputs[1].disabled?"이 브라우저의 MP4는 720 × 1280으로 만들 수 있어요.":"");
  }
  function phase(key,focus){
    for(const k of ["choose","busy","done"])el(k).hidden=key!==k;
    dialog.scrollTop=0;
    if(focus)el(focus).focus({preventScroll:true});
  }
  function release(){
    if(media){
      media.pause?.();media.removeAttribute("src");media.load?.();media.remove();media=null;
    }
    el("proof").replaceChildren();
    el("swap").hidden=true;el("swap").onclick=null;
    if(url){
      const old=url;url=null;
      setTimeout(()=>URL.revokeObjectURL(old),2200);
    }
    el("download").removeAttribute("href");file=null;
  }
  function close(){
    gate?.abort();gate=null;
    if(dialog.open)dialog.close();
    release();story=null;
  }
  function ready(blob,format,render){
    url=URL.createObjectURL(blob);
    const filenameHere=filename(story,format,checkbox.checked);
    const isVideo=video(format);
    media=document.createElement(isVideo?"video":"img");
    if(isVideo){media.controls=true;media.playsInline=true;media.preload="metadata"}
    else media.alt=describe(story)+(format==="picture"?" 엽서":" 움직이는 그림");
    media.setAttribute("aria-label","완성본 · "+describe(story));media.src=url;
    el("proof").replaceChildren(media);
    if(format==="gif"){
      const single=document.createElement("canvas"),button=el("swap");
      single.width=360;single.height=640;single.setAttribute("aria-hidden","true");render(single,0);
      el("proof").append(single);
      const play=animate=>{
        media.hidden=!animate;single.hidden=animate;
        button.textContent=animate?"움직임 멈추기":"움직이는 그림 보기";
      };
      button.hidden=false;
      button.onclick=()=>play(media.hidden);
      play(!matchMedia("(prefers-reduced-motion: reduce)").matches);
    }
    el("download").href=url;el("download").download=filenameHere;
    el("ready").textContent=formats[format][0]+" 완성 · "+(blob.size/1e6).toFixed(1)+" MB";
    el("shared").textContent=isVideo?(checkbox.checked?"음악 포함":"소리 없음")+" · 16초":"";
    el("send").hidden=true;
    try{
      file=new File([blob],filenameHere,{type:blob.type});
      el("send").hidden=!navigator.share||!navigator.canShare?.({files:[file]});
    }catch{/* The download link also works without the Share API. */}
    phase("done","download");
  }

  function retry(message){
    gate?.abort();gate=new AbortController();
    issue=message;release();offer();phase("choose","dismiss");
  }
  async function make(){
    const fmt=checked();
    if(!gate||loading||!fmt||el("choose").hidden)return;
    const {signal}=gate;
    const progress=f=>{
      if(signal.aborted)return;
      const n=Math.floor(100*f);
      el("progress").value=n;el("progress-num").textContent=n+"%";
      el("progress-title").textContent=n>96?"파일을 정리하는 중":formats[fmt][0]+" 만드는 중";
    };
    phase("busy","cancel");progress(0);issue="";
    let render;
    try{
      if(document.fonts)await bounded(document.fonts.ready,signal);
      await bounded(new Promise(ok=>requestAnimationFrame(ok)),signal);
      const width=fmt==="full"||fmt==="picture"?1080:720;
      render=compose(story,width/720);
      const options={width,sound:checkbox.checked,signal,progress,music:story.music?melody(story.id):undefined};
      let blob;
      if(fmt==="picture")blob=await bounded(picture(render),signal);
      else if(fmt==="gif"){
        const {animated}=await bounded(import("./animated.js"),signal);
        blob=await animated(render,options);
      }else blob=await movie(render,options);
      stop(signal);
      ready(blob,fmt,render);
    }catch{
      if(signal.aborted)return;
      const alternative=fmt==="full"&&!inputs[0].disabled?0:video(fmt)?2:3;
      inputs[alternative].checked=true;
      retry(formats[fmt][0]+" 만들기가 중단됐어요. "+(fmt==="picture"?"화면을 다시 열어 주세요.":"다른 형식으로 다시 시도해 보세요."));
    }finally{render?.dispose()}
  }
  async function show(s,sound){
    if(dialog.open)return;
    story=s;gate=new AbortController();const {signal}=gate;
    el("note").textContent=describe(s);
    el("track-name").textContent=s.music?"〈"+s.name+" 기온 오르골〉":"〈다음 역은 겨울〉";
    el("row-picture").querySelector("small").textContent=s.music?stamp(s.hour)+" 두 날의 기온 · 연주 QR":"기온과 바람 · 영상 QR";
    checkbox.checked=sound;
    loading=true;issue="";
    for(const input of inputs){input.checked=false;input.disabled=true}
    offer();phase("choose");
    dialog.showModal();el("dismiss").focus({preventScroll:true});
    const [hd,full]=await bounded(Promise.all([mp4Available(),mp4Available(1080,1920)]),signal,3500).catch(()=>[false,false]);
    if(signal.aborted)return;
    inputs[0].disabled=!hd;
    inputs[1].disabled=!(hd&&full);
    inputs[2].disabled=inputs[3].disabled=false;
    inputs[hd?0:2].checked=true;
    loading=false;offer();
  }
  el("send").onclick=async()=>{
    if(!file)return;
    const current=file;
    media?.pause?.();
    try{await navigator.share({files:[file]})}
    catch(e){
      if(e.name!=="AbortError"&&file===current)el("shared").textContent="공유 창을 열지 못했어요. 파일을 내려받아 주세요.";
    }
  };
  el("make").onclick=make;el("dismiss").onclick=close;
  el("cancel").onclick=()=>retry("파일 만들기를 취소했어요.");
  el("again").onclick=()=>retry("");
  el("options").onchange=()=>{issue="";offer()};
  dialog.addEventListener("close",()=>{if(!dialog.open)close()});
  dialog.addEventListener("click",e=>{
    if(e.target!==dialog)return;
    const p=dialog.getBoundingClientRect();
    if(e.clientX<p.left||e.clientX>p.right||e.clientY<p.top||e.clientY>p.bottom)close();
  });
  return {show,close};
}
