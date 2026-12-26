import {dayTitle,time,display,windName} from "./model.js";
import {chill,deltaPhrase,labLink} from "./chill.js";
import {card} from "./card.js";
import {grain} from "./paint.js";

export async function saveCard(site,state,scene){
  const {hour,day,air,speed}=state,[real,feel,wind,dir]=site[day][hour];
  const value=chill(air,speed);
  const d=card();
  const {box,linear,line,round,c,text,qr}=d;
  const muted="#afcce6",ice="#7fefef",accent="#f8ff88";
  const altered=air!==real||speed!==wind;
  box(0,0,1080,1350,linear(0,630,410,1350,"#102d52","#061429"));
  grain(d,1080,1350,.043);
  scene.exportTo(c,0,0,1080);
  box(0,612,1080,5,linear(0,0,1080,0,"#586af8",ice,accent));
  round(44,42,282,62,31,"#081934e6");
  text("한파 지도   /   체감 실험실",69,84,26,{weight:650,color:"#ffffff"});
  text("2026년 12월 "+dayTitle(day)+"  ·  "+time(hour),57,697,34,{weight:580,color:muted});
  text(site.name,1021,699,45,{align:"right"});
  text(altered?"실험 체감온도":"관측 체감온도",57,791,39,{color:ice});
  text(display(value,"°C"),46,924,147,{weight:730,width:595});
  const pair=([label,v],y)=>{
    text(label,690,y,33,{color:muted,width:98,weight:560});
    text(v,1022,y,39,{align:"right",width:253,weight:670});
  };
  pair(["기온",display(air,"°C")],805);
  pair(["풍속",display(speed," m/s")],882);
  const diff=value-(altered?feel:real);
  const sentence=altered?(diff===0?"관측 체감온도와 같아요":"관측 당시보다 "+deltaPhrase(diff)):
    diff===0?"기온과 체감온도가 같아요":"바람 때문에 기온보다 "+deltaPhrase(diff);
  text(sentence,57,992,36,{color:diff>0?"#ffc389":accent,weight:640});
  line("#6589a676",2,57,1054,1023,1054);
  text("기상청 관측 기록",57,1130,33,{color:muted,weight:580});
  text("기온 "+display(real,"°C")+"   ·   "+windName(dir)+" "+display(wind," m/s")+"   ·   체감 "+display(feel,"°C"),57,1186,34,{width:707});
  text(altered?"실험 조건으로 계산한 결과입니다.":"정시 기록에 기상청 겨울철 체감온도 식을 적용했습니다.",57,1242,26,{color:muted,weight:520,width:707});
  text("po-mato.github.io/daily/2026-12-26/",57,1301,25,{color:ice,mono:true,width:688});
  qr(labLink(state),916,1193,210);
  return d.png("cold-lab-"+(day==="now"?"26":"25")+"-"+site.id+"-"+String(hour).padStart(2,"0"));
}
