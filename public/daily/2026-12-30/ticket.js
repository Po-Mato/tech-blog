import {fmtTime} from "./engine.js";
import {car,PAINTS} from "./car.js";
import {scene} from "./scenery.js";
import {sign,pct,fix} from "./market.js";

export function ticket(track,record,paint) {
  const canvas=document.createElement("canvas");
  canvas.width=1080;canvas.height=1350;
  const g=canvas.getContext("2d");g.imageSmoothingEnabled=false;
  const gold="#ffda52",ink="#fff6e3",aqua="#45efdf";
  function box(color,x,y,w,h){g.fillStyle=color;g.fillRect(x,y,w,h)}
  function text(s,x,y,size,color=ink,align="left",family="Sans",max=942){
    g.textAlign=align;g.font="800 "+size+"px "+family+",sans-serif";g.fillStyle=color;g.fillText(s,x,y,max);
  }
  function check(y){
    for(let i=0;i<54;i++)box(gold,i*20,y+(i%2)*20,20,20);
  }
  box("#080d24",0,0,1080,1350);
  g.save();g.translate(0,20);
  scene(track.market)(g,1080,505,369,0,30);
  g.beginPath();g.moveTo(465,369);g.lineTo(615,369);g.lineTo(1060,505);g.lineTo(20,505);g.fillStyle="#292941";g.fill();
  for(const d of [-1,1]){
    g.beginPath();g.moveTo(540+d*52,369);g.lineTo(540+d*390,505);g.strokeStyle=gold;g.lineWidth=6;g.stroke();
  }
  car(g,540,480,293,paint,0,true,false,.1);g.restore();
  box("#080d24dd",0,39,1080,87);
  check(0);text("폐장 랠리 2026",65,101,49,gold);
  text("YEOUIDO    /    12.30",1015,98,28,ink,"right","Mono");
  check(525);
  text(track.title,66,659,58);text(track.mode==="tour"?"일반":"프로",1010,653,36,aqua,"right");
  text(fmtTime(record.seconds),58,826,159,gold,"left","Mono",763);
  text(record.grade,1008,826,167,aqua,"right");
  const mid=[["게이트",record.clears+" / "+record.total],["최대 연속",record.chain+"회"],["최고 속도",record.top+" km/h"]];
  box("#1b2243",60,884,960,154);
  mid.forEach(([label,value],i)=>{
    text(label,220+i*320,934,31,"#c1c8e3","center");
    text(value,220+i*320,1000,48,ink,"center","Sans",275);
  });
  text(track.data.label+"  ·  "+PAINTS[paint].name,65,1114,33);
  text("구간 종가 "+fix(track.data.end)+"   "+sign(pct(track.data.before,track.data.end)),65,1171,37,aqua);
  box("#555d83",65,1210,950,2);
  text("po-mato.github.io/daily/2026-12-30/",64,1282,37,ink,"left","Mono");
  return canvas;
}
export function savePng(canvas,name) {
  const a=document.createElement("a");
  a.download=name+".png";a.href=canvas.toDataURL("image/png");
  const parent=document.querySelector("dialog[open]")||document.body;
  parent.append(a);a.click();a.remove();
}
