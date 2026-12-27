import {draw,limit} from "../paint.js";
import {QrCode} from "../qr.js";
import {CANONICAL,display} from "../model.js";
import {where,tag,stamp,second,duration,phrase,value} from "./story.js";
import {setting,dayTrip} from "./scenery.js";
import {atTime,cell,days} from "./notes.js";

const navy="#132843",red="#aa382c",teal="#006768",ivory="#fff8e0",honey="#ffdf87",paper="#fff0cd";
const {min,max,round,cos}=Math;
const dd=n=>String(n).padStart(2,"0");
export const extent={width:720,height:1280};
const spelled=hour=>hour===0?"0시":hour<12?"오전 "+hour+"시":hour===12?"낮 12시":"오후 "+(hour-12)+"시";
const ease=t=>.5-.5*cos(Math.PI*limit(t));

function face(c){
  const d=draw(c);
  function pen(size,thick,mono){
    c.font=(mono?"500 ":thick+" ")+size+"px "+(mono?"Meter,monospace":"Frost,sans-serif");
    c.letterSpacing=(mono?0:-size*.036)+"px";
  }
  function write(str,x,y,size,width,color=navy,thick=730,align="center",mono=false){
    pen(size,thick,mono);
    c.textAlign=align;c.textBaseline="alphabetic";c.fillStyle=color;
    c.fillText(str,x,y,width);
  }
  function measure(str,size,thick,mono=false){
    pen(size,thick,mono);
    return c.measureText(str).width;
  }
  return {...d,write,measure};
}
function star(d,x,y,size,ink){
  d.at(x,y,size,0,()=>d.shape(ink,-1,0,[-.13,-.12,0,-1],[.12,-.12,1,0],[.14,.14,0,1],[-.13,.12,-1,0]));
}
function logo(d,x,y){
  const {at,round,box,ellipse,line}=d;
  at(x,y,1,0,()=>{
    round(-21,-23,42,39,10,honey);
    round(-16,-14,32,15,3,navy);box(-1,-16,2,19,honey);
    round(-7,-20,14,3,1.5,navy);
    for(const i of [-1,1]){
      ellipse(i*12,8,3,3,navy);
      line(honey,4,16*i,22,10*i,15);
    }
    line(honey,3,-12,20,12,20);
  });
}
function heading(d,s){
  const {write,measure,line}=d;
  logo(d,64,62);
  write(s.music?"기온 오르골":"우리 동네 16초",99,75,36,290,ivory,790,"left");
  write(s.music?"2026.12.25-26":"2026.12.26",672,74,s.music?30:33,265,ivory,500,"right",true);
  line("#fff7d956",1.6,43,108,677,108);
  const place=s.name,ext=min(215,measure(place,85,875)/2);
  write(place,360,210,85,430,ivory,875);
  for(const side of [-1,1]){
    const x=360+side*(ext+50);
    star(d,x,181,18,honey);star(d,x+side*22,165,7,ivory);
    line(honey,3,x+side*32,182,x+side*52,182);
  }
}
function displayLine(d,str,unit,intro){
  const {write,measure}=d;
  const sz=unit?145:str.length<6?108:92;
  const end=unit?67:0,space=unit?9:0;
  const scale=min(1,620/(measure(str,sz,850)+space+measure(unit,end||30,730)));
  const w=measure(str,sz,850)*scale,u=measure(unit,end||30,730)*scale;
  const left=(720-w-u-space)*.5;
  const y=423+(1-intro)*16;
  const ink=unit?honey:ivory;
  write(str,left,y+6,sz*scale,w+1,"#15285673",850,"left");
  write(str,left,y,sz*scale,w+1,ivory,850,"left");
  if(unit){
    write(unit,left+w+space,y-6,end*scale,u+2,"#15285673",730,"left");
    write(unit,left+w+space,y-9,end*scale,u+2,ink,730,"left");
  }
}
function lead(d,s,i,intro){
  const {round,write,measure}=d;
  const hr=spelled(s.hour),v=s.current;
  let label=hr+"   ·   "+s.label;
  let main=v==null?"관측 없음":display(v),unit=v==null?"":"°C";
  if(i===1){
    label="전날 "+hr+"보다   ·   "+s.label;
    main=s.delta==null?"비교 불가":s.delta===0?"같은 값":display(Math.abs(s.delta));
    unit=!s.delta?"":s.delta<0?"°C 하락":"°C 상승";
  }
  if(i===2){
    label="26일 정시 관측   ·   최저 "+s.label;
    main=s.low==null?"기록 없음":display(s.low);unit=s.low==null?"":"°C";
  }
  if(i===3){
    label=hr+"   ·   "+s.label+" 낮은 순";
    main=s.place==null?"순위 없음":(s.peers>1?"공동 ":"")+s.place;
    unit=s.place==null?"":"위 / "+s.n+"곳";
  }
  const w=min(measure(label,34,760)+54,626);
  round(360-w/2,238,w,63,31,"#102544ce","#ffe9aa78",1.7);
  write(label,360,281,34,w-38,honey,760);
  displayLine(d,main,unit,intro);
}
function thermometer(d,x,y,ink){
  const {round,ellipse,box,line}=d;
  round(x-5,y-19,10,27,5,paper,ink,3);
  ellipse(x,y+9,8,8,paper,0,ink,3);
  ellipse(x,y+9,4.5,4.5,ink);
  box(x-2,y-9,4,19,ink);
  line(ink,2.5,x+10,y-13,x+15,y-13);
  line(ink,2.5,x+10,y-6,x+14,y-6);
}
function breeze(d,x,y,ink){
  d.at(x,y,1,0,()=>{
    d.line(ink,3.6,-17,-6,3,-6,[12,-6,12,-18,3,-15]);
    d.line(ink,3.6,-20,1,11,1,[22,1,22,-10,16,-10]);
    d.line(ink,3.6,-14,8,5,8,[14,8,14,18,4,17]);
  });
}

