// A single drawing pass for an offline PNG and a searchable, linked A4 sheet.
// The QR encoder and the two maps run locally. Nothing is sent to a map server.
import {QrCode} from "./qr.js?v=0e04326549d0";
import {esc} from "./design.js?v=e67d708053a9";

const ink="#132941",gray="#49586a",muted="#aeb7ba",paper="#fffef9",tan="#f7f2e8",teal="#075c4c",gold="#8c461b";
const colors={call:"#68665f",seen:"#955000",opened:"#20588c",passed:teal,rejected:"#9e3026",cancelled:"#9e3026",adjourned:"#69443c",closed:"#69443c",opinion:"#7e335e",deferred:"#674396"};
const type="Type,sans-serif",mono="Mono,Type,monospace",serif="Story,Type,serif";
const W=1800,H=2546;
function shape(key){
 const paths={
  call:"M-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0 M-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0",
  opened:"M0 -11L11 0 0 11 -11 0Z",seen:"M-11 9L0 -10 11 9Z",passed:"M-9 -9H9V9H-9Z",
  adjourned:"M-10 -5H10V5H-10Z",opinion:"M-11 0L-5 -9H5L11 0 5 9H-5Z",
  rejected:"M-10 -6L-6 -10 0 -4 6 -10 10 -6 4 0 10 6 6 10 0 4 -6 10 -10 6 -4 0Z",
  deferred:"M-9 -9H-3V9H-9ZM3 -9H9V9H3Z"
 };
 return paths[key]||paths[key==="cancelled"?"rejected":"adjourned"];
}

