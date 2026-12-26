import {card} from "./card.js";
import {kind,time,display,difference} from "./model.js";
import {replayHash} from "./replay-data.js";

export async function replayCard(state,station,series,snapshot){
  const d=card(),{c,box,line,round,text,qr,linear}=d;
  const past="#ffda87",now="#8aefff",muted="#c1d5ee",hair="#406080";
  const {metric,hour}=state;
  const stamp=time(hour);
  const city=station.name;
  const diff=difference(station,hour,metric);
  const fmt=n=>n==null?"기록 없음":display(n,"°C");
  box(0,0,1080,1350,linear(0,0,500,1350,"#102f53","#081d35","#061526"));
  text("한파 48시간",55,91,58,{weight:800});
  text("2026.12.25 — 26",1020,85,32,{color:muted,mono:true,align:"right",width:425});
  text(stamp+" "+kind(metric)+"가 영하였던 지점",56,161,36,{color:muted,weight:560});
  line(hair,2,56,196,1024,196);
  line(hair,2,540,238,540,810);
  for(const [i,day] of ["prev","now"].entries()){
    const x=i?571:56;
    const data=series[hour+i*24],color=i?now:past;
    text((25+i)+"일",x,280,44,{weight:730,color});
    text(data.freezing+" / "+data.count+"곳",x+445,282,57,{align:"right",weight:800,width:310});
    const map=snapshot({...state,day},series,840,783);
    c.drawImage(map,x-26,297,497,463);
    text(city,x,806,36,{weight:650,width:175});
    text(fmt(station[day][hour]?.[metric]),x+445,810,50,{weight:750,color,align:"right",width:261});
  }
  line(hair,2,56,857,1024,857);
  const caption=diff==null?city+" · 한쪽 기록이 없어 차이를 구할 수 없어요.":diff===0?city+" · 두 날의 "+kind(metric)+"가 같았어요.":city+" · 전날보다 "+display(Math.abs(diff),"°C ")+(diff<0?"낮았어요":"높았어요");
  text(caption,56,935,49,{weight:740,width:946});
  text("48시간 영하 지점 수",56,1035,35,{color:muted});
  const w=687;
  for(const [i,item] of series.entries()){
    const unit=w/48,x=56+i*unit,h=item.freezing*118/97;
    const color=i<24?past:now;
    const focus=i%24===hour;
    if(focus)round(x-.7,1066,unit+1.4,129,5,"#ffffff19","#f6ff9b",2.4);
    if(h)round(x+1,1189-h,unit-2,h,2.75,color);
  }
  text("25일",56,1238,27,{color:past});
  text("26일",56+w/2,1238,27,{color:now});
  text("기상청 정시 관측 · 지도 색은 지점 사이 추정값",56,1303,26,{color:muted,width:680});
  qr(replayHash(state),900,1142,236);
  text("지도에서 보기",900,1304,28,{align:"center",width:262});
  await d.png("cold-48h-"+station.id+"-"+(metric?"feel":"air")+"-"+String(hour).padStart(2,"0"));
}
