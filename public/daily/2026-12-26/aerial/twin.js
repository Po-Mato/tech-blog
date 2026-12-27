import {time,display,rgb} from "../model.js";
import {card} from "../card.js";
import {journey} from "./journey.js";
import {pose,focus} from "./exposure.js";
import {twinLink} from "./album.js";
import {get,write,icon} from "./panel.js";
import {filtered} from "./prints.js";

export function weatherPair(a,b){
  const prev=a.day==="prev"?a:b,now=a.day==="now"?a:b;
  const delta=now.feel-prev.feel,temp=now.temp-prev.temp,speed=now.speed-prev.speed;
  const change=delta===0?"두 날의 체감온도는 같았어요.":"26일 체감온도는 "+display(Math.abs(delta),"°C")+" "+(delta<0?"낮아졌어요.":"높아졌어요.");
  const who=now.name+" · "+time(now.hour);
  const diff=(n,unit="°C")=>n===0?"같음":(n>0?"+":"")+display(n,unit);
  const rows=[
    ["체감온도",prev.chill,now.chill,diff(delta)],
    ["기온",prev.air,now.air,diff(temp)],
    ["풍속",display(prev.speed,"m/s"),display(now.speed,"m/s"),diff(speed,"m/s")],
    ["바람",prev.wind.split(" ")[0],now.wind.split(" ")[0],"—"]
  ];
  return {prev,now,change,who,delta,temp,speed,rows};
}
function form(data){
  const {who,rows,change}=data;
  return [
    '<div class="x-twins">',
      '<div class="x-pictures">',
        '<div id="x-splice">',
          '<div id="x-after"></div><div id="x-before"></div>',
          '<span class="x-left-date">25일 <b>'+data.prev.chill+'</b></span><span class="x-right-date">26일 <b>'+data.now.chill+'</b></span>',
          '<div class="x-handle" aria-hidden="true"><i>'+icon("left")+icon("right")+'</i></div>',
          '<input type="range" id="x-wipe" aria-label="25일 사진이 보이는 비율" min="0" max="100" step="1" value="50">',
        '</div>',
        '<div class="x-twins-buttons"><button id="x-only-prev">25일만</button><button id="x-split">'+icon("split")+' 반씩</button><button id="x-only-now">26일만</button></div>',
      '</div>',
      '<section class="x-values">',
        '<h4>'+who+'</h4><p>'+change+'</p>',
        '<table><caption class="sr">'+who+' 지상 관측 비교</caption>',
          '<thead><tr><th scope="col">관측</th><th scope="col">25일</th><th scope="col">26일</th><th scope="col">변화</th></tr></thead><tbody>',
          ...rows.map(([label,x,y,z])=>'<tr><th scope="row">'+label+'</th><td>'+x+'</td><td>'+y+'</td><td>'+z+'</td></tr>'),
        '</tbody></table>',
        '<button id="x-ink" aria-pressed="true"><i></i>지도와 같은 체감온도 색</button>',
        '<p>선을 움직여 비교하세요. 같은 구도에서 비행기가 바람과 추위에 따라 움직이도록 그렸습니다.</p>',
        '<div class="x-extra"><button id="x-twin-save" class="x-tool">'+icon("save")+' 비교 저장</button><a id="x-clock-view" class="x-tool">'+icon("clock")+'48시간 보기</a></div>',
      '</section>',
    '</div>'
  ].join("");
}
function pairCard(pair,previous,current,hash){
  const d=card(1540,1220),{c,box,text,line,qr}=d;
  const paper="#fff4e2",hot="#ffc27f",blue="#b9e9ff",shale="#405c78";
  box(0,0,1540,1220,"#0a1b30");
  text("하늘 사진관   /   "+pair.who,54,86,53,{width:902,color:paper,weight:820});
  text("2026. 12. 25  /  26",1486,83,37,{width:490,color:hot,align:"right",mono:true});
  for(const [i,photo] of [previous,current].entries()){
    const x=i===0?52:786;
    const record=i===0?pair.prev:pair.now;
    c.drawImage(photo,x,144,704,528);
    box(x,144,140,68,"#0a1b30");
    text(i?"26일":"25일",x+20,192,38,{color:paper,weight:800,width:112});
    text("체감 "+record.chill,x,758,58,{color:i?hot:blue,width:665,weight:810});
    text("기온 "+record.air+"    ·    "+record.wind,x,834,40,{color:paper,width:680});
  }
  line(shale,2,52,903,1489,903);
  text(pair.change,53,997,50,{width:1080,color:paper,weight:820});
  text("기상청 지상 관측 · NOAA ETOPO 2022",53,1083,34,{width:1030,color:blue});
  text("한파 비행 게임의 두 장면입니다. QR로 겹쳐 보세요.",53,1146,36,{width:1046,color:paper});
  qr(hash,1345,1056,255);
  return d;
}

