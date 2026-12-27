import {card} from "../card.js?v=12";
import {encode} from "../base/card.js?v=13";
import {chapters,filmName,link,facts} from "./book.js";
import {tally,questions} from "./questions.js";
import {two} from "./frame.js";
import {TAU} from "../paint.js";
import {time} from "../model.js";

const milk="#fcf3df",ink="#0d2748",slate="#375067",sky="#84f4ff",gold="#ffe2a0",blue="#174366";
const stock=["#86e9ff","#ffc685","#ffd1bb","#99fae0","#fce986","#d3c4ff"];
const labels=["지도","우체국","사진관","발전소","비행대","열차"];
function star(d,x,y,r,ink){
  d.at(x,y,r/32,.342,()=>{
    for(let k=0;k<6;k++){
      d.line(ink,3.45,0,0,0,-30);d.line(ink,3,-7,-22,0,-14,7,-22);
      d.c.rotate(TAU/6);
    }
  });
}
function ribbon(d,y){
  const width=1116;
  for(let i=0;i<26;i++){
    d.round(41+width/26*(i+.5)-11,y,22,16,3.5,"#f2f4dfcd");
  }
}
function scene(d,picture,tint,ch){
  const {c,linear,text,box,line}=d;
  if(picture)c.drawImage(picture,41,194,1118,629);
  else{
    box(41,194,1118,629,linear(41,194,1158,823,blue,ink));
    star(d,809,427,188,tint);star(d,318,387,76,tint);star(d,541,495,48,sky);
  }
  box(41,491,1118,332,linear(0,491,0,823,"#09162900","#06193293","#05172cec"));
  ribbon(d,159);ribbon(d,842);
  text("장면 "+two(ch.n)+" / 06",83,669,39,{weight:668,color:tint});
  text(ch.title,80,767,83,{weight:842,width:810});
  text(time(ch.hour),1110,752,63,{mono:true,align:"right",width:230,color:tint});
  line("#fbfbf52b",2,41,193,1158,193);
}
function row(d,answers,print){
  const report=tally(answers);
  const {text,ellipse,line}=d;
  const y=1095;
  text(print?"퀴즈 정답 "+report.correct.length+" / 6":"내가 고른 한 장면",80,y+12,39,
    {color:ink,width:359,weight:761});
  for(let i=0;i<6;i++){
    const x=518+109*i;
    const v=print?answers[i]:null;
    const correct=v!==null&&v===questions[i].right;
    const c=correct?"#136d61":v!==null?"#a8463b":slate;
    if(correct){
      ellipse(x,y,32,32,c);star(d,x,y,22,milk);
    }else if(v!==null){
      ellipse(x,y,31,31,"#0000",0,c,3.2);line(c,4.5,x-11,y,x+11,y);
    }else{
      ellipse(x,y,31,31,"#0000",0,c,2);
      text(two(i+1),x,y+9,25,{mono:true,width:55,color:c,align:"center"});
    }
    text(labels[i],x,y+78,28,{color:slate,align:"center",weight:611,width:100});
  }
}
function stub(d,{hash,station,ch,place}){
  const {text,round,qr,line,ellipse,c}=d;
  const readings=facts(station,ch.hour);
  c.save();c.setLineDash([15,12]);line("#476f845f",3,67,1231,1133,1231);c.restore();
  for(const x of [40,1160])ellipse(x,1231,31,31,"#07162b");
  round(80,1284,187,53,26.5,ink);
  text(place?"고른 지점":"관측 지점",173,1320,29,{weight:706,width:157,color:milk,align:"center"});
  text(station.name,291,1327,50,{color:ink,width:397,weight:797});
  text(time(ch.hour),703,1323,34,{color:slate,width:148,mono:true,align:"right"});
  text("기온",364,1400,30,{color:slate,width:163,weight:633,align:"right"});
  text("체감온도",702,1400,30,{color:slate,width:224,weight:633,align:"right"});
  line("#65839173",2,81,1422,705,1422);
  for(const [i,s] of readings.entries()){
    const y=1498+i*86;
    text(s.day+"일",87,y,41,{color:slate,weight:631,width:121});
    text(s.air,364,y,47,{color:ink,width:215,weight:763,align:"right"});
    text(s.perceived,702,y,47,{color:ink,width:233,weight:763,align:"right"});
  }
  qr(hash,940,1448,366);
  text("기상청 도시별 관측   ·   한국 시각",84,1673,30,{color:slate,width:602,weight:603});
  text("이 장면 열기",940,1673,29,{color:slate,width:300,align:"center"});
}
export function compose(index,place,station,answers,print,picture){
  const hash=link(index,place),ch=chapters[index];
  const d=card(1200,1780),{box,linear,round,text,c}=d;
  const tint=stock[index];
  box(0,0,1200,1780,"#07162b");
  round(40,40,1120,1700,35,milk);
  c.save();c.beginPath();c.roundRect(40,40,1120,1700,35);c.clip();
  box(40,40,1120,843,linear(40,40,1160,883,blue,ink,"#051b34"));
  star(d,120,106,32,tint);
  text("한파 극장",176,123,54,{weight:789,color:milk});
  text("한파 지도   /   기념표",440,118,31,{color:tint,width:384,weight:677});
  text("2026.12.26",1106,119,38,{align:"right",mono:true,width:273,color:gold});
  scene(d,picture,tint,ch);
  const titleWidth=927;
  text(filmName,79,991,76,{weight:833,color:ink,width:titleWidth});
  text("72초",1111,984,37,{weight:682,color:slate,align:"right",width:116});
  row(d,answers,print);
  stub(d,{station,hash,ch,place});
  c.restore();
  return {canvas:c.canvas,save:()=>d.png("coldmap-film-"+two(ch.n)+"-"+station.id,encode)};
}
