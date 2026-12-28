// The table and the A4 sheet consume the same sorted rows and axis positions.
import {QrCode} from "./qr.js?v=0e04326549d0";

const colors={call:"#5a626c",planned:"#9e371f",seen:"#995500",opened:"#175b9a",decided:"#0c5846",other:"#654276",extra:"#666b72"};
const ink="#152a43",gray="#4f5c67",line="#bcb8ad",white="#fffef9";
const serif="Story,serif",type="Type,sans-serif",mono="Mono,Type,monospace";
function drawCode(ctx,url){
 const qr=QrCode.encodeText(url,QrCode.Ecc.QUARTILE);
 const step=Math.floor(240/(qr.size+8)),edge=(qr.size+8)*step;
 const ox=1738-edge,oy=2481-edge;
 ctx.fillStyle="white";ctx.fillRect(ox,oy,edge,edge);
 ctx.fillStyle=ink;
 for(let y=0;y<qr.size;y++)for(let x=0;x<qr.size;x++)
  if(qr.getModule(x,y))ctx.fillRect(ox+(x+4)*step,oy+(y+4)*step,step,step);
}
export function drawSheet(canvas,data){
 const w=1800,h=2546,x0=65,x1=1735,start=633,end=1265,top=380,row=45;
 canvas.width=w;canvas.height=h;
 const c=canvas.getContext("2d",{alpha:false});
 function fill(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h);}
 function label(s,x,y,px,col=ink,font=type,max=w,weight=600){
   c.fillStyle=col;c.font=weight+" "+px+"px "+font;
   c.fillText(s,x,y,max);
 }
 const axis=x=>Math.round(start+(end-start)*x/100);
 function point(key,x,y){
   const color=colors[key];
   if(key==="planned")return fill(x-2,y-15,4,30,color);
   if(key==="extra")return fill(x-5,y+11,10,3,color);
   if(key==="decided")return fill(x-9,y-9,18,18,color);
   if(key==="other")return fill(x-10,y-5,20,10,color);
   c.fillStyle=c.strokeStyle=color;c.beginPath();
   if(key==="opened"){
     c.moveTo(x,y-10);c.lineTo(x+10,y);c.lineTo(x,y+10);c.lineTo(x-10,y);c.closePath();c.lineWidth=4;c.stroke();
   }else{
     c.arc(x,y,6,0,2*Math.PI);c.fill();
   }
 }
 fill(0,0,w,h,"#fcf8ef");fill(x0,46,x1-x0,4,ink);
 label("2026. 12. 28    /    총회 시계",x0,92,26,colors.planned,mono,620,500);
 c.textAlign="right";label(data.at+" KST 확인    ·    "+data.order,x1,92,25,gray,type);
 c.textAlign="left";label("전국 총회 기록표",x0,190,78,ink,serif,760,800);
 label("대법원장 탄핵소추 관련 학생총회",779,143,32,ink,type,800,730);
 label("28일 소집 41건    /    전날 소집된 의왕은 별도",779,188,26,gray);
 fill(x0,216,x1-x0,2,ink);
 let x=x0;
 for(const {k,name,n} of data.counts){
   fill(x,246,7,29,colors[k]);
   label(name,x+20,271,26,colors[k],type,180,720);
   label(n+"건",x+183,271,27,ink,type,90,760);x+=343;
 }
 fill(x0,306,x1-x0,62,ink);
 for(const [s,x] of [["공고",85],["학교·캠퍼스",235],["지역",509],["대표 상태",1323],["기준·확인",1520]])
  label(s,x,346,24,white);
 c.textAlign="center";
 for(const t of data.ticks)label(t.label,axis(t.x),346,22,white,mono,61,500);
 c.textAlign="left";
 for(const [i,r] of data.items.entries()){
   const y=top+i*row,mid=y+22;
   if(i%2===1)fill(x0,y,x1-x0,row,"#f0ece3");
   fill(x0,y,x1-x0,r.first?2:1,r.first?gray:"#d4d0c6");
   for(const t of data.ticks)fill(axis(t.x),y+2,1,row-2,line);
   label(r.time,85,y+30,22,colors.planned,mono,76,500);
   if(r.call==="입장 시작")label("입장",165,y+30,19,colors.planned);
   label(r.name,235,y+31,24,ink,type,259,700);
   label(r.area,509,y+30,22,gray);
   point("planned",axis(r.x),mid);
   for(const m of r.marks)point(m.kind,axis(m.x),mid);
   label(r.status,1323,y+30,23,colors[r.group],type,177,730);
   label(r.when,1520,y+30,22,gray,type,209);
 }
 const foot=top+data.items.length*row;
 fill(x0,foot,x1-x0,3,ink);
 let left=x0+12;
 for(const [k,s] of Object.entries({planned:"공고",seen:"현장",opened:"개회·심의",decided:"가결·부결",other:"그 외 결론",extra:"추가·후속"})){
   point(k,left,foot+52);
   label(s,left+24,foot+60,24,colors[k],type,180,700);left+=218;
 }
 label("시각이 있는 경과 "+data.timed+"건을 표시했습니다. 가까운 표시는 겹칠 수 있습니다. 공고 시각은 실제 개회와 다릅니다.",x0,foot+116,24,ink,type,1360);
 label("‘화면’은 화면을 본 시각, ‘보도·게시’는 자료가 나온 시각입니다. 대표 상태는 주 안건 기준입니다.",x0,foot+157,24,ink,type,1360);
 label("공고만 표시된 학교는 아직 결과를 확인하지 못했습니다. QR로 최신 기록과 학교별 근거를 볼 수 있습니다.",x0,foot+198,24,ink,type,1360);
 label(data.url.replace("https://",""),x0,foot+251,23,colors.planned,mono,1340,500);
 drawCode(c,data.url);
}