export function twin({device,stations,remember,restore,save}){
  const dialog=get("twin");
  let lease=0,hash=null;
  function stop(){
    if(dialog.open)dialog.close();
    lease++;hash=null;
    get("twin-body").replaceChildren();
  }
  dialog.addEventListener("close",()=>{
    if(dialog.open||!hash)return;
    stop();restore();
  });
  async function show(world,photo,base){
    if(!world||dialog.open||!world.plan.reverse||base.index===1)return;
    const {plan}=world,n=base.index;
    const id=++lease;
    const active=()=>id===lease&&dialog.open;
    const other=journey(stations,{a:plan.a,b:plan.b,hour:plan.hour,day:plan.reverse});
    const data=weatherPair(plan.obs[n/2],other.obs[n/2]);
    const s=photo||focus(world,{...base,u:0});
    const angle=pose(world,s);
    hash=twinLink(plan,n,photo);
    write("twin-name",plan.pair+" · 두 날 비교");
    write("twin-body","25일과 26일의 같은 시각을 겹치는 중…");
    dialog.showModal();
    remember();
    try{
      await new Promise(resolve=>requestAnimationFrame(resolve));
      if(!active())return;
      const alternate=await device.preparePrint(other,active);
      if(!active())return;
      if(!alternate)throw Error("Missing terrain");
      const first=device.render(s,1080,world,angle);
      const second=device.render(s,1080,alternate,angle);
      if(!first||!second)throw Error("Frames unavailable");
      const a=filtered(first,s.filter),b=filtered(second,s.filter);
      const [prev,now]=plan.date===25?[a,b]:[b,a];
      if(!active())return;
      get("twin-body").innerHTML=form(data);
      prev.setAttribute("aria-label","25일의 "+data.who+" 게임 장면");
      now.setAttribute("aria-label","26일의 "+data.who+" 게임 장면");
      get("before").append(prev);get("after").append(now);
      get("before").style.setProperty("--temperature",rgb(data.prev.feel).join(","));
      get("after").style.setProperty("--temperature",rgb(data.now.feel).join(","));
      get("splice").dataset.colored="true";
      get("ink").onclick=()=>{
        const ink=get("splice").dataset.colored==="false";
        get("splice").dataset.colored=String(ink);
        get("ink").setAttribute("aria-pressed",String(ink));
      };
      const control=get("wipe");
      function move(percent){
        control.value=percent;
        get("splice").style.setProperty("--show",percent+"%");
        get("splice").dataset.side=percent<22?"now":percent>78?"prev":"both";
        control.setAttribute("aria-valuetext","25일 "+percent+"%, 26일 "+(100-percent)+"%");
        for(const [id,value] of [["only-prev",100],["split",50],["only-now",0]]){
          get(id).setAttribute("aria-pressed",String(percent===value));
        }
      }
      control.oninput=()=>move(+control.value);
      get("only-prev").onclick=()=>move(100);
      get("only-now").onclick=()=>move(0);
      get("split").onclick=()=>move(50);
      get("twin-save").onclick=event=>save(event.currentTarget,()=>pairCard(data,prev,now,hash)
        .png("하늘사진관-두날비교-"+data.now.id+"-"+plan.hour+"시"));
      get("clock-view").href="#replay/"+data.now.id+"/26/"+plan.hour+"/1/50";
      move(50);
    }catch{
      if(active())write("twin-body","사진을 비교할 수 없어요. 창을 닫은 뒤 다시 시도해 주세요.");
    }
  }
  return {show,stop,hash:()=>hash};
}
