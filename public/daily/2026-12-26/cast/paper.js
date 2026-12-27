// One engraved page, two destinations. Keep text and paths as vectors for
// printing; the download uses the same coordinates in a high-resolution PNG.
import {score,noteName} from "./notes.js";
import {stamp,tag} from "./story.js";
import {display,CANONICAL} from "../model.js";
import {liveries} from "./train.js";
import {QrCode} from "../qr.js";

export const pageWidth=1200,pageHeight=1697;
const ink="#132e46",muted="#415d72",rule="#bcccd4",vellum="#fffdf6",gold="#eda833";
const voices=["#a3441f","#006969"];
const xml=str=>String(str).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const type="Frost, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";

function tools(ctx){
  const output=[];
  const path=(d,fill=ink,width=0,x=0,y=0,k=1)=>{
    if(ctx){
      const p=new Path2D(d);
      ctx.save();ctx.translate(x,y);ctx.scale(k,k);
      if(width){ctx.lineWidth=width;ctx.strokeStyle=fill;ctx.stroke(p)}
      else{ctx.fillStyle=fill;ctx.fill(p)}
      ctx.restore();
    }else{
      const paint=width?`fill="none" stroke="${fill}" stroke-width="${width}"`:`fill="${fill}"`;
      output.push(`<path d="${d}" ${paint} transform="translate(${x} ${y}) scale(${k})"/>`);
    }
  };
  const line=(x,y,x2,y2,col=rule,w=2)=>path(`M${x} ${y}L${x2} ${y2}`,col,w);
  const box=(x,y,w,h,col)=>path(`M${x} ${y}h${w}v${h}h-${w}Z`,col);
  const dot=(x,y,r,col)=>path(`M${x-r} ${y}a${r} ${r} 0 1 1 ${2*r} 0 a${r} ${r} 0 1 1 ${-2*r} 0`,col);
  function put(text,x,y,size,col=ink,bold=675,anchor="middle"){
    if(ctx){
      ctx.fillStyle=col;ctx.font=bold+" "+size+"px "+type;
      ctx.textAlign=anchor==="middle"?"center":anchor==="end"?"right":"left";
      ctx.fillText(String(text),x,y);
    }else output.push(`<text x="${x}" y="${y}" text-anchor="${anchor}" font-weight="${bold}" font-size="${size}" fill="${col}">${xml(text)}</text>`);
  }
  return {path,box,line,dot,put,output};
}

function emblem(d,train){
  const {path,dot,line,box}=d;
  const [red,light,dark]=liveries[train];
  path("M738 168L810 82L839 108L892 52L962 130L1002 90L1093 169Z","#d5e6e6");
  path("M861 85L892 52L926 90L901 80L884 91L881 77Z","#99bfbf");
  path("M786 110L810 82L839 108L809 99Z","#99bfbf");
  dot(1068,72,23,"#f9bf58");
  for(const [x,y,h] of [[747,175,53],[720,176,32],[794,172,42],[1117,176,61],[1097,173,38],[1140,176,35]]){
    line(x,y,x,y-h/2,ink,4);
    path(`M${x} ${y-h}l${h*.29} ${h*.76}h-${h*.58}Z`,"#28747b");
  }
  for(const x of [790,823,872,1013,1063])line(x,184,x-7,191,ink,4);
  line(696,181,1143,181,ink,6);
  for(let x=711;x<1143;x+=21)box(x,187,12,3,ink);
  for(const [i,r] of [5,8,11,15,20,16].entries())dot(1013-i*24,80-Math.sin(i/2)*31,r,"#a5cad2");
  for(const x of [774,858]){
    box(x,122,80,43,red);
    box(x-3,118,86,8,ink);
    for(let j=0;j<4;j++)box(x+j*19+5,131,13,16,"#fff0b8");
    box(x,151,80,4,gold);
    for(const j of [15,65])dot(x+j,168,10,ink);
  }
  box(936,110,53,56,red);
  box(929,103,67,10,ink);
  box(944,119,35,22,"#ffdc8d");
  box(958,118,5,24,red);
  box(988,124,74,42,light);
  box(988,146,74,21,red);
  box(942,147,128,5,gold);
  box(1060,121,10,43,dark);
  box(1070,158,13,8,ink);
  box(1022,104,17,22,ink);box(1017,95,27,10,red);
  dot(1080,131,10,ink);dot(1080,131,7,gold);
  box(933,158,140,8,dark);
  for(const [i,x] of [956,996,1036,1065].entries()){
    const r=i===3?10:17;
    dot(x,177-r,r,ink);dot(x,177-r,r*.58,vellum);dot(x,177-r,r*.37,dark);
  }
  line(955,160,1036,160,gold,4);
}