function pair(d,s,i){
  const {write,line,measure}=d;
  for(let k=0;k<2;k++){
    const x=k?527:193;
    const cap=i?(25+k)+"일 "+stamp(s.hour):k?s.wind.split(" ")[0]:s.other;
    const name=cap;
    const str=i?value(k?s.current:s.before):k?(s.speed==null?"관측 없음":display(s.speed," m/s")):value(s.extra);
    const ink=i&&k?red:teal;
    const w=measure(name,34,730);
    if(!i)(k?breeze:thermometer)(d,x-w*.5-19,1039,ink);
    write(name,x+(i?0:18),1050,34,245,ink,730);
    write(str,x,1133,58,269,navy,830);
  }
  if(i){
    line(red,6,334,1081,382,1081);
    line(red,6,368,1066,383,1081,368,1096);
  }else line("#cdab7e",2,360,1007,360,1146);
}
function plot(d,s,t){
  const {line,ellipse,write,box}=d;
  const when=s.lows.map(stamp).join(" · ");
  write("최저 "+when,47,1012,34,423,red,790,"left");
  write("정시 "+s.observed+"회",671,1012,29,182,navy,680,"right");
  const pad=46,x=i=>pad+i*(720-2*pad)/23;
  const y=n=>1120-(n-s.low)/max(2,s.high-s.low)*74;
  const zero=y(0);
  if(zero>=1046&&zero<=1120){
    for(let j=pad;j<676;j+=14)box(j,zero,7,1.3,"#b47b5a");
  }
  const pix=23*ease(t/2.4);
  s.series.forEach((n,i)=>{
    if(n==null)return;
    if(i&&s.series[i-1]!=null){
      line(i>pix?"#558d92":teal,5,x(i-1),y(s.series[i-1]),x(i),y(n));
    }
  });
  s.series.forEach((n,i)=>{
    if(n==null){line("#a38b70",2,x(i)-4,1082,x(i)+4,1082);return}
    const low=n===s.low,r=low?9:4.1;
    ellipse(x(i),y(n),r,r,low?red:teal,0,low?ivory:null,2.6);
  });
  for(const i of [0,4,8,12,16,20,23])write(dd(i),x(i),1165,25,44,navy,620,"center",true);
}
function ticketCode(s){
  const symbol=QrCode.encodeText(CANONICAL+tag(s),QrCode.Ecc.QUARTILE);
  const matrix=[];
  for(let y=0;y<symbol.size;y++)for(let x=0;x<symbol.size;x++)if(symbol.getModule(x,y))matrix.push([x,y]);
  // Draw a separately aligned ink grid for each output size. In particular
  // the half-size animated image retains 2px modules and a real quiet zone.
  return d=>{
    const scale=d.c.getTransform().a;
    const n=symbol.size,m=Math.floor(211*scale/(n+8)),square=(n+8)*m;
    const left=round(570*scale-square/2),top=round(1074*scale-square/2);
    d.c.save();d.c.resetTransform();
    d.box(left,top,square,square,"#ffffff");
    for(const [x,y] of matrix)d.box(left+(x+4)*m,top+(y+4)*m,m,m,navy);
    d.c.restore();
  };
}
function boarding(d,s,qr,still){
  const {line,write}=d;
  if(still){
    write(s.other+"  "+value(s.extra),48,1027,40,395,navy,790,"left");
    write(s.wind,48,1088,36,401,navy,720,"left");
    write(s.delta==null?"전날 비교 불가":"전날 대비 "+phrase(s.delta),48,1151,34,398,teal,780,"left");
  }else{
    write(stamp(s.hour)+"  "+s.label,46,1018,32,405,teal,740,"left");
    write(value(s.current),46,1098,66,391,navy,870,"left");
    const last=s.place==null?"기록이 없어 순위에서 제외":s.peers>1?s.peers+"곳이 함께 "+s.place+"위":"내 동네 영상 만들기";
    write(last,46,1150,31,368,red,760,"left");
    if(s.peers===1){
      line(red,3,312,1140,357,1140);
      line(red,3,346,1131,357,1140,346,1149);
    }
  }
  qr(d);
}

