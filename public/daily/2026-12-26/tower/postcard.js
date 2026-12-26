import {dayTitle,time,display,windName} from "../model.js";
import {card} from "../card.js";
import {gameHash,grade} from "./game.js";
import {pad} from "./panel.js";
import {positions} from "./layout.js";
import {background} from "./land.js";
import {curve,arc} from "./route.js";
import {place} from "./landmarks.js";
import {littlePlane} from "./plane.js";

const navy="#082743",ink="#0c3450",gold="#ffe069",paper="#fff3d4",teal="#64ffce",white="#f3f9ff";
function star(d,x,y,size,color){
  const points=[];
  for(let j=0;j<10;j++){
    const r=(j%2?.49:1)*size,t=j*Math.PI/5;
    points.push(x+Math.sin(t)*r,y-Math.cos(t)*r);
  }
  d.shape(color,...points);
}
export function printMap(d,w,h,board,state,grid){
  const frame=positions(board.nodes,w,h);
  const focus=board.spec.watch[1];
  background(d,frame,focus,grid);
  for(const step of state.path)arc(d,curve(frame,step.from,step.to),false);
  for(const p of frame.points){
    const home=!p.index,rank=state.path.findIndex(v=>v.to===p.index)+1;
    place(d,p,frame,home,false,false,focus<6||focus>=20);
    const y=p.y+frame.dy*.30;
    const label=(home?"기지":String(rank))+"  "+board.nodes[p.index].name;
    const width=Math.min(frame.dx-4,36+(label.length-2)*14);
    d.round(p.x-width/2,y-13,width,26,7,home?gold:navy,white,1);
    d.text(label,p.x,y+5,14,{align:"center",width:width-10,color:home?navy:white,weight:810});
  }
}
export function renderCard(board,state,compare,grid){
  const d=card(),{text,box,round,qr,c}=d,{spec}=board;
  const rank=grade(board,state),day=dayTitle(board.day);
  box(0,0,1080,1350,navy);
  box(0,0,1080,268,d.linear(0,0,0,268,"#164967",navy));
  for(let i=0;i<24;i++)round(54+i*41,29,32,6,3,i===spec.number-1?gold:"#6999ae");
  littlePlane(d,79,89,.96,-Math.PI/6,.08);
  text("한파 관제탑     /     작전 "+pad(spec.number),125,101,34,{color:gold,weight:750});
  text("2026.12."+day.slice(0,2)+"     "+time(board.start)+" – "+time(board.start+board.n),1023,97,29,{align:"right",mono:true,width:523,color:white});
  text(spec.name,48,190,67,{color:white,weight:860,width:740});
  for(let i=0;i<3;i++)star(d,859+i*66,164,29,i<rank?gold:"#496982");

  const top=226,w=988,h=582;
  c.save();c.beginPath();c.roundRect(46,top,w,h,30);c.clip();c.translate(46,top);c.scale(1.57,1.57);
  printMap(d,w/1.57,h/1.57,board,state,grid);
  c.restore();
  text("기상청 정시 관측  ·  지형 NOAA ETOPO 2022  ·  게임 속 항로와 에너지",55,855,24,{color:"#c4e0ea",weight:540});
  const row=state.path.map(x=>board.nodes[x.to].name);
  const route=[board.nodes[0].name,...row].join(" → ");
  text(route,54,932,37,{weight:750,color:white,width:975});
  const outcome=rank===3?"최적 항로":rank?"교신 성공":"에너지 부족";
  const total=state.path.reduce((a,s)=>a+s.item.km,0);
  text(outcome+"    /    "+total+" km    /    에너지 "+state.spent+" 사용    /    한도 "+board.budget,55,990,30,{color:teal,width:975});
  box(0,1038,1080,312,paper);
  for(let x=15;x<1080;x+=30)d.ellipse(x,1038,8,8,navy);
  text("같은 순서와 방한막으로 두 날을 비교하면",50,1111,29,{weight:720,color:"#16605f",width:726});
  text("25일 "+compare.prev.spent+"     →     26일 "+compare.now.spent,48,1199,65,{weight:860,color:ink,width:716});
  const mark=compare.most.now,placeName=board.nodes[mark.to].name;
  text("26일   "+placeName+"   "+time(mark.hour)+"   "+display(mark.item.air,"°C")+"   "+windName(mark.item.dir)+" "+display(mark.item.speed,"m/s"),51,1260,31,{weight:690,color:ink,width:725});
  text("QR로 같은 작전 도전하기     ·     po-mato.github.io",52,1311,25,{weight:570,color:"#455f6c",width:715});
  qr(gameHash(spec.number,board.day),914,1197,226);
  return d;
}
export async function saveTower(board,state,compare,grid){
  const d=renderCard(board,state,compare,grid);
  await d.png("한파관제탑-"+dayTitle(board.day)+"-"+pad(board.spec.number)+"-"+board.spec.name);
}