export function drawPoster(c,art,view){
 const out=[],anchors=[];
 function rect(x,y,w,h,color){
   c.fillStyle=color;c.fillRect(x,y,w,h);
   out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}"/>`);
 }
 function text(value,x,y,size,color=ink,weight=600,family=type,align="start",max=0){
   const label=String(value);
   c.fillStyle=color;c.font=weight+" "+size+"px "+family;c.textAlign=align;
   const natural=c.measureText(label).width;
   const fit=max&&natural>max?max:0;
   if(fit)c.fillText(label,x,y,fit);else c.fillText(label,x,y);
   out.push(`<text x="${x}" y="${y}" font-size="${size}" font-family="${family}" font-weight="${weight}" fill="${color}" text-anchor="${align==="center"?"middle":align}"${fit?' textLength="'+fit+'" lengthAdjust="spacingAndGlyphs"':""}>${esc(label)}</text>`);
 }
 function path(d,x,y,color,stroke=0){
   c.save();c.translate(x,y);
   if(stroke){c.strokeStyle=color;c.lineWidth=stroke;c.stroke(new Path2D(d));}
   else {c.fillStyle=color;c.fill(new Path2D(d),"evenodd");}
   c.restore();
   out.push(`<path transform="translate(${x} ${y})" d="${d}" ${stroke?'fill="none" stroke="'+color+'" stroke-width="'+stroke+'"':'fill="'+color+'" fill-rule="evenodd"'}/>`);
 }
 function link(x,y,w,h,url,label){
   const area="left:"+x/W*100+"%;top:"+y/H*100+"%;width:"+w/W*100+"%;height:"+h/H*100+"%";
   anchors.push(`<a href="${esc(url)}" aria-label="${esc(label)}" style="${area}"></a>`);
 }
 const arrow=(x,y,color=ink)=>path("M-16 0H14 M6 -8L15 0 6 8",x,y,color,3);
 const marker=(key,x,y)=>path(shape(key),x,y,colors[key]);
 const dot=(x,y,color)=>path("M-5 0a5 5 0 0 0 10 0a5 5 0 0 0-10 0",x,y,color);
 const {from,to,changed,groups,totals,url}=view;
 rect(0,0,W,H,paper);rect(60,53,1680,5,ink);
 text("총회 시계    /    2026. 12. 28   대학 학생총회",62,109,32,ink,750);
 text("37개 대학    ·    소집 41건    /    한국 시각",1738,108,29,gray,620,type,"end");
 text("두 시각 지도",57,235,102,ink,800,serif);
 text("단계가 달라진 곳",1294,212,36,gray,640,type,"end");
 text(changed,1545,232,114,teal,500,mono,"end");
 text("/ 41건",1736,229,43,teal,650,type,"end");
 rect(60,271,1680,2,ink);
 const section=1680/totals.length;
 totals.forEach(({key,name,before,after},i)=>{
   const center=60+section*(i+.5);
   if(i)rect(60+section*i,295,2,92,muted);
   c.font="650 28px "+type;
   const dx=Math.min(c.measureText(name).width,section-60);
   marker(key,center-dx/2-7,318);
   text(name,center+12,327,28,colors[key],650,type,"center",section-60);
   text(before,center-29,380,38,gray,500,mono,"end");arrow(center,365,gray);
   text(after,center+29,380,38,ink,500,mono);
 });
 // Each map repeats the same 41 campus points. The two number columns
 // also double as an index into the list underneath the maps.
 function map(x,key,date,title){
   const paperX=x+70,top=488;
   rect(x,407,822,76,ink);
   text(title,x+32,457,31,paper,700);
   text(date,x+793,460,40,paper,500,mono,"end");
   rect(x,483,822,747,tan);
   c.drawImage(art,paperX,top,682,727);
   out.push(`<image href="./art/korea.svg" x="${paperX}" y="${top}" width="682" height="727" preserveAspectRatio="xMidYMid meet"/>`);
   const marks=[];
   groups.forEach((set,side)=>set.forEach((p,i)=>{
     const cx=paperX+p.x,cy=top+p.y;
     const x0=x+(side?789:33),y0=508+i*35,dir=side?-1:1,anchor=x0+dir*25;
     const active=p.changed,col=colors[p[key]];
     path(`M${anchor} ${y0}C${anchor+dir*100} ${y0} ${cx-dir*68} ${cy} ${cx} ${cy}`,0,0,active?col:"#b8b4a8",active?2:1.4);
     if(active)rect(x0-24,y0-15,48,30,col);
     text(p.no,x0,y0+9,25,active?"white":gray,500,mono,"center");
     if(!active)marker(p[key],x0+dir*34,y0);
     marks.push({cx,cy,col,active});
   }));
   for(const {cx,cy,col} of marks.sort((a,b)=>Number(a.active)-Number(b.active)))dot(cx,cy,col);
 }
 map(60,"before",from,"앞 시각");
 map(918,"after",to,"뒤 시각");
 const cell=48,top=1305;
 groups.forEach((set,side)=>{
   const x=60+side*858;
   rect(x,1244,822,3,ink);
   text("번호    대학·캠퍼스",x+12,1286,28,ink,700);
   text("앞 단계",x+505,1286,28,ink,700,type,"center");
   text("뒤 단계",x+713,1286,28,ink,700,type,"center");
   set.forEach((p,i)=>{
     const y=top+cell*i;
     const focus=p.changed;
     if(focus){rect(x,y,822,cell,"#f8ecd1");rect(x,y,7,cell,"#98561b");}
     else if(i%2===0)rect(x,y,822,cell,"#f4f4ef");
     rect(x,y,822,1.25,"#ccc6b9");
     text(p.no,x+20,y+33,26,focus?gold:gray,500,mono);
     text(p.name,x+80,y+34,30,ink,focus?760:600,type,"start",308);
     const entry=(key,pos)=>{
       marker(key,x+pos,y+24);
       text(view.labels[key],x+pos+21,y+33,27,colors[key],focus?740:570,type,"start",136);
     };
     entry(p.before,431);
     if(focus)arrow(x+602,y+24,gold);else text("=",x+602,y+32,27,gray,500,mono,"center");
     entry(p.after,646);
     link(x,y,822,cell,p.url,p.name+" 두 시각 근거");
   });
 });
 rect(918,top+20*cell,822,cell,ink);
 text("색이 채워진 번호와 화살표는 단계 변화를 뜻합니다.",1329,top+20*cell+33,27,paper,650,type,"center");
 rect(60,2321,1680,3,ink);
 text("총회 시계  /  "+view.at+" KST 확인",61,2372,31,teal,720);
 text("공고만은 예정·경과 미확인, 현장은 출석·발언 등입니다. 추가 안건과 같은 단계의 인원 변동은 뺐습니다.",61,2416,26,gray,550,type,"start",1420);
 text("지도는 캠퍼스 대표점으로 가까운 지점은 겹칩니다. 학교 이름과 QR로 공개판의 근거를 확인할 수 있습니다.",61,2455,26,gray,550,type,"start",1420);
 text("po-mato.github.io/daily/2026-12-28/   ·   geoBoundaries / Natural Earth",61,2498,25,gray,500,mono);
 const code=QrCode.encodeText(url,QrCode.Ecc.QUARTILE),size=code.size+8,scale=Math.floor(210/size);
 const x=1740-size*scale,y=2528-size*scale;
 let squares="";
 for(let j=0;j<code.size;j++)for(let i=0;i<code.size;i++)if(code.getModule(i,j))squares+=`M${x+(i+4)*scale} ${y+(j+4)*scale}h${scale}v${scale}h-${scale}Z`;
 path(squares,0,0,ink);
 link(1525,2325,215,207,view.printUrl,"선택한 두 시각 열기");
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" aria-hidden="true">${out.join("")}</svg>${anchors.join("")}`;
}
