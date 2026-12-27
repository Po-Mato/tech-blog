import {card} from "../card.js?v=12";
import {encode} from "../base/card.js?v=13";
import {display} from "../model.js";
import {names,clockHour,clock,dayNumber} from "./weather.js";
import {stamp} from "./stamps.js";
import {keepsakes} from "./mail.js";
import {stars} from "./circuit.js";
import {interval} from "./routes.js";

const colors=["#ffb16f","#87e9ae","#8cdcff"];
const navy="#102342",gold="#ffe5a4",fog="#c0d5ea",pale="#e5f6ff";
function star(d,x,y,r,on){
  const pts=[];
  for(let i=0;i<10;i++){
    const a=(i-2.5)*Math.PI/5,s=i%2?r*.53:r;
    pts.push(x+s*Math.cos(a),y+s*Math.sin(a));
  }
  d.path(pts,on?gold:navy,gold,4,true);
}
function chart(d,stage,run){
  const {text,line,box,ellipse}=d;
  text("세 곳에 남긴 열",62,1021,38,{weight:780});
  for(let j=0;j<3;j++){
    const x=674+j*164;
    ellipse(x,1009,9,9,colors[j]);
    text(names[j],x+19,1021,31,{color:colors[j],weight:730});
  }
  const col=1045/stage.count,y=n=>1243-n*19.5;
  for(const n of [1,3,6,9]){
    text(String(n),72,y(n)+8,24,{align:"center",mono:true,color:fog});
    line("#3e5980",2,101,y(n),1146,y(n));
  }
  for(let j=0;j<3;j++){
    const points=[stage.starting[j],...run.steps.map(t=>t.next.grid[j])];
    // Concentric markers keep every shared hour and quantity exact.
    const at=(n,i)=>[101+col*i,y(n)];
    const path=points.flatMap(at);
    line(colors[j],6-j*1.6,...path);
    for(const [i,n] of points.entries())ellipse(...at(n,i),8.7-j*2.5,8.7-j*2.5,colors[j]);
  }
  const skip=Math.ceil(stage.count/7);
  text("시작",101,1287,23,{align:"center",weight:550,color:fog});
  for(let i=skip;i<stage.count-.65*skip;i+=skip){
    text(clockHour(stage.rows[i-1].k)+"시",101+col*i,1287,24,{align:"center",color:fog,weight:580});
  }
  text(clockHour(stage.rows.at(-1).k)+"시",1144,1287,24,{align:"center",color:fog});
  box(58,1313,1084,2,"#416184");
}
export function page({stage,stat,image,route}){
  const d=card(1200,1748);
  const {c,linear,round,text,qr,box,line,glow}=d;
  const {run,row}=stat,level=stars(run.score,stage.max);
  const title=stage.number?"제"+stage.number+"장 · "+stage.title:"자유 교대 · "+stage.title;
  box(0,0,1200,1748,linear(0,0,1200,1748,"#213e60","#0e2444","#081a31"));
  glow(1128,0,637,"#6947555f");
  text("한파 발전소",60,102,61,{weight:850});
  text("교대일지    2026.12."+dayNumber(stage.start),1143,94,33,{weight:680,color:gold,align:"right"});
  round(55,148,1090,685,31,"#102545","#6287a4",3);
  if(image){
    c.save();c.beginPath();c.roundRect(59,151,1082,678,29);c.clip();
    c.drawImage(image,59,151,1082,678);c.restore();
  }else{
    for(let i=0;i<3;i++)for(let j=0;j<9;j++){
      round(235+306*i,737-60*j,151,46,9,run.state.grid[i]>j?colors[i]:"#334969");
    }
    text("마을                     온실                       역",600,222,34,{align:"center",color:gold});
  }
  text(stage.station.name+" · "+title,58,912,47,{width:726,weight:801});
  text(interval(stage)+"   ·   "+stage.count+"시간 완주",60,960,30,{color:fog,weight:550});
  for(let i=0;i<3;i++)star(d,852+i*77,890,32,i<level);
  text(run.score+" / "+stage.max+"점",1140,964,35,{align:"right",color:gold,weight:770,width:340});
  chart(d,stage,run);
  const peak=stage.rows[stage.peak];
  text("가장 낮은 체감온도   ·   "+clock(peak.k),60,1381,32,{color:fog,weight:610});
  text(display(peak.feel,"°C"),57,1475,78,{weight:830,color:"#90f1ff"});
  text("기온 "+display(peak.air,"°C")+"    바람 "+display(peak.wind," m/s"),60,1536,35,{color:pale,weight:620});
  text("기상청 관측 · KST  |  열 배분과 마을은 게임 설정",60,1604,28,{color:fog,weight:530});
  qr(route,1000,1486,289);
  line("#476789",2,57,1652,1143,1652);
  text(image?"마을 장면    "+clock(row.k):"세 건물의 마지막 열",60,1712,28,{color:fog,weight:565});
  text("QR로 배분 다시 보기",1140,1712,30,{color:gold,align:"right"});
  return d;
}
export async function publish(data){
  await document.fonts.ready;
  return page(data).png("hearth-"+data.stage.tag.replaceAll("/","-")+"-"+data.stat.run.score,encode);
}

export function printBook(stations,all){
  const d=card(1472,2000);
  const {box,linear,glow,text,line,qr}=d;
  const total=all.count+all.paired;
  box(0,0,1472,2000,linear(0,0,1472,2000,"#234264","#102643","#0d2841"));
  glow(1263,306,750,"#973f523c");
  glow(181,1706,618,"#11737854");
  text("열여섯 마을의 우표첩",71,132,80,{weight:860});
  text("한파 발전소",1401,85,42,{weight:810,align:"right",color:gold});
  text("2026.12.25 — 26",1401,137,31,{weight:590,align:"right",color:fog});
  text("우표  "+(total-all.both)+" / 16       편지  "+total+" / 32       두 날 완주  "+all.both+" / 16",72,219,36,{weight:620});
  star(d,1162,207,26,true);
  text(all.stars+" / 96",1401,221,45,{weight:800,align:"right",color:gold});
  line("#4f6d85",2,72,264,1400,264);
  const set=keepsakes(stations,all);
  for(const s of set){
    const i=s.k-1,x=58+(i%4)*344,y=301+Math.floor(i/4)*355;
    const found=!!s.days.length;
    stamp(d,s.k,x,y,315,277,s.days.join("·"),found);
    text(s.station.name,x+158,y+319,37,{width:305,align:"center",weight:715,color:found?"#fffbeb":"#b9cce1"});
  }
  line("#4f6d85",2,72,1731,1400,1731);
  text(total===32?"모든 편지가 도착했어요":"마을의 불을 지키고 편지를 모아요",70,1815,46,{weight:775,color:gold});
  text("우표 아래 날짜는 교대를 마친 날이에요. QR을 비추면 첫 당직이 열려요.",71,1876,31,{color:pale,weight:580,width:1041});
  text("기상청 지상관측  ·  KST    |    마을과 우표 그림은 게임 속 풍경입니다",71,1943,29,{color:fog,weight:560});
  qr("#hearth/1",1298,1858,205);
  return d;
}
export async function publishBook(stations,all){
  await document.fonts.ready;
  return printBook(stations,all).png("hearth-stamps-"+(all.count+all.paired),encode);
}