function ticket(d,i,still){
  const {box,ellipse,write,line}=d;
  box(0,948,720,335,paper);
  for(let x=0;x<736;x+=22)ellipse(x,949,6.52,6.52,navy);
  for(let x=40;x<677;x+=19)box(x,1191,10,2.5,"#bd9465");
  for(const x of [0,720])ellipse(x,1192,17,17,navy);
  write("기상청 도시별 관측  ·  배경은 삽화",43,1244,26,451,navy,650,"left");
  if(still)write("영상 보기",675,1246,29,170,red,780,"right");
  else{
    line("#9c7954",2.5,548,1236,670,1236);
    for(let j=0;j<4;j++){
      const x=548+j*40;
      ellipse(x,1236,10,10,j<=i?red:paper,0,red,3);
      if(j===i)ellipse(x,1236,4,4,ivory);
    }
  }
}
// Scenery is cached per composition; film, poster and scrubber use exactly
// the same chart and text renderer. Only the train and captions move.
export function compose(s,ratio=1){
  const scenery=(s.music?dayTrip:setting)(s,ratio),qr=ticketCode(s);
  const frame=(canvas,seconds,still=false)=>{
    const ctx=canvas.getContext("2d");
    ctx.save();ctx.scale(canvas.width/720,canvas.height/1280);
    const d=face(ctx);
    const t=still?(s.music?(s.hour+.5)/1.5:.64):limit(seconds,0,duration),i=where(t),phase=t-i*second;
    const entry=i?ease(phase/.34):1;
    scenery(d,t);
    heading(d,s);
    if(s.music){duet(d,s,t,qr);ctx.restore();return}
    lead(d,s,i,entry);
    ticket(d,i,still);
    if(still||i===3)boarding(d,s,qr,still);
    else if(i===2)plot(d,s,phase);
    else pair(d,s,i);
    ctx.restore();
  };
  frame.dispose=scenery.dispose;
  return frame;
}

function duet(d,s,t,qr){
  const {write,line,ellipse,round,box}=d;
  const h=atTime(t),n=cell(t),stripe=n%2,part=Math.max(0,t*3-n);
  const tone=[honey,"#9af4ff"],ink=["#ac3f22",teal];
  for(const i of [0,1]){
    const x=i?538:182,col=tone[i],reading=s.site[days[i]][h]?.[0]??null;
    const label=reading==null?"관측 없음":display(reading)+"°C";
    write((25+i)+"일",x,294,49,150,col,770);
    write(label,x,413,reading==null?55:99,292,"#13204394",850);
    write(label,x,408,reading==null?55:99,292,ivory,850);
    // A moving baton passes between days. Avoid flashing the reading itself.
    const key=reading!=null&&stripe===i;
    line(col,4,x-72,431,x+72,431);
    if(key){
      const cx=x+144*part-72;
      ellipse(cx,431,11,11,col,0,navy,3);
    }
  }
  round(284,236,152,84,24,"#152347d6","#e5f2ff80",1.6);
  write(dd(h)+"시",360,295,48,130,ivory,840);
  line("#fffae369",2,360,344,360,407);
  box(0,948,720,335,paper);
  for(let x=0;x<736;x+=22)ellipse(x,949,6.52,6.52,navy);
  const sx=i=>49+i*374/23;
  const sy=v=>1041+(130-v)/310*109;
  for(let x=44;x<427;x+=14)box(x,sy(0),7,1.6,"#ae7b4f");
  for(const j of [0,1]){
    const vals=s.site[days[j]].map(row=>row?.[0]??null);
    const x=48+j*203;
    line(ink[j],5,x,1004,x+35,1004);
    if(j===0)ellipse(x+17,1004,7,7,ink[j]);
    else box(x+11,998,12,12,ink[j]);
    write((25+j)+"일 "+(j?"다음":"먼저"),x+47,1014,29,151,ink[j],780,"left");
    for(const [k,v] of vals.entries()){
      if(v==null)continue;
      if(k&&vals[k-1]!=null)line(ink[j],4.3,sx(k-1),sy(vals[k-1]),sx(k),sy(v));
      if(!j)ellipse(sx(k),sy(v),4.6,4.6,ink[j]);else box(sx(k)-3.7,sy(v)-3.7,7.4,7.4,ink[j]);
    }
  }
  const at=sx(h);
  line(navy,2.8,at,1033,at,1152);
  for(const j of [0,1]){
    const v=s.site[days[j]][h]?.[0]??null;
    if(v!=null)ellipse(at,sy(v),10,10,ink[j],0,ivory,3);
  }
  for(const k of [0,6,12,18,23])write(dd(k),sx(k),1180,25,42,navy,500,"center",true);
  qr(d);
  for(let x=40;x<677;x+=19)box(x,1199,10,2.5,"#bd9465");
  for(const x of [0,720])ellipse(x,1199,17,17,navy);
  write("기상청 정시 기온  ·  배경은 삽화",43,1246,27,448,navy,650,"left");
  write("연주 듣기",674,1247,30,181,red,760,"right");
}
