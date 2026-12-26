import {dayTitle,display,fragment,observation,time,windName} from "./model.js";
import {airLimits,speedLimits,applies,available,cap,chill,deltaPhrase,labLink,measured,nearestReading,parseLab,presets,windSamples} from "./chill.js";
import {animate,posterFrame} from "./weather-scene.js";
import {draw,H,W} from "./paint.js";
import {landscape} from "./landscape.js";

const $=id=>document.getElementById("lab-"+id);
const say=(key,value)=>{$(key).textContent=value};
const degree=n=>display(n,"°C");
const breeze=n=>display(n," m/s");
const units={air:degree,speed:breeze};
const limits={air:airLimits,speed:speedLimits};

function renderCurve(state){
  const svg=$("curve"),width=svg.clientWidth,height=svg.clientHeight;
  if(!width||!height||state.speed==null)return;
  const {air,speed}=state;
  const samples=windSamples(air,[0,13,14,...Array.from({length:143},(_,i)=>16+i*2)]);
  const floor=Math.floor(Math.min(air-90,samples.at(-1)[1])/50)*50,top=Math.ceil((air+15)/50)*50;
  const x=v=>40+(v/300)*(width-57);
  const y=v=>35+(top-v)/(top-floor)*(height-65);
  const value=chill(air,speed),px=x(speed),py=y(value);
  const path=samples.map(([s,n],i)=>(i?"L":"M")+x(s).toFixed(1)+" "+y(n).toFixed(1)).join("");
  const safe=Math.min(Math.max(px,94),width-68),txt=breeze(speed)+"  ·  "+degree(value);
  const grid=[];
  for(let t=top;t>=floor;t-=50){
    grid.push('<path d="M40 '+y(t)+'H'+(width-17)+'" stroke="#304c69" stroke-dasharray="3 4"/>',
      '<text x="33" text-anchor="end" y="'+(y(t)+4)+'">'+degree(t).replace(".0°C","°")+'</text>');
  }
  for(let s=0;s<=300;s+=width<390?100:50){
    grid.push('<text text-anchor="'+(s===300?"end":"middle")+'" x="'+(x(s)+(s===300?16:0))+'" y="'+(height-6)+'">'+s/10+(s===300?" m/s":"")+'</text>');
  }
  svg.setAttribute("aria-label","기온 "+degree(air)+", 풍속 "+breeze(speed)+", 체감온도 "+degree(value));
  svg.innerHTML='<defs><linearGradient id="lab-fill" x1="0" x2="0" y1="0" y2="1">'+
    '<stop stop-color="#3fe2ff" stop-opacity=".33"/><stop offset="1" stop-color="#3fe2ff" stop-opacity=".02"/></linearGradient></defs>'+
    grid.join("")+'<path d="'+path+'V'+(height-30)+'H40Z" fill="url(#lab-fill)"/><path d="'+path+'" fill="none" stroke="#75edff" stroke-width="2.7" stroke-linejoin="round"/>'+
    '<path d="M'+px+' 27V'+(height-30)+'" stroke="#f8ff88" stroke-dasharray="3 3"/>'+
    '<circle cx="'+px+'" cy="'+py+'" r="6" fill="#f8ff88" stroke="#102330" stroke-width="2"/>'+
    '<rect x="'+(safe-68)+'" y="1" width="136" height="25" rx="6" fill="#f8ff88"/>'+
    '<text class="lab-point" x="'+safe+'" y="18" text-anchor="middle">'+txt+'</text>';
}
function makePresets(stations){
  const root=$("presets");
  const io=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting)continue;
      const canvas=entry.target;
      const state=measured(stations,presets[Number(canvas.dataset.i)]);
      const c=canvas.getContext("2d");
      c.scale(canvas.width/W,canvas.height/H);
      posterFrame(draw(c),landscape(state.id,state.hour,canvas.width/W),state);
      io.unobserve(canvas);
    }
  },{rootMargin:"1650px 0px"});
  for(const [i,p] of presets.entries()){
    const site=stations.find(s=>s.id===p.id);
    const a=document.createElement("a"),thumb=document.createElement("canvas");
    thumb.width=440;thumb.height=250;thumb.setAttribute("aria-hidden","true");thumb.dataset.i=i;
    const h=document.createElement("b"),meta=document.createElement("span");
    h.textContent=p.label;meta.textContent=site.name+" · "+time(p.hour);
    a.href=labLink(p);
    a.append(thumb,meta,h);root.append(a);io.observe(thumb);
  }
}
export function lab({stations,find,go,remember,tease,atMap}){
  let state,site,row,queue,entry;
  const scene=animate($("scene"));
  const opposite=()=>state.day==="now"?"prev":"now";
  const write=()=>{clearTimeout(queue);remember()};
  function motion(){
    $("motion").setAttribute("aria-label",scene.isPaused()?"그림 움직임 재생":"그림 움직임 멈추기");
    $("motion").classList.toggle("stopped",scene.isPaused());
  }
  function update(){
    const {air,speed}=state,result=chill(air,speed),gap=result-row[1];
    const same=air===row[0]&&speed===row[2];
    const context=dayTitle(state.day)+" "+time(state.hour)+"의 관측값";
    $("result").innerHTML=display(result)+'<small>°C</small>';
    $("result").classList.toggle("warmer",gap>0);
    $("result").classList.toggle("colder",gap<0);
    $("reset").disabled=same;
    $("calm").disabled=speed===0;
    $("half").disabled=speed===Math.round(row[2]/2);
    $("diff").className=gap===0?"":gap>0?"warmer":"colder";
    say("diff",same?"당시 기온보다 "+deltaPhrase(result-air):
      context+(gap===0?"과 같아요":"보다 "+deltaPhrase(gap)));
    if(same&&result===air)say("diff","관측 기온과 체감온도가 같아요");
    for(const key of ["air","speed"]){
      const input=$(key),value=state[key],format=units[key],label=format(value);
      const ref=row[key==="air"?0:2];
      input.value=value;
      input.setAttribute("aria-valuetext",label);
      const pct=n=>100*(n-Number(input.min))/(input.max-input.min)+"%";
      input.parentElement.style.setProperty("--part",pct(value));
      input.parentElement.style.setProperty("--actual",pct(ref));
      input.parentElement.classList.toggle("shift",ref!==value);
      say(key+"-text",label);
      for(const btn of document.querySelectorAll('[data-step="'+key+'"]')){
        btn.disabled=cap(value+Number(btn.dataset.dir),limits[key])===value;
      }
    }
    $("track").value=speed;$("track").setAttribute("aria-valuetext",breeze(speed)+" · 체감 "+degree(result));
    const cooling=air-result;
    const response=air>100?"기온이 10°C를 넘으면 겨울철 체감온도 식을 적용하지 않아요. 이 실험에서는 기온을 그대로 표시해요.":
      !applies(air,speed)?"지금 풍속은 시속 4.8km 이하예요. 바람을 조금 더 세게 하면 체감온도와 기온이 벌어지기 시작해요.":
      cooling===0?"이 조건에서 계산한 체감온도는 기온과 같아요.":
      "기온이 "+degree(air)+"일 때 바람이 없으면 체감온도도 같아요. "+breeze(speed)+"로 바람이 불면 "+degree(cooling)+" 낮아져요.";
    say("effect-copy",response);
    $("scene").setAttribute("aria-label",site.name+" 관측대 그림. 실험 기온 "+degree(air)+", 풍속 "+breeze(speed)+", 체감온도 "+degree(result));
    scene.show(state);renderCurve(state);
  }
  function select(next){
    state=next;site=stations.find(s=>s.id===state.id);row=site[state.day][state.hour];
    say("name",site.name);$("station").setAttribute("aria-label",site.name+" · 실험 지점 바꾸기");
    $("day").value=state.day;$("hour").value=state.hour;
    $("source").href=observation(state.day,state.hour);
    document.getElementById("source-now").href=$("source").href;
    document.getElementById("station-link").href=$("source").href;
    $("fly").href="#flight/s/"+state.id+"/"+(state.day==="now"?26:25)+"/"+state.hour;
    say("actual-air",degree(row?.[0]));say("actual-speed",breeze(row?.[2]));say("actual-feel",degree(row?.[1]));
    say("direction",windName(row?.[3])||"풍속");
    const ok=available(row),near=site[opposite()][state.hour]?.[2];
    $("page").classList.toggle("lab-missing",!ok);
    $("empty").hidden=ok;$("active").hidden=$("effect").hidden=!ok;$("save").disabled=!ok;
    $("yesterday").disabled=near==null;
    say("yesterday",state.day==="now"?"전날 풍속":"다음 날 풍속");
    $("yesterday").title=near==null?"같은 시각의 풍속 기록이 없습니다":dayTitle(opposite())+" 같은 시각 "+breeze(near);
    $("nearest").hidden=true;
    if(!ok){
      scene.close();
      const h=nearestReading(site,state.day,state.hour);
      say("gap",site.name+" "+dayTitle(state.day)+" "+time(state.hour)+"에는 "+(row?"바람":"관측")+" 기록이 없어 실험할 수 없습니다.");
      $("nearest").hidden=h==null;say("nearest","가까운 "+time(h)+" 기록으로 이동");
    }else update();
    write();
  }
  function choose(patch){select(measured(stations,{...state,...patch}))}
  function adjust(patch,intermediate){
    if(!available(row))return;
    Object.assign(state,patch);update();
    if(!intermediate)write();else{clearTimeout(queue);queue=setTimeout(write,290)}
  }
  for(const item of ["prev","now"])$("day").add(new Option("12월 "+dayTitle(item),item));
  for(let i=0;i<24;i++)$("hour").add(new Option(time(i),String(i)));
  $("station").onclick=()=>find({current:state.id,title:"체감온도를 실험할 지점",view:{...state,metric:1},done:id=>choose({id})});
  $("day").onchange=e=>choose({day:e.target.value});
  $("hour").onchange=e=>choose({hour:+e.target.value});
  $("map").onclick=()=>go(fragment({...state,metric:1}));
  $("nearest").onclick=()=>choose({hour:nearestReading(site,state.day,state.hour)});
  $("reset").onclick=()=>choose({});
  $("calm").onclick=()=>adjust({speed:0});
  $("half").onclick=()=>adjust({speed:Math.round(row[2]/2)});
  $("yesterday").onclick=()=>adjust({speed:site[opposite()][state.hour][2]});
  for(const input of [$("air"),$("speed"),$("track")]){
    input.oninput=()=>adjust({[input===$("air")?"air":"speed"]:+input.value},true);
    input.onchange=write;
  }
  for(const btn of document.querySelectorAll("[data-step]")){
    btn.onclick=()=>{
      const {dir,step}=btn.dataset;
      adjust({[step]:cap(state[step]+Number(dir),limits[step])});
    };
  }
  $("save").onclick=async()=>{
    const settings={...state},station=site;
    const current=entry;
    try{
      $("save").disabled=true;
      const {saveCard}=await import("./lab-card.js");
      await document.fonts.ready;
      if(entry===current&&labLink(state)===labLink(settings)){
        await saveCard(station,settings,scene);tease("실험 카드를 이미지로 만들었어요");
      }
    }catch{tease("이미지를 저장하지 못했어요. 다시 시도해 주세요.")}
    finally{if(entry===current)$("save").disabled=!available(row)}
  };
  $("scene").addEventListener("animationchange",motion);
  $("motion").onclick=()=>scene.pause(!scene.isPaused());
  new ResizeObserver(()=>{if(state&&entry)renderCurve(state)}).observe($("curve"));
  motion();makePresets(stations);
  return {
    open(hash){
      entry={};
      select(parseLab(hash,stations,atMap()));
    },
    hash:()=>labLink(state),
    text:()=>site.name+" "+dayTitle(state.day)+" "+time(state.hour)+(available(row)?
      " · 기온 "+degree(state.air)+", 풍속 "+breeze(state.speed)+"일 때 체감온도 "+degree(chill(state.air,state.speed)):
      " · 체감온도 기록 없음"),
    close(){clearTimeout(queue);entry=null;scene.close()}
  };
}
