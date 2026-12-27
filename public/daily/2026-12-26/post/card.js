import {card} from "../card.js?v=12";
import {encode} from "../base/card.js?v=13";
import {wind,met,titleOf,nameOf} from "./labels.js";
import {subject} from "./finish.js";
import {rank} from "./score.js";
import {brief} from "./routes.js";

const ink="#0c2c4b",mark="#bb2e25",paper="#fff9e9",sky="#176997";
const faint="#365975",amber="#ffdc81";
function border(d,h){
  for(let i=0;i<2;i++){
    const y=i?h-27:0;
    for(let j=-1;j<18;j++){
      const x=j*78;
      d.shape(j%2?mark:sky,x,y,x+41,y,x+19,y+27,x-22,y+27);
    }
  }
}
function stamp(d,x,y,w,label){
  d.at(x,y,1,-.167,()=>{
    for(let i=0;i<2;i++){
      const r=w/2-i*9;
      d.ellipse(0,0,r,r,i?"#00000000":ink,0,amber,4.1-i);
    }
    d.line(amber,2.63,-86,-34,86,-34);d.line(amber,2.63,-86,39,86,39);
    d.text("12.26",0,-51,32,{mono:true,width:122,align:"center",color:paper});
    d.text(label,0,19,47,{align:"center",weight:850,width:w-56,color:amber});
    d.text("한파 배송",0,78,26,{align:"center",width:w-73,color:paper});
  });
}
function image(d,capture,y,h){
  const {c}=d;
  c.save();c.beginPath();c.roundRect(62,y,1156,h,24);c.clip();
  if(capture){
    const w=capture.width,ht=capture.height;
    const scale=Math.max(1156/w,h/ht);
    c.drawImage(capture,640-w*scale/2,y+h/2-ht*scale*.5,scale*w,scale*ht);
  }else{
    d.box(62,y,1156,h,d.linear(62,y,1218,y+h,sky,ink));
    d.round(353,y+87,574,h-174,17,paper);
    d.line(ink,11,365,y+115,639,y+h*.569,916,y+115);
    d.line(ink,10,369,y+h-103,577,y+h*.524);
    d.line(ink,10,915,y+h-103,706,y+h*.524);
  }
  d.box(62,y+h-175,1156,175,d.linear(0,y+h-175,0,y+h,"#07244500","#071e38eb"));
  c.restore();
}
export function invitation(view,capture,hash){
  const {course,card:index,books}=view;
  const selected=books[index],top=subject(view);
  const n=course.legs.length,h=n===3?1728:1516;
  const d=card(1280,h),{text,line,box}=d;
  box(0,0,1280,h,paper);border(d,h);
  text("2026.12.26",63,105,34,{mono:true,color:mark});
  text("전국 한파  /  3D 소포 배달",322,105,34,{color:ink});
  text("바람 우체국",59,213,94,{color:ink,weight:870});
  text("도전장",1211,122,39,{color:mark,align:"right",weight:840});
  text(brief(course),1216,204,49,{color:ink,align:"right",width:591,weight:790});
  image(d,capture,254,555);
  stamp(d,1065,391,223,rank(selected.score,course.max));
  text(titleOf(top.leg)+"  /  26일 "+wind(top.leg.now),101,767,35,{color:paper,width:960,weight:713});
  text(selected.score+" / "+course.max+"점",65,929,85,{color:ink,width:553,weight:851});
  text("금빛 우표 "+selected.stamps+"장",1214,885,36,{color:mark,weight:776,align:"right"});
  text("오차 합 "+met(selected.error),1214,938,35,{color:faint,align:"right"});
  const header=(s,x,right=false)=>text(s,x,1023,29,{color:faint,align:right?"right":"left"});
  header("배송지",65);header("26일 바람",426);header("낙하산",807);header("오차",1081,true);header("점수",1213,true);
  for(let i=0;i<n;i++){
    const y=1098+106*i,tx=selected.best[i],leg=course.legs[i];
    line("#aac3c7",2,63,y-54,1217,y-54);
    text(titleOf(leg),65,y,41,{color:ink,width:329,weight:772});
    text(wind(leg.now),426,y,33,{color:ink,width:337});
    text(nameOf(tx.input),807,y,33,{color:ink,width:116});
    text(met(tx.error),1081,y,33,{color:ink,width:141,align:"right"});
    text(tx.points+"점",1213,y,39,{color:mark,weight:837,width:115,align:"right"});
  }
  const y=h-363;
  line(ink,3.56,62,y,1218,y);
  text("같은 바람으로 겨뤄요.",63,y+95,58,{color:ink,weight:825,width:817});
  text("QR을 열면 이 기록에 바로 도전할 수 있어요.",64,y+165,35,{color:ink,width:807,weight:592});
  text("기상청 지상관측  ·  12월 25일과 26일  ·  한국 시각",64,y+241,28,{color:faint,width:811});
  text("배달 마을과 낙하 경로는 가상입니다.",64,y+284,28,{color:faint,width:816});
  d.qr(hash,1076,y+171,286);
  return d;
}
export async function send(view,capture,hash){
  await document.fonts.ready;
  return invitation(view,capture,hash).png("windpost-1226-"+view.books[view.card].score,encode);
}
