import {score,melody,noteName,midi,cell,atTime,timing} from "./notes.js";
import {el,icon} from "./panel.js";
import {stamp,value} from "./story.js";

function label(row){
  return [stamp(row.hour),25+row.part+"일",value(row.temperature),noteName(row.key)].join(" ");
}
function staff(pair){
  return pair.map(n=>{
    const pos=n.key==null?0:(n.key-48)/46*81;
    return `<i ${n.key==null?'class="cs-rest"':'style="bottom:'+pos+'%"'}></i>`;
  }).join("");
}
function keycaps(sheet){
  return Array.from({length:24},(_,i)=>{
    const pair=sheet.slice(i*2,i*2+2);
    const brief=pair.map(label).join(" · ");
    return `<button data-box="${i}" title="${brief}">
      <span aria-hidden="true">${staff(pair)}</span><b>${String(i).padStart(2,"0")}</b><i class="sr">시부터 듣기 · ${brief}</i></button>`;
  }).join("");
}
export function keyboard(from){
  const panel=el("score");
  panel.innerHTML=`<h3>기온으로 만든 두 선율</h3>
    <p>한 시각마다 25일을 먼저, 26일을 다음에 연주해요. 기온이 낮을수록 낮은 음이 나고 기록이 비면 그 음은 쉬어요.</p>
    <div id="cs-tuning">
      <span id="cs-beat">00시</span>
      ${[25,26].map((n,i)=>`<div data-voice="${i}"><b>${n}일</b><strong></strong><small></small></div>`).join("")}
    </div>
    <div class="cs-kbd-head"><b>들을 시각 선택</b><span>0°C부터 2°C마다 한 음씩</span></div>
    <div id="cs-keys"></div>
    <div class="cs-get">
      <button id="cs-paper" aria-haspopup="dialog"><svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 2h10l4 4v16H5Z"/><circle cx="10" cy="15" r="2.2"/><path d="M12 15V7l4 2"/></svg>악보 보기</button>
      <a id="cs-song" download>${icon("save")}음악 M4A</a>
      <button id="cs-midi">${icon("save")}<span>두 선율 </span>MIDI</button>
    </div>`;
  let site,sheet,keys=[],current=-1,ended=false;
  const notes=[...panel.querySelectorAll("[data-voice]")];
  const move=i=>from(timing(i,0));
  el("keys").onclick=e=>{
    const b=e.target.closest("[data-box]");
    if(b)move(+b.dataset.box);
  };
  el("keys").onkeydown=e=>{
    const i=+e.target.dataset.box;
    if(!Number.isInteger(i))return;
    const columns=keys.findIndex(b=>b.offsetTop>keys[0].offsetTop);
    const shifts={ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns,Home:-23,End:23};
    if(!Object.hasOwn(shifts,e.key))return;
    e.preventDefault();keys[Math.max(0,Math.min(23,i+shifts[e.key]))].focus();
  };
  el("midi").onclick=()=>{
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([midi(site)],{type:"audio/midi"}));
    a.download="20261226-"+site.name+"-두선율.mid";
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  };
  function set(s){
    if(site?.id===s.id)return;
    site=s;sheet=score(site);current=-1;
    el("keys").innerHTML=keycaps(sheet);
    keys=[...el("keys").children];
    el("song").href=melody(s.id);
    el("song").download="20261226-"+site.name+"-기온오르골.m4a";
  }
  function cursor(t){
    if(!sheet||(current===cell(t)&&ended===(t>=16)))return;
    ended=t>=16;
    const h=atTime(t);
    if(current>=0)keys[current>>1].removeAttribute("aria-current");
    current=cell(t);
    keys[h].setAttribute("aria-current","time");
    el("beat").textContent=stamp(h);
    notes.forEach((n,i)=>{
      const {temperature,key}=sheet[2*h+i];
      n.classList.toggle("cs-beating",current%2===i&&t<16);
      n.querySelector("strong").textContent=value(temperature);
      n.querySelector("small").textContent=noteName(key);
    });
  }
  return {set,cursor};
}
