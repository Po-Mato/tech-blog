import {card} from "../card.js";
import {routeHash,flightName} from "./missions.js";
import {results} from "./simulation.js?v=5";
import {digits,number} from "./journal.js?v=9";

function star(d,x,y,size,color){
  const vertices=[];
  for(let i=0;i<10;i++){
    const r=size*(i%2?.52:1),angle=Math.PI*(i/5-.5);
    vertices.push(x+r*Math.cos(angle),y+r*Math.sin(angle));
  }
  d.shape(color,...vertices);
}
export async function flightCard(r,paint,scene){
  const d=card(),{c,box,round,line,linear,text,qr}=d;
  const bg="#071931",ice="#8cfff6",snow="#f1faff",warm="#ffe05d",faded="#abc6e1";
  const result=results(r),course=r.course;
  const station=flightName(course.station,course.route);
  const serial=course.quick?"자유 비행":"임무 "+digits(course.index+1);
  box(0,0,1080,1350,bg);
  c.drawImage(scene,0,0,1080,570);
  box(0,0,1080,570,linear(0,0,760,0,bg+"f2",bg+"93",bg+"00"));
  box(0,0,1080,574,linear(0,350,0,570,bg+"00",bg));
  for(let i=0;i<3;i++){
    const x=63+i*17;
    d.shape(warm,x,58,x+11,58,x+2,82,x-9,82);
  }
  text("한파 비행대",133,84,37,{weight:880,color:snow});
  text("2026. 12. "+(course.route.day==="now"?"26":"25"),59,204,29,{mono:true,color:ice});
  text(serial,58,270,40,{weight:690});
  text(course.title,54,356,69,{weight:880,width:483});
  text((paint.model?paint.model+" · ":"")+paint.name,60,420,29,{color:"#d6edff",width:373});
  text(station+" 관측",60,562,47,{weight:780,width:775});
  text(course.weather.desc,60,618,35,{color:faded});
  line("#365371",2,60,664,1020,664);
  text(r.practice?"연습 비행":result.clear?"관측 성공":result.reached?"관측 미달":"열 소진",60,744,45,{color:ice});
  text(number(result.score)+"점",60,846,86,{weight:840,width:595});
  for(let j=0;j<3;j++)star(d,768+101*j,790,47,j<result.stars?warm:"#385372");
  const values=[["고리 통과",r.caught+" / "+course.rings.length],["정중앙",r.center+"회"],["최대 연속",r.bestChain+"개"],["남은 열",Math.floor(r.energy)+"%"]];
  for(let i=0;i<values.length;i++){
    const x=60+250*i;
    text(values[i][0],x,931,29,{color:faded});
    text(values[i][1],x,990,44,{weight:790,width:208});
  }
  text("고리별 기록",60,1074,30);
  const unit=675/course.rings.length;
  for(let i=0;i<course.rings.length;i++){
    const key=r.results[i],color=key===2?warm:key===1?ice:key===0?"#fb827b":"#344967";
    round(60+i*unit,1100,unit-5,38,5,color);
  }
  [["정중앙",warm],["통과",ice],["놓침","#fb827b"],["미도달","#496889"]].forEach(([title,color],i)=>{
    const x=60+162*i;
    round(x,1171,19,19,5,color);
    text(title,x+31,1190,26,{color:faded});
  });
  line("#365371",2,60,1230,730,1230);
  text("기상청 지상관측 · 같은 경로에 도전하기",60,1295,31,{color:snow,width:650});
  d.line(ice,5,666,1284,721,1284,705,1269);
  d.line(ice,5,721,1284,705,1299);
  qr(routeHash(course.route),899,1176,236);
  await d.png("cold-flight-"+(course.route.day==="now"?"26":"25")+"-"+course.id+"-"+digits(course.hour));
}