function heading(d,s){
  const {put,box,line,dot,path}=d;
  box(0,0,pageWidth,pageHeight,vellum);
  put("열두 시를 지나   /   2026.12.25 – 26",64,73,26,muted,695,"start");
  put(s.name+"의 기온 오르골",62,160,66,ink,860,"start");
  emblem(d,s.train);
  line(64,206,1136,206,ink,3);
  path("M3 0c-4-6-20 0-19 8 1 7 17 4 19-5V-22H0V0Z",ink,0,82,237);
  put("= 90   ·   6/4박자   ·   16초",96,246,25,ink,680,"start");
  dot(531,238,9,voices[0]);put("25일 먼저",551,246,24,voices[0],730,"start");
  dot(722,238,9,voices[1]);put("26일 다음",742,246,24,voices[1],730,"start");
  put("정시 기온 (°C)",1136,246,24,muted,640,"end");
}

// Treble clef. The bottom line is E4 and each staff space is 14 units.
const degrees={0:0,2:1,4:2,7:4,9:5};
export function position(midi){
  const steps=(Math.floor(midi/12)-5)*7+degrees[midi%12]-2;
  return 56-steps*7;
}
function clef(d,x,y){
  d.path("M21 54 C-4 47 6 20 24 22 C53 24 47 66 18 64 C-14 61 -10 32 8 13 C27 -7 35 -26 27 -33 C13 -18 9 -5 15 16 L27 78 C29 96 11 101 1 90 C-8 79 8 71 13 79 C17 86 9 92 5 87 C9 97 27 94 24 79 L11 15 C5 -11 13 -31 25 -43 C38 -35 39 -7 21 11 C-8 38 -4 61 21 61 C43 60 43 32 25 31 C14 31 9 46 21 54Z",ink,0,x,y,.96);
}
function rest(d,x,y,color){
  d.path("M7 20Q15 19 20 13L9 43L5 43L14 23C7 27-5 27-7 19C-10 7 6 6 7 20Z",color,0,x-6,y);
}
function head(d,x,y,colour){
  d.path("M-9 2C-8-5 5-10 9-3C13 5-6 12-9 5Q-10 4-9 2Z",colour,0,x,y);
}
function notePair(d,firstX,staffY,pair){
  const {line,path}=d;
  const notes=[];
  for(const [i,e] of pair.entries()){
    const x=firstX+i*76,col=voices[i];
    if(e.key===null){rest(d,x,staffY,col);continue}
    const pos=position(e.key),y=pos+staffY;
    for(let n=-14;n>=pos;n-=14)line(x-16,staffY+n,x+16,staffY+n,ink,2.1);
    for(let n=70;n<=pos;n+=14)line(x-16,staffY+n,x+16,staffY+n,ink,2.1);
    notes.push({x,y,pos,col});
  }
  if(!notes.length)return;
  const avg=notes.reduce((sum,n)=>sum+n.pos,0)/notes.length;
  const dir=avg>=28?-1:1;
  const nearest=dir<0?Math.min(...notes.map(n=>n.pos)):Math.max(...notes.map(n=>n.pos));
  const end=staffY+(dir<0?Math.min(28,nearest-42):Math.max(28,nearest+42));
  const edge=n=>n.x-dir*8.1;
  for(const n of notes){
    line(edge(n),n.y,edge(n),end,ink,2.8);
    head(d,n.x,n.y,n.col);
  }
  if(notes.length===2)line(edge(notes[0])-1.3,end,edge(notes[1])+1.3,end,ink,8);
  else{
    const x=edge(notes[0]);
    path(dir<0?"M-1 0C2 13 28 19 13 41C19 21 1 19-1 14Z":"M-1 0C4-13 28-19 13-41C19-21 1-19-1-14Z",ink,0,x,end);
  }
}

