// Loaded only near the reader's desk. All type is laid over a local painted
// scene. The same canvas is the preview, the downloadable PNG and print page.
import {clockPose,nm,voteParts} from "./logic.js?v=80efdff49124";
import {QrCode} from "./qr.js?v=0e04326549d0";

const paper="#fffaf0",ink="#14273c",muted="#475365",red="#98371f",rule="#a69b89";
const serif="Story, AppleMyungjo, serif",body="Type, sans-serif",mono="Mono, Type, monospace";
const width=1000,scale=1.4;

function clock(ctx,at){
 const hands=clockPose(at);
 ctx.save();ctx.translate(1449.5,305);
 ctx.strokeStyle=ctx.fillStyle="#3d2c29";ctx.lineCap="round";
 for(let n=0;n<60;n++){
  ctx.lineWidth=n%5?1.45:3.4;
  ctx.beginPath();ctx.moveTo(0,-56);ctx.lineTo(0,n%5?-53:-47);ctx.stroke();
  ctx.rotate(Math.PI/30);
 }
 hands.forEach((angle,i)=>{
  ctx.save();ctx.rotate(angle*Math.PI/180);
  ctx.lineWidth=i?3.2:5.2;
  ctx.beginPath();ctx.moveTo(0,11);ctx.lineTo(0,i?-45:-32);ctx.stroke();
  ctx.restore();
 });
 ctx.beginPath();ctx.arc(0,0,5,0,Math.PI*2);ctx.fill();
 ctx.restore();
}
function picture(ctx,img,lead){
 const x=44,y=172,w=912,h=383;
 const ratio=Math.max(w/1983,h/793);
 ctx.save();
 ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
 ctx.translate(width/2,y+h/2);ctx.scale(ratio,ratio);ctx.translate(-1983/2,-793/2);
 ctx.drawImage(img,0,0,1983,793);clock(ctx,lead.time);
 ctx.restore();
 const shade=ctx.createLinearGradient(x,y+h,x,y);
 shade.addColorStop(0,"#08192ff0");shade.addColorStop(.24,"#08192f95");shade.addColorStop(.62,"#08192f00");
 ctx.fillStyle=shade;ctx.fillRect(x,y,w,h);
}
function qrCode(ctx,url){
 // Snap modules to whole output pixels and leave four quiet modules.
 const code=QrCode.encodeText(url,QrCode.Ecc.QUARTILE),n=code.size;
 const unit=Math.floor(215/(n+8)),size=unit*(n+8);
 const left=1338-size,top=1928-size;
 ctx.save();ctx.resetTransform();ctx.fillStyle="#ffffff";ctx.fillRect(left,top,size,size);
 ctx.fillStyle="#08192f";
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   if(code.getModule(x,y))ctx.fillRect(left+(x+4)*unit,top+(y+4)*unit,unit,unit);
 }
 ctx.restore();
}
function tools(ctx){
 const inkLine=(x,y,x2,y2=y,w=1,color=rule)=>{
  ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();
 };
 function line(text,x,y,size,max=912,opts={}){
   const {font=body,color=ink,weight=600,align="left"}=opts;
   ctx.font=weight+" "+size+"px "+font;
   const len=ctx.measureText(text).width;
   if(len>max){
    size=Math.floor(max/len*size*10)/10;
    ctx.font=weight+" "+size+"px "+font;
   }
   ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(text,x,y,max);
   return size;
 }
 function paragraph(text,x,y,max){
  const words=text.split(/\s+/);
  let lines,sz;
  for(sz=26;sz>=17;sz--){
    ctx.font="500 "+sz+"px "+body;
    lines=[];let row="";
    for(const word of words){
      const next=row?row+" "+word:word;
      if(ctx.measureText(next).width<=max)row=next;
      else {if(row)lines.push(row);row=word;}
    }
    if(row)lines.push(row);
    if((lines.length-1)*sz*1.37+sz<=137)break;
  }
  if(sz<17)throw new RangeError("본문이 너무 깁니다.");
  lines.forEach((s,i)=>line(s,x,y+i*sz*1.37,sz,max,{weight:500}));
 }
 return {line,paragraph,inkLine};
}
function secondary(pen,card,i,summary){
 const {line,inkLine}=pen;
 const x=i===1?44:526,w=430;
 const end=x+w;
 if(!card){
   line(i===1?"전국 시간표":"기록 읽기",x,1016,25,w,{weight:800,color:red});
   if(i===1){
    line(`${summary.schools}개 대학 · 공고 ${summary.calls}건`,x,1065,36,w,{weight:800});
    line("28일 소집·입장 기준",x,1103,23,w,{color:muted});
    line("가결·부결 확인  "+summary.decisions+"건",x,1151,26,w);
    line("전날 소집한 의왕은 별도",x,1190,22,w,{color:muted});
   }else{
    line("시각을 읽는 법",x,1065,36,w,{weight:800});
    line("공고 시각과 개회 시각은 다릅니다.",x,1103,23,w);
    line("출석·재석과 투표를 나눠 봅니다.",x,1151,23,w);
    line("회의 경과와 원문은 QR로 확인",x,1190,22,w,{color:muted});
   }
   return;
 }
 line("0"+(i+1),x,1016,23,45,{font:mono,weight:500,color:red});
 line(card.result,x+50,1016,25,161,{weight:800,color:red});
 line(card.region,end,1016,20,187,{align:"right",color:muted});
 line(card.name,x,1065,36,w,{font:serif,weight:800});
 line(card.note,x,1103,22,w,{color:muted});
 inkLine(x,1120,end);
 const sub=card.vote?"투표 "+nm(card.vote.total)+"명"+(card.vote.yes!=null?"  ·  찬성 "+nm(card.vote.yes)+"표":""):
    card.headcount||(card.stage==="call"?card.threshold:card.caption||card.threshold);
 line(sub,x,1155,26,w,{weight:700});
 line("대표 출처   "+card.by,x,1190,21,w,{color:muted});
}
export function typeset(canvas,edition,image){
 const {url,cards:[main,second,third],summary}=edition;
 const ctx=canvas.getContext("2d",{alpha:false});
 if(!ctx)throw new Error("canvas");
 ctx.setTransform(scale,0,0,scale,0,0);
 ctx.fillStyle=paper;ctx.fillRect(0,0,width,1415);
 const pen=tools(ctx);
 const {line,paragraph,inkLine}=pen;
 const right={align:"right"};
 inkLine(44,38,956,38,4,ink);
 line("2026. 12. 28",44,86,25,275,{font:mono,weight:500});
 line("전국 대학 학생총회",44,124,24,262,{weight:700});
 line("총회 시계",500,123,70,417,{font:serif,weight:800,align:"center"});
 line("일일 프로젝트",956,86,24,226,{...right,weight:700});
 line("독자 편집본   /   1면",956,123,22,245,{...right,weight:750,color:red});
 inkLine(44,149,956,149,2,ink);inkLine(44,154,956,154,1,ink);
 picture(ctx,image,main);
 line(main.time,71,520,67,232,{color:"#fffaf0",font:mono,weight:500});
 if(main.id==="knut")line("께",275,514,31,45,{weight:750,color:paper});
 line(main.legend,main.id==="knut"?338:303,512,25,405,{color:"#fff3d7",weight:700});
 line("가상 캠퍼스 삽화",929,521,19,195,{color:paper,...right});
 line("01   "+main.result,44,611,30,253,{color:red,weight:800});
 line(main.note,956,611,25,670,{...right,color:muted});
 line(main.name,41,692,68,914,{font:serif,weight:800});
 const sub=main.caption?main.caption+"   /   "+main.detail:main.detail||main.place;
 line(sub,44,747,29,912,{weight:750});
 const parts=main.vote?voteParts(main.vote):null;
 if(parts){
   let start=44;
   for(const p of parts){
     const w=p.count/main.vote.total*912;
     ctx.fillStyle=({yes:"#1e5860",no:"#94402f",abstain:"#c29349"})[p.key]||"#65707a";
     ctx.fillRect(start,764,w,7);start+=w;
   }
 }else inkLine(44,767,956,767,1);
 paragraph(main.body,44,808,912);
 line(main.threshold,44,941,22,396,{color:muted});
 line("대표 출처   "+main.by,956,941,22,454,{color:muted,...right});
 inkLine(44,972,956,972,2.8,ink);inkLine(500,996,500,1194);
 secondary(pen,second,1,summary);secondary(pen,third,2,summary);
 inkLine(44,1218,956,1218,2,ink);
 line(edition.label+"  확인",44,1265,26,730,{weight:780});
 line("공고는 개회와 다르며, 정족수는 실제 출석 인원이 아닙니다.",44,1307,22,730);
 line("같은 학교의 최신 기록과 각 출처를 QR로 열어 보세요.",44,1341,22,730,{color:muted});
 line("po-mato.github.io/daily/2026-12-28/",44,1376,18,710,{font:mono,weight:500,color:red});
 qrCode(ctx,url);
}