export const rail=hour=>({
  x:180+hour%6*158,y:267+Math.floor(hour/6)*295,w:158,h:295
});
function bar(d,part,notes){
  const {put,line,dot}=d;
  const top=rail(part*6).y,staff=top+101;
  for(let i=0;i<5;i++)line(65,staff+i*14,1135,staff+i*14,"#647785",1.9);
  line(65,staff,65,staff+56,ink,3);
  line(1135,staff,1135,staff+56,ink,part===3?7:3);
  if(part===3)line(1124,staff,1124,staff+56,ink,2);
  clef(d,84,staff+2);
  if(!part){
    put(6,154,staff+26,34,ink,880);
    put(4,154,staff+54,34,ink,880);
  }
  put("계이름",120,top+243,21,muted,640);
  put("기온",120,top+273,21,muted,640);
  for(let j=0;j<6;j++){
    const h=part*6+j;
    const {x,w}=rail(h),centre=x+w/2;
    const pair=notes.slice(h*2,h*2+2);
    put(stamp(h),centre,top+31,25,ink,750);
    if(j>0){
      dot(x,top+22,3,rule);
      line(x,top+224,x,top+274,rule,1.4);
    }
    notePair(d,centre-38,staff,pair);
    for(const [i,e] of pair.entries()){
      const left=centre-38+i*76;
      const t=e.temperature==null?"없음":display(e.temperature);
      put(noteName(e.key),left,top+243,23,voices[i],755);
      put(t,left,top+273,22,voices[i],640);
    }
  }
  if(part!==3)line(65,top+288,1135,top+288,rule,1.2);
}
export const concertLink=s=>CANONICAL+tag({id:s.site.id,train:s.train,music:true});
function footer(d,s){
  const {put,line,box,path}=d;
  line(65,1448,1135,1448,ink,3);
  put("연주하는 법",65,1502,30,ink,825,"start");
  put("한 박에 한 시간씩, 25일과 26일 기온을 차례로 연주해요.",65,1542,24,ink,600,"start");
  put("0~1.9°C는 도5예요. 2°C마다 도·레·미·솔·라 순서로 한 음씩 달라져요.",65,1578,24,ink,600,"start");
  put("기온 기록이 없는 자리는 쉬어요.   /   가운데 도는 도4",65,1614,24,ink,600,"start");
  put("기상청 도시별 관측  ·  "+s.site.name+" ("+s.site.id+")  /  열두 시를 지나  ·  Po-Mato",65,1656,22,muted,600,"start");
  const sym=QrCode.encodeText(concertLink(s),QrCode.Ecc.QUARTILE);
  const size=sym.size,k=4,x0=Math.round(1038-k*size/2),y0=Math.round(1550-k*size/2);
  box(x0-16,y0-16,k*(size+8),k*(size+8),"#fff");
  let bits="";
  for(let v=0;v<size;v++)for(let u=0;u<size;u++){
    if(sym.getModule(u,v))bits+="M"+(x0+u*k)+" "+(y0+v*k)+"h4v4h-4Z";
  }
  path(bits,"#071f36");
  put("연주 듣기",1038,1657,23,ink,765);
}
export function paper(s,ctx=null){
  const d=tools(ctx),notes=score(s.site);
  heading(d,{...s,name:s.site.name});
  for(let i=0;i<4;i++)bar(d,i,notes);
  footer(d,s);
  if(ctx)return;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1697" viewBox="0 0 1200 1697" font-family="${type}" xml:space="preserve" style="white-space:pre;letter-spacing:0" role="img" aria-label="${xml(s.site.name)} 12월 25일과 26일 기온 악보">${d.output.join("")}</svg>`;
}
